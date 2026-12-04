import type { TextesDuMiniJeu } from './types'

// La muraille verte (Grande Muraille Verte) : le désert est en haut, les villages en bas.
// À chaque tour, on plante quelques arbres, puis le vent pousse le sable d'une rangée vers le bas,
// tout droit et en biais. Les arbres et les rochers l'arrêtent. Le serveur simule chaque tour.

export type Terrain = 'libre' | 'sable' | 'arbre' | 'rocher' | 'village' | 'ruine'

export type Carte = Terrain[][]

export type Parcelle = {
  colonne: number
  ligne: number
}

export type ParametresMuraille = TextesDuMiniJeu & {
  colonnes: number
  lignes: number
  arbresParTour: number
  dunes: number
  rochers: number
  villages: number
}

export type DonneesMuraille = {
  carte: Carte
  arbresParTour: number
}

export type CoupMuraille = {
  tour: number
  arbres: Parcelle[]
}

export type ReponseAuCoupMuraille = {
  carte: Carte
  fini: boolean
}

export const MINI_JEU_MURAILLE: ParametresMuraille = {
  titre: 'La muraille verte',
  consigne:
    "À chaque tour, plantez trois arbres, puis le vent pousse le sable d'une rangée vers les villages, " +
    "tout droit et en biais. Arbres et rochers l'arrêtent. Protégez tous les villages.",
  explication:
    "Lancée en 2007 par l'Union africaine, la Grande Muraille Verte devait traverser tout le Sahel, " +
    'du Sénégal à Djibouti, sur environ 8 000 kilomètres. Comme ici, des arbres isolés ne suffisent pas : ' +
    "le sable passe entre eux. Faute d'argent, elle a longtemps avancé par morceaux. Avec des drones " +
    'planteurs et des cartes des sols faites par satellite, le chantier accélère au début des années 2030. ' +
    'En 2034, la bande est continue, et des villages abandonnés se repeuplent.',
  colonnes: 10,
  lignes: 6,
  arbresParTour: 3,
  dunes: 2,
  rochers: 3,
  villages: 3,
}

function ensable(terrain: Terrain): boolean {
  return terrain === 'sable' || terrain === 'ruine'
}

function sableAuDessus(carte: Carte, parcelle: Parcelle): boolean {
  const { colonne, ligne } = parcelle
  if (ligne === 0) {
    return false
  }
  const rangee = carte[ligne - 1]
  return [colonne - 1, colonne, colonne + 1].some((voisine) => rangee[voisine] !== undefined && ensable(rangee[voisine]))
}

export function estMenacee(carte: Carte, parcelle: Parcelle): boolean {
  const terrain = carte[parcelle.ligne][parcelle.colonne]
  return (terrain === 'libre' || terrain === 'village') && sableAuDessus(carte, parcelle)
}

export function parcellesMenacees(carte: Carte): Parcelle[] {
  const menacees: Parcelle[] = []
  carte.forEach((rangee, ligne) =>
    rangee.forEach((_, colonne) => {
      if (estMenacee(carte, { colonne, ligne })) {
        menacees.push({ colonne, ligne })
      }
    }),
  )
  return menacees
}

// Le sable avance d'une rangée : une parcelle libre sous du sable (tout droit ou en biais) s'ensable,
// un village devient une ruine.
export function etendreLeSable(carte: Carte): Carte {
  const nouvelle = carte.map((rangee) => [...rangee])
  for (const { colonne, ligne } of parcellesMenacees(carte)) {
    nouvelle[ligne][colonne] = carte[ligne][colonne] === 'village' ? 'ruine' : 'sable'
  }
  return nouvelle
}

export function planter(carte: Carte, arbres: Parcelle[]): Carte {
  const nouvelle = carte.map((rangee) => [...rangee])
  for (const { colonne, ligne } of arbres) {
    nouvelle[ligne][colonne] = 'arbre'
  }
  return nouvelle
}

export function compter(carte: Carte, terrain: Terrain): number {
  return carte.flat().filter((autre) => autre === terrain).length
}
