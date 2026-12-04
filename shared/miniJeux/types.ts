import type { Visiteur } from '../types'
import type { Moteur } from './index'

// Ce que chaque mini-jeu doit raconter.
export type TextesDuMiniJeu = {
  titre: string
  // Une ou deux phrases, lues avant de jouer.
  consigne: string
  // Affichée à la fin, gagnée ou perdue : ce qu'on retient de la découverte.
  explication: string
}

// GET /api/minijeux/:idOeuvre
export type PresentationMiniJeu = {
  idOeuvre: string
  moteur: Moteur
  titre: string
  consigne: string
  billetsAGagner: number
  dejaReussie: boolean
}

// POST /api/minijeux/:idOeuvre/parties
// « donnees » dépend du jeu et ne contient jamais ce qui permettrait de tricher.
export type PartieMiniJeu<Donnees = unknown> = {
  idPartie: string
  idOeuvre: string
  moteur: Moteur
  donnees: Donnees
}

// Une ligne du bilan de fin de partie : une carte rangée, un essai…
export type LigneDeBilan = {
  texte: string
  juste: boolean
  explication?: string
}

// POST /api/minijeux/parties/:idPartie/fin
export type ResultatMiniJeu = {
  reussi: boolean
  score: number
  scoreMaximum: number
  // Une phrase courte, par exemple « 7 cartes sur 8 bien rangées ».
  bilan: string
  lignes: LigneDeBilan[]
  explication: string
  billetsGagnes: number
  bonusDeSalle: number
  visiteur: Visiteur
}
