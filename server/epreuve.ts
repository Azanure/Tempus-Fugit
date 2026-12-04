import { randomInt } from 'node:crypto'
import { AFFIRMATIONS, type Affirmation } from '../shared/affirmations'
import { echecsAuMiniJeu } from '../shared/progression'
import type { Visiteur } from '../shared/types'
import { type Recompense, oeuvreDevoileePour, recompenserUneReussite } from './recompenses'
import { ErreurDeVisite } from './visiteurs'

// Les mini-jeux se jouent à la souris, en temps réel : ils n'existent que dans le site 3D.
// Dans la version terminal et le serveur MCP, découvrir une œuvre passe par une épreuve :
// ARCHIVE affirme quelque chose sur l'œuvre, vrai ou faux, et il faut trancher.

export type Epreuve = {
  oeuvre: string
  affirmation: string
}

export type ResultatDEpreuve = Recompense & {
  juste: boolean
  etaitVraie: boolean
  correction: string
  visiteur: Visiteur
}

type EpreuveOuverte = {
  affirmation: Affirmation
  vraie: boolean
}

const epreuvesOuvertes = new Map<string, EpreuveOuverte>()

function cle(visiteur: Visiteur, idOeuvre: string): string {
  return `${visiteur.code}:${idOeuvre}`
}

function ouvrirUneEpreuve(visiteur: Visiteur, idOeuvre: string): EpreuveOuverte {
  const deLOeuvre = AFFIRMATIONS.filter((affirmation) => affirmation.oeuvre === idOeuvre)
  if (deLOeuvre.length === 0) {
    throw new ErreurDeVisite("Cette œuvre n'a pas encore d'épreuve.")
  }
  const epreuve = {
    affirmation: deLOeuvre[randomInt(deLOeuvre.length)],
    vraie: randomInt(2) === 0,
  }
  epreuvesOuvertes.set(cle(visiteur, idOeuvre), epreuve)
  return epreuve
}

export function epreuveDeLOeuvre(visiteur: Visiteur, idOeuvre: string): Epreuve {
  oeuvreDevoileePour(visiteur, idOeuvre)
  if (visiteur.activitesReussies.includes(idOeuvre)) {
    throw new ErreurDeVisite('Cette œuvre est déjà découverte.')
  }

  const epreuve = epreuvesOuvertes.get(cle(visiteur, idOeuvre)) ?? ouvrirUneEpreuve(visiteur, idOeuvre)
  const { affirmation, vraie } = epreuve
  return { oeuvre: idOeuvre, affirmation: vraie ? affirmation.vraie : affirmation.fausse }
}

function lireLaReponse(valeur: unknown): boolean | null {
  const texte = String(valeur ?? '').trim().toLowerCase()
  if (texte === 'vrai') {
    return true
  }
  if (texte === 'faux') {
    return false
  }
  return null
}

export function repondreALEpreuve(visiteur: Visiteur, idOeuvre: string, reponse: unknown): ResultatDEpreuve {
  const croitVrai = lireLaReponse(reponse)
  if (croitVrai === null) {
    throw new ErreurDeVisite('Réponse invalide : vrai ou faux.')
  }

  const epreuve = epreuvesOuvertes.get(cle(visiteur, idOeuvre))
  if (!epreuve) {
    throw new ErreurDeVisite("Lisez d'abord l'affirmation d'ARCHIVE sur cette œuvre.")
  }
  epreuvesOuvertes.delete(cle(visiteur, idOeuvre))

  const juste = croitVrai === epreuve.vraie
  let recompense: Recompense = { billetsGagnes: 0, bonusDeSalle: 0 }
  if (juste) {
    recompense = recompenserUneReussite(visiteur, idOeuvre)
  } else {
    visiteur.echecsAuxMiniJeux[idOeuvre] = echecsAuMiniJeu(visiteur, idOeuvre) + 1
  }

  return {
    juste,
    etaitVraie: epreuve.vraie,
    correction: epreuve.affirmation.correction,
    ...recompense,
    visiteur,
  }
}
