import { Router } from 'express'
import { inventionADecouvrirDAbord, prixDeLInvention, prochaineInvention } from '../shared/avenir'
import type { Visiteur } from '../shared/types'
import { ErreurDeVisite, retrouverOuCreerVisiteur } from './visiteurs'

// Le Pupitre de l'Avenir, utilisé par le site 3D, la version terminal et le serveur MCP.

export function rembobiner(visiteur: Visiteur): Visiteur {
  visiteur.dansLePasse = true
  return visiteur
}

export function revenirAuPresent(visiteur: Visiteur): Visiteur {
  visiteur.dansLePasse = false
  return visiteur
}

export function faireApparaitreUneInvention(visiteur: Visiteur): Visiteur {
  if (!visiteur.dansLePasse) {
    throw new ErreurDeVisite("Il faut d'abord revenir en 2026.")
  }

  const invention = prochaineInvention(visiteur)
  if (!invention) {
    throw new ErreurDeVisite('Toutes les inventions sont déjà apparues.')
  }

  const aDecouvrir = inventionADecouvrirDAbord(visiteur, invention)
  if (aDecouvrir) {
    throw new ErreurDeVisite(`L'invention de ${invention.annee} n'est pas encore découverte. ${aDecouvrir}`)
  }

  const prix = prixDeLInvention(invention)
  if (visiteur.billets < prix) {
    throw new ErreurDeVisite(`Il te faut ${prix} billet${prix > 1 ? 's' : ''} pour faire apparaître cette invention.`)
  }

  visiteur.billets -= prix
  visiteur.inventionsSurLaCarte.push(invention.id)
  return visiteur
}

export const routesAvenir = Router()

routesAvenir.post('/avenir/rembobiner', (req, res) => {
  res.json(rembobiner(retrouverOuCreerVisiteur(req, res)))
})

routesAvenir.post('/avenir/present', (req, res) => {
  res.json(revenirAuPresent(retrouverOuCreerVisiteur(req, res)))
})

routesAvenir.post('/avenir/invention', (req, res) => {
  res.json(faireApparaitreUneInvention(retrouverOuCreerVisiteur(req, res)))
})
