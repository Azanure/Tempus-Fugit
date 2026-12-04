import { randomUUID } from 'node:crypto'
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js'
import { isInitializeRequest } from '@modelcontextprotocol/sdk/types.js'
import type { Express, Request, Response } from 'express'
import { LimiteDAppels, erreurJsonRpc, verifierLOrigine, verifierLeJeton } from './mcp/securite'
import { creerLeServeurMcp } from './mcp/session'

// Serveur MCP du musée (défi « IA qu'à demander ») : transport HTTP « streamable » sur /mcp.
// Chaque session MCP a son propre visiteur, comme un nouvel onglet du site.

const SESSIONS_MAXIMUM = 200
const UNE_HEURE = 60 * 60 * 1000
const DUREE_MAXIMUM_D_INACTIVITE = UNE_HEURE

type Session = {
  transport: StreamableHTTPServerTransport
  limite: LimiteDAppels
  derniereActivite: number
}

const sessions = new Map<string, Session>()

function lireLIdentifiantDeSession(req: Request): string | undefined {
  const entete = req.headers['mcp-session-id']
  return typeof entete === 'string' ? entete : undefined
}

function fermerLesSessionsInactives() {
  const maintenant = Date.now()
  for (const [identifiant, session] of sessions) {
    if (maintenant - session.derniereActivite > DUREE_MAXIMUM_D_INACTIVITE) {
      sessions.delete(identifiant)
      void session.transport.close()
    }
  }
}

async function ouvrirUneSession(req: Request, res: Response) {
  fermerLesSessionsInactives()
  if (sessions.size >= SESSIONS_MAXIMUM) {
    res.status(503).json(erreurJsonRpc(-32000, 'Le musée est complet : trop de visites en cours. Réessayez plus tard.'))
    return
  }

  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: () => randomUUID(),
    onsessioninitialized: (identifiant) => {
      sessions.set(identifiant, { transport, limite: new LimiteDAppels(), derniereActivite: Date.now() })
    },
  })
  transport.onclose = () => {
    if (transport.sessionId) {
      sessions.delete(transport.sessionId)
    }
  }

  const serveur = creerLeServeurMcp(req.ip ?? 'inconnue')
  await serveur.connect(transport)
  await transport.handleRequest(req, res, req.body)
}

async function recevoirUnMessage(req: Request, res: Response) {
  const identifiant = lireLIdentifiantDeSession(req)

  if (!identifiant) {
    if (req.method === 'POST' && isInitializeRequest(req.body)) {
      await ouvrirUneSession(req, res)
      return
    }
    res.status(400).json(erreurJsonRpc(-32000, 'Session absente : commencez par une requête initialize.'))
    return
  }

  const session = sessions.get(identifiant)
  if (!session) {
    res.status(404).json(erreurJsonRpc(-32001, 'Session inconnue ou expirée : reconnectez-vous.'))
    return
  }

  if (req.method === 'POST' && !session.limite.accepter()) {
    res.status(429).json(erreurJsonRpc(-32000, 'Trop de requêtes : le musée ralentit la cadence. Réessayez dans une minute.'))
    return
  }

  session.derniereActivite = Date.now()
  await session.transport.handleRequest(req, res, req.body)
}

export function brancherLeServeurMcp(app: Express) {
  setInterval(fermerLesSessionsInactives, 10 * 60 * 1000).unref()

  app.post('/mcp', verifierLOrigine, verifierLeJeton, recevoirUnMessage)
  app.get('/mcp', verifierLOrigine, verifierLeJeton, recevoirUnMessage)
  app.delete('/mcp', verifierLOrigine, verifierLeJeton, recevoirUnMessage)
}
