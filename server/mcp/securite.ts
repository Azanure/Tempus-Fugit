import { createHash, timingSafeEqual } from 'node:crypto'
import type { NextFunction, Request, Response } from 'express'

// Si MCP_JETON est défini, chaque requête doit présenter « Authorization: Bearer <jeton> ».
// Sans MCP_JETON, le serveur reste ouvert, pour que le jury puisse le brancher sans compte.
const JETON_ATTENDU = process.env.MCP_JETON?.trim() || null

export const APPELS_PAR_MINUTE = 60
const UNE_MINUTE = 60 * 1000

function empreinte(texte: string): Buffer {
  return createHash('sha256').update(texte).digest()
}

export function jetonValide(entete: string | undefined, jetonAttendu: string | null): boolean {
  if (!jetonAttendu) {
    return true
  }
  if (!entete || !entete.startsWith('Bearer ')) {
    return false
  }
  const jetonRecu = entete.slice('Bearer '.length).trim()
  // Les deux empreintes ont la même longueur : la comparaison prend toujours le même temps.
  return timingSafeEqual(empreinte(jetonRecu), empreinte(jetonAttendu))
}

export function verifierLeJeton(req: Request, res: Response, next: NextFunction) {
  if (jetonValide(req.headers.authorization, JETON_ATTENDU)) {
    next()
    return
  }
  res.setHeader('WWW-Authenticate', 'Bearer')
  res.status(401).json(erreurJsonRpc(-32001, 'Jeton manquant ou invalide.'))
}

// Une page web d'un autre site ne doit pas pouvoir parler au serveur MCP (attaque par « DNS rebinding »).
// Les clients MCP n'envoient pas d'Origin ; un navigateur, si. On n'accepte que le site lui-même et localhost.
function origineAcceptee(req: Request): boolean {
  const origine = req.headers.origin
  if (!origine) {
    return true
  }
  try {
    const url = new URL(origine)
    const locale = url.hostname === 'localhost' || url.hostname === '127.0.0.1' || url.hostname === '[::1]'
    return locale || url.host === req.get('host')
  } catch {
    return false
  }
}

export function verifierLOrigine(req: Request, res: Response, next: NextFunction) {
  if (origineAcceptee(req)) {
    next()
    return
  }
  res.status(403).json(erreurJsonRpc(-32000, 'Origine refusée.'))
}

export function serveurProtegeParJeton(): boolean {
  return JETON_ATTENDU !== null
}

export function erreurJsonRpc(code: number, message: string) {
  return { jsonrpc: '2.0', error: { code, message }, id: null }
}

// Retire d'un texte reçu les caractères de contrôle et les caractères invisibles (Cc, Cf, séparateurs de ligne).
const CARACTERES_INVISIBLES = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu

export function nettoyerTexte(valeur: string): string {
  return valeur.replace(CARACTERES_INVISIBLES, '').trim()
}

export class LimiteDAppels {
  private instants: number[] = []

  accepter(): boolean {
    const maintenant = Date.now()
    this.instants = this.instants.filter((instant) => maintenant - instant < UNE_MINUTE)
    if (this.instants.length >= APPELS_PAR_MINUTE) {
      return false
    }
    this.instants.push(maintenant)
    return true
  }
}
