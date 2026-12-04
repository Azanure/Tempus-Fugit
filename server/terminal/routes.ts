import { Router } from 'express'
import type { NextFunction, Request, Response } from 'express'
import { MISE_MAXIMUM, MISE_MINIMUM } from '../../shared/regles'
import { INDICE } from '../../shared/boutique'
import { etatDeLaTable, miserALaTable, repondreAArchive } from '../archive'
import { acheter } from '../boutique'
import { faireApparaitreUneInvention, rembobiner, revenirAuPresent } from '../avenir'
import { lancerLaRoue, lireMise, lirePari } from '../casino'
import { donnerUnCoupDeCoeur } from '../coeurs'
import { epreuveDeLOeuvre, repondreALEpreuve } from '../epreuve'
import { conseilDArchive, donnerUneMain, etatDeVingtAns, resterAVingtAns, tirerUneCarte } from '../vingtAns'
import {
  ErreurDeVisite,
  creerVisiteur,
  demanderDesBilletsAuGardien,
  devoilerOeuvre,
  trouverVisiteur,
} from '../visiteurs'
import type { Visiteur } from '../../shared/types'
import type { ReponseVingtAns } from '../../shared/vingtAns'
import {
  type Contexte,
  ecranAccueil,
  ecranBoutique,
  ecranCoeurs,
  ecranCoupDeCoeur,
  ecranEntree,
  ecranEpreuve,
  ecranErreur,
  ecranGardien,
  ecranIntrouvable,
  ecranOeuvre,
  ecranResultatDEpreuve,
  ecranRoue,
  ecranSalles,
  ecranSansVisiteur,
  ecranVingtAns,
  oeuvreParNumero,
} from './ecrans'
import { ecranArchive } from './archive'
import { ecranCarnet, ecranCarte, ecranPupitre } from './avenir'
import { jouerLaMaree } from './maree'

// Les chemins du site, de l'API et de Vite ne sont jamais servis en texte.
const CHEMINS_RESERVES = ['/api', '/mcp', '/assets', '/modeles', '/@vite', '/src', '/node_modules', '/@fs', '/@react-refresh']

export function estUnTerminal(req: Request): boolean {
  if (req.query.format === 'texte') {
    return true
  }
  const navigateur = req.get('user-agent') ?? ''
  const accepte = req.get('accept') ?? ''
  return !navigateur.includes('Mozilla') && !accepte.includes('text/html')
}

function estReserve(chemin: string): boolean {
  return CHEMINS_RESERVES.some((prefixe) => chemin === prefixe || chemin.startsWith(prefixe + '/'))
}

function contexte(req: Request): Contexte {
  const code = req.body?.v ?? req.query.v
  return {
    base: `${req.protocol}://${req.get('host')}`,
    visiteur: trouverVisiteur(code, 'terminal'),
  }
}

function repondre(res: Response, texte: string, statut = 200) {
  res.status(statut).type('text/plain; charset=utf-8').send(texte)
}

// Pour une action : le contexte, avec un visiteur forcément connu.
function contexteDeLAction(req: Request, res: Response): (Contexte & { visiteur: Visiteur }) | null {
  const ctx = contexte(req)
  if (!ctx.visiteur) {
    repondre(res, ecranSansVisiteur(ctx), 400)
    return null
  }
  return { ...ctx, visiteur: ctx.visiteur }
}

export const routesTerminal = Router()

routesTerminal.use((req, res, next) => {
  if (!estReserve(req.path) && estUnTerminal(req)) {
    next()
  } else {
    next('router')
  }
})

routesTerminal.get(['/', '/aide'], (req, res) => {
  repondre(res, ecranAccueil(contexte(req)))
})

routesTerminal.post('/entrer', (req, res) => {
  const visiteur = creerVisiteur('terminal')
  repondre(res, ecranEntree({ ...contexte(req), visiteur }))
})

routesTerminal.get(['/salles', '/oeuvres'], (req, res) => {
  repondre(res, ecranSalles(contexte(req)))
})

routesTerminal.get('/oeuvres/:numero', (req, res) => {
  const ctx = contexte(req)
  const oeuvre = oeuvreParNumero(req.params.numero)
  if (!oeuvre) {
    repondre(res, ecranIntrouvable(ctx), 404)
    return
  }
  repondre(res, ecranOeuvre(ctx, oeuvre))
})

routesTerminal.post('/oeuvres/:numero/devoiler', (req, res) => {
  const ctx = contexteDeLAction(req, res)
  const oeuvre = oeuvreParNumero(req.params.numero)
  if (!ctx) {
    return
  }
  if (!oeuvre) {
    repondre(res, ecranIntrouvable(ctx), 404)
    return
  }
  devoilerOeuvre(ctx.visiteur, oeuvre.id)
  repondre(res, ecranOeuvre(ctx, oeuvre, 'Le voile tombe.'))
})

routesTerminal.get('/oeuvres/:numero/epreuve', (req, res) => {
  const ctx = contexteDeLAction(req, res)
  const oeuvre = oeuvreParNumero(req.params.numero)
  if (!ctx) {
    return
  }
  if (!oeuvre) {
    repondre(res, ecranIntrouvable(ctx), 404)
    return
  }
  const { affirmation } = epreuveDeLOeuvre(ctx.visiteur, oeuvre.id)
  repondre(res, ecranEpreuve(ctx, oeuvre, affirmation))
})

routesTerminal.post('/oeuvres/:numero/epreuve', (req, res) => {
  const ctx = contexteDeLAction(req, res)
  const oeuvre = oeuvreParNumero(req.params.numero)
  if (!ctx) {
    return
  }
  if (!oeuvre) {
    repondre(res, ecranIntrouvable(ctx), 404)
    return
  }
  const resultat = repondreALEpreuve(ctx.visiteur, oeuvre.id, req.body?.reponse)
  repondre(res, ecranResultatDEpreuve(ctx, oeuvre, resultat))
})

routesTerminal.post('/oeuvres/:numero/coeur', (req, res) => {
  const ctx = contexteDeLAction(req, res)
  const oeuvre = oeuvreParNumero(req.params.numero)
  if (!ctx) {
    return
  }
  if (!oeuvre) {
    repondre(res, ecranIntrouvable(ctx), 404)
    return
  }
  const total = donnerUnCoupDeCoeur(ctx.visiteur, oeuvre.id, req.ip ?? 'inconnue')
  repondre(res, ecranCoupDeCoeur(ctx, oeuvre, total))
})

routesTerminal.get('/coeurs', (req, res) => {
  repondre(res, ecranCoeurs(contexte(req)))
})

routesTerminal.get('/gardien', (req, res) => {
  const ctx = contexte(req)
  const premiereFois = !ctx.visiteur || ctx.visiteur.activitesReussies.length === 0
  repondre(res, ecranGardien(ctx, premiereFois ? 'bienvenue' : 'accueil') ?? '')
})

routesTerminal.get('/gardien/:replique', (req, res) => {
  const ctx = contexte(req)
  const ecran = ecranGardien(ctx, req.params.replique)
  if (ecran === null) {
    repondre(res, ecranIntrouvable(ctx), 404)
    return
  }
  repondre(res, ecran)
})

routesTerminal.post('/gardien/billets', (req, res) => {
  const ctx = contexteDeLAction(req, res)
  if (!ctx) {
    return
  }
  const { message } = demanderDesBilletsAuGardien(ctx.visiteur)
  repondre(res, ecranGardien(ctx, 'accueil', message) ?? '')
})

routesTerminal.get('/boutique', (req, res) => {
  repondre(res, ecranBoutique(contexte(req)))
})

routesTerminal.post('/boutique/indice', (req, res) => {
  const ctx = contexteDeLAction(req, res)
  if (!ctx) {
    return
  }
  const message = acheter(ctx.visiteur, INDICE)
  repondre(res, ecranBoutique(ctx, message))
})

function ecranDeVingtAns(ctx: Contexte, etat: ReponseVingtAns | null): string {
  const conseil = ctx.visiteur && etat?.partie?.enCours ? conseilDArchive(ctx.visiteur).conseil : null
  return ecranVingtAns(ctx, etat, conseil)
}

routesTerminal.get('/vingt-ans', (req, res) => {
  const ctx = contexte(req)
  const etat = ctx.visiteur ? etatDeVingtAns(ctx.visiteur) : null
  repondre(res, ecranDeVingtAns(ctx, etat))
})

routesTerminal.post('/vingt-ans/mise', (req, res) => {
  const ctx = contexteDeLAction(req, res)
  if (!ctx) {
    return
  }
  repondre(res, ecranDeVingtAns(ctx, donnerUneMain(ctx.visiteur, req.body?.mise)))
})

routesTerminal.post('/vingt-ans/tirer', (req, res) => {
  const ctx = contexteDeLAction(req, res)
  if (!ctx) {
    return
  }
  repondre(res, ecranDeVingtAns(ctx, tirerUneCarte(ctx.visiteur)))
})

routesTerminal.post('/vingt-ans/rester', (req, res) => {
  const ctx = contexteDeLAction(req, res)
  if (!ctx) {
    return
  }
  repondre(res, ecranDeVingtAns(ctx, resterAVingtAns(ctx.visiteur)))
})

routesTerminal.get('/roue', (req, res) => {
  repondre(res, ecranRoue(contexte(req)))
})

routesTerminal.post('/roue', (req, res) => {
  const ctx = contexteDeLAction(req, res)
  if (!ctx) {
    return
  }
  const pari = lirePari(req.body?.pari)
  const mise = lireMise(req.body?.mise)
  if (pari === null) {
    throw new ErreurDeVisite('Pari invalide. Exemple : pari=rouge, pari=noir ou pari=7.')
  }
  if (mise === null) {
    throw new ErreurDeVisite(`La mise doit être un nombre entre ${MISE_MINIMUM} et ${MISE_MAXIMUM}.`)
  }
  const resultat = lancerLaRoue(ctx.visiteur, pari, mise)
  repondre(res, ecranRoue(ctx, { resultat, pari, mise }))
})

routesTerminal.get('/archive', (req, res) => {
  const ctx = contexte(req)
  repondre(res, ecranArchive(ctx, ctx.visiteur ? etatDeLaTable(ctx.visiteur) : null))
})

routesTerminal.post('/archive/mise', (req, res) => {
  const ctx = contexteDeLAction(req, res)
  if (!ctx) {
    return
  }
  repondre(res, ecranArchive(ctx, miserALaTable(ctx.visiteur, req.body?.mise)))
})

routesTerminal.post('/archive/choix', (req, res) => {
  const ctx = contexteDeLAction(req, res)
  if (!ctx) {
    return
  }
  repondre(res, ecranArchive(ctx, repondreAArchive(ctx.visiteur, req.body?.choix)))
})

routesTerminal.get('/pupitre', (req, res) => {
  repondre(res, ecranPupitre(contexte(req)))
})

routesTerminal.post('/pupitre/rembobiner', (req, res) => {
  const ctx = contexteDeLAction(req, res)
  if (!ctx) {
    return
  }
  rembobiner(ctx.visiteur)
  repondre(res, ecranPupitre(ctx, 'Le monde se rembobine : nous sommes en 2026.'))
})

routesTerminal.post('/pupitre/invention', (req, res) => {
  const ctx = contexteDeLAction(req, res)
  if (!ctx) {
    return
  }
  faireApparaitreUneInvention(ctx.visiteur)
  repondre(res, ecranPupitre(ctx, 'Une invention apparaît sur la carte. Le temps avance, la mer aussi.'))
})

routesTerminal.post('/pupitre/present', (req, res) => {
  const ctx = contexteDeLAction(req, res)
  if (!ctx) {
    return
  }
  revenirAuPresent(ctx.visiteur)
  repondre(res, ecranPupitre(ctx, 'Retour en 2046.'))
})

routesTerminal.get('/carte', (req, res) => {
  repondre(res, ecranCarte(contexte(req), req.query.annee))
})

routesTerminal.get('/maree', (req, res) => {
  jouerLaMaree(contexte(req), res)
})

routesTerminal.get('/carnet', (req, res) => {
  repondre(res, ecranCarnet(contexte(req)))
})

routesTerminal.use((req, res) => {
  repondre(res, ecranIntrouvable(contexte(req)), 404)
})

routesTerminal.use((erreur: Error, req: Request, res: Response, next: NextFunction) => {
  if (erreur instanceof ErreurDeVisite) {
    repondre(res, ecranErreur(contexte(req), erreur.message), 400)
    return
  }
  next(erreur)
})
