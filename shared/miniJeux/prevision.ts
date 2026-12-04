import type { TextesDuMiniJeu } from './types'

// La prévision (météo à trente jours) : une tempête avance chaque jour d'une case, dans le sens
// de la flèche de vent de sa case, et s'arrête quand elle touche la côte. On la regarde avancer,
// puis on désigne la case où elle sera dans quelques jours. Le serveur garde la vraie trajectoire.

export type Direction = 'n' | 'ne' | 'e' | 'se' | 's' | 'so' | 'o' | 'no'

export type Case = {
  colonne: number
  ligne: number
}

export type MancheDePrevision = {
  // vents[ligne][colonne], null sur la terre.
  vents: (Direction | null)[][]
  // Les positions déjà observées, jour après jour. La dernière est la position d'aujourd'hui.
  observees: Case[]
  jours: number
}

export type ParametresPrevision = TextesDuMiniJeu & {
  colonnes: number
  lignes: number
  // Pour chaque ligne, la colonne où commence la terre.
  debutDeLaTerre: number[]
  villes: Case[]
  joursAPrevoir: number[]
  joursObserves: number
  secondesParManche: number
  reussitesNecessaires: number
}

export type DonneesPrevision = Omit<ParametresPrevision, keyof TextesDuMiniJeu> & {
  manches: MancheDePrevision[]
}

// « null » : le temps était écoulé.
export type CoupPrevision = {
  manche: number
  case: Case | null
}

export type ReponseAuCoupPrevision = {
  juste: boolean
  // Les positions des jours suivants, jusqu'à la case d'arrivée.
  trajectoire: Case[]
}

export const DEPLACEMENTS: Record<Direction, Case> = {
  n: { colonne: 0, ligne: -1 },
  ne: { colonne: 1, ligne: -1 },
  e: { colonne: 1, ligne: 0 },
  se: { colonne: 1, ligne: 1 },
  s: { colonne: 0, ligne: 1 },
  so: { colonne: -1, ligne: 1 },
  o: { colonne: -1, ligne: 0 },
  no: { colonne: -1, ligne: -1 },
}

export const NOMS_DES_DIRECTIONS: Record<Direction, string> = {
  n: 'le nord',
  ne: 'le nord-est',
  e: "l'est",
  se: 'le sud-est',
  s: 'le sud',
  so: 'le sud-ouest',
  o: "l'ouest",
  no: 'le nord-ouest',
}

export const MINI_JEU_PREVISION: ParametresPrevision = {
  titre: 'La prévision',
  consigne:
    "Chaque jour, la tempête avance d'une case dans le sens de la flèche de sa case. Quand elle touche " +
    "la côte, elle s'arrête : c'est là que l'eau frappe. Regardez-la avancer, puis désignez la case où elle " +
    'sera dans quelques jours. Trois prévisions, deux justes suffisent.',
  explication:
    "Une prévision suit le vent de jour en jour : plus on regarde loin, plus la moindre erreur grandit. " +
    "Dès 2023, des modèles d'IA comme GraphCast faisaient mieux que les prévisions classiques, en quelques " +
    'minutes au lieu de plusieurs heures de supercalculateur. Dix ans plus tard, leurs successeurs ' +
    "annoncent tempêtes et crues un mois à l'avance. L'eau venait quand même, mais on savait où : " +
    'on évacuait à temps et on fermait les barrières la veille.',
  colonnes: 11,
  lignes: 5,
  debutDeLaTerre: [9, 8, 9, 8, 9],
  villes: [
    { colonne: 8, ligne: 1 },
    { colonne: 9, ligne: 2 },
    { colonne: 8, ligne: 3 },
    { colonne: 10, ligne: 0 },
    { colonne: 10, ligne: 4 },
  ],
  joursAPrevoir: [3, 4, 5],
  joursObserves: 3,
  secondesParManche: 25,
  reussitesNecessaires: 2,
}

export function estSurTerre(position: Case, debutDeLaTerre: number[]): boolean {
  return position.colonne >= debutDeLaTerre[position.ligne]
}

export function memeCase(a: Case, b: Case): boolean {
  return a.colonne === b.colonne && a.ligne === b.ligne
}

export function nomDeLaCase(position: Case): string {
  return `${String.fromCharCode(65 + position.colonne)}${position.ligne + 1}`
}
