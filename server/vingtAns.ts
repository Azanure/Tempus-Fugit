import { randomInt } from 'node:crypto'
import { Router } from 'express'
import { OEUVRES } from '../shared/oeuvres'
import { MISE_MAXIMUM, MISE_MINIMUM } from '../shared/regles'
import type { Visiteur } from '../shared/types'
import {
  ANS_A_PARCOURIR,
  ARRET_DE_LA_BANQUE,
  aDepasse,
  billetsRendus,
  calculerConseil,
  estVingtAnsPile,
  issueDeLaManche,
  totalDeLaMain,
  valeurDeLaCarte,
} from '../shared/vingtAns'
import type {
  Carte,
  Conseil,
  IssueDeLaManche,
  ReponseConseil,
  ReponseVingtAns,
  VueDeLaPartie,
} from '../shared/vingtAns'
import { lireMise } from './casino'
import { ErreurDeVisite, retrouverOuCreerVisiteur } from './visiteurs'

type Partie = {
  paquet: Carte[]
  enCours: boolean
  mise: number
  mainDuVisiteur: Carte[]
  mainDeLaBanque: Carte[]
  issue: IssueDeLaManche | null
  billetsRendus: number
  conseil: Conseil | null
}

const CARTES_MINIMUM_POUR_UNE_DONNE = 12

const parties = new Map<string, Partie>()

function melanger(cartes: Carte[]): Carte[] {
  const melange = [...cartes]
  for (let i = melange.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    const carte = melange[i]
    melange[i] = melange[j]
    melange[j] = carte
  }
  return melange
}

function nouveauPaquet(): Carte[] {
  const cartes = OEUVRES.map((oeuvre) => ({
    id: oeuvre.id,
    annee: oeuvre.annee,
    valeur: valeurDeLaCarte(oeuvre.id),
  }))
  return melanger(cartes)
}

function cartesSurLaTable(partie: Partie): Carte[] {
  return [...partie.mainDuVisiteur, ...partie.mainDeLaBanque]
}

function piocher(partie: Partie): Carte {
  if (partie.paquet.length === 0) {
    const idsSurLaTable = cartesSurLaTable(partie).map((carte) => carte.id)
    const defausse = nouveauPaquet().filter((carte) => !idsSurLaTable.includes(carte.id))
    partie.paquet = melanger(defausse)
  }
  return partie.paquet.pop()!
}

function partieDuVisiteur(visiteur: Visiteur): Partie {
  let partie = parties.get(visiteur.code)
  if (!partie) {
    partie = {
      paquet: nouveauPaquet(),
      enCours: false,
      mise: 0,
      mainDuVisiteur: [],
      mainDeLaBanque: [],
      issue: null,
      billetsRendus: 0,
      conseil: null,
    }
    parties.set(visiteur.code, partie)
  }
  return partie
}

function partieEnCours(visiteur: Visiteur): Partie {
  const partie = parties.get(visiteur.code)
  if (!partie || !partie.enCours) {
    throw new ErreurDeVisite("Aucune manche en cours : commence par miser des billets.")
  }
  return partie
}

function vueDeLaPartie(partie: Partie): VueDeLaPartie {
  const mainDeLaBanque = partie.enCours ? partie.mainDeLaBanque.slice(0, 1) : partie.mainDeLaBanque

  return {
    enCours: partie.enCours,
    mise: partie.mise,
    mainDuVisiteur: partie.mainDuVisiteur,
    mainDeLaBanque,
    carteCacheeDeLaBanque: partie.enCours,
    cartesDansLePaquet: partie.paquet.length,
    issue: partie.issue,
    billetsRendus: partie.billetsRendus,
  }
}

function reponse(partie: Partie | undefined, visiteur: Visiteur): ReponseVingtAns {
  return {
    partie: partie && partie.mainDuVisiteur.length > 0 ? vueDeLaPartie(partie) : null,
    visiteur,
  }
}

function terminer(partie: Partie, visiteur: Visiteur) {
  const laBanqueJoue = !aDepasse(partie.mainDuVisiteur) && !estVingtAnsPile(partie.mainDuVisiteur)
  if (laBanqueJoue) {
    while (totalDeLaMain(partie.mainDeLaBanque) < ARRET_DE_LA_BANQUE) {
      partie.mainDeLaBanque.push(piocher(partie))
    }
  }

  partie.issue = issueDeLaManche(partie.mainDuVisiteur, partie.mainDeLaBanque)
  partie.billetsRendus = billetsRendus(partie.issue, partie.mise)
  partie.enCours = false
  visiteur.billets += partie.billetsRendus
}

// Les actions de Vingt ans, utilisées par le site 3D, la version terminal et le serveur MCP.

export function etatDeVingtAns(visiteur: Visiteur): ReponseVingtAns {
  return reponse(parties.get(visiteur.code), visiteur)
}

export function donnerUneMain(visiteur: Visiteur, miseDemandee: unknown): ReponseVingtAns {
  const mise = lireMise(miseDemandee)

  if (mise === null) {
    throw new ErreurDeVisite(`La mise doit être comprise entre ${MISE_MINIMUM} et ${MISE_MAXIMUM} billets.`)
  }
  if (mise > visiteur.billets) {
    throw new ErreurDeVisite(
      `Tu n'as que ${visiteur.billets} billet${visiteur.billets > 1 ? 's' : ''}, tu ne peux pas en miser ${mise}.`,
    )
  }

  const partie = partieDuVisiteur(visiteur)
  if (partie.enCours) {
    throw new ErreurDeVisite('Une manche est déjà en cours : termine-la avant de miser à nouveau.')
  }

  if (partie.paquet.length < CARTES_MINIMUM_POUR_UNE_DONNE) {
    partie.paquet = nouveauPaquet()
  }

  visiteur.billets -= mise
  partie.enCours = true
  partie.mise = mise
  partie.issue = null
  partie.billetsRendus = 0
  partie.conseil = null
  partie.mainDuVisiteur = []
  partie.mainDeLaBanque = []

  partie.mainDuVisiteur.push(piocher(partie))
  partie.mainDeLaBanque.push(piocher(partie))
  partie.mainDuVisiteur.push(piocher(partie))
  partie.mainDeLaBanque.push(piocher(partie))

  if (estVingtAnsPile(partie.mainDuVisiteur)) {
    terminer(partie, visiteur)
  }

  return reponse(partie, visiteur)
}

export function tirerUneCarte(visiteur: Visiteur): ReponseVingtAns {
  const partie = partieEnCours(visiteur)

  partie.mainDuVisiteur.push(piocher(partie))
  partie.conseil = null

  if (totalDeLaMain(partie.mainDuVisiteur) >= ANS_A_PARCOURIR) {
    terminer(partie, visiteur)
  }

  return reponse(partie, visiteur)
}

export function resterAVingtAns(visiteur: Visiteur): ReponseVingtAns {
  const partie = partieEnCours(visiteur)
  terminer(partie, visiteur)
  return reponse(partie, visiteur)
}

export function conseilDArchive(visiteur: Visiteur): ReponseConseil {
  const partie = partieEnCours(visiteur)

  if (!partie.conseil) {
    const carteVisible = partie.mainDeLaBanque[0]
    const carteCachee = partie.mainDeLaBanque[1]
    const cartesInconnues = [...partie.paquet, carteCachee]
    partie.conseil = calculerConseil(partie.mainDuVisiteur, carteVisible, cartesInconnues, partie.mise)
  }

  return { conseil: partie.conseil, visiteur }
}

export const routesVingtAns = Router()

routesVingtAns.get('/vingt-ans/etat', (req, res) => {
  res.json(etatDeVingtAns(retrouverOuCreerVisiteur(req, res)))
})

routesVingtAns.post('/vingt-ans/donne', (req, res) => {
  res.json(donnerUneMain(retrouverOuCreerVisiteur(req, res), req.body?.mise))
})

routesVingtAns.post('/vingt-ans/tirer', (req, res) => {
  res.json(tirerUneCarte(retrouverOuCreerVisiteur(req, res)))
})

routesVingtAns.post('/vingt-ans/rester', (req, res) => {
  res.json(resterAVingtAns(retrouverOuCreerVisiteur(req, res)))
})

routesVingtAns.get('/vingt-ans/conseil', (req, res) => {
  res.json(conseilDArchive(retrouverOuCreerVisiteur(req, res)))
})
