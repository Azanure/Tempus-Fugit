import type { TextesDuMiniJeu } from './types'

// Le faisceau (soleil livré depuis l'espace) : la centrale en orbite tire son faisceau vers le bas,
// on tourne des miroirs par pas de 45° pour l'amener sur le champ d'antennes.
// Aucun secret ici : le site trace le faisceau lui-même, le serveur refait le même calcul.

// L'orientation d'un miroir, en pas de 45° dans le sens des aiguilles d'une montre :
// 0 « — », 1 « \ », 2 « | », 3 « / ».
export type Orientation = 0 | 1 | 2 | 3

export type Position = {
  colonne: number
  ligne: number
}

export type Grille = {
  colonnes: number
  lignes: number
  // La colonne sous la centrale, et celle du champ d'antennes sous la grille.
  source: number
  recepteur: number
  miroirs: Position[]
  debris: Position[]
  depart: Orientation[]
}

export type ParametresMiroirs = TextesDuMiniJeu & {
  secondes: number
  colonnes: number
  lignes: number
}

export type DonneesMiroirs = {
  grilles: Grille[]
  secondes: number
}

// Les orientations des miroirs de chaque grille réussie, dans l'ordre.
export type ReponseMiroirs = {
  orientations: number[][]
}

export type FinDuFaisceau = 'recepteur' | 'a-cote' | 'espace' | 'renvoye' | 'debris'

export type Trajet = {
  // Les cases traversées, de la centrale (ligne -1) jusqu'à l'arrêt du faisceau.
  cases: Position[]
  fin: FinDuFaisceau
}

export const MINI_JEU_MIROIRS: ParametresMiroirs = {
  titre: 'Le faisceau',
  consigne:
    'La centrale solaire en orbite envoie son énergie vers le sol. Tournez les miroirs relais par pas de 45° ' +
    "pour que le faisceau atteigne le champ d'antennes, sans toucher les débris. Trois réglages en 75 secondes.",
  explication:
    "En 2023, un petit satellite de Caltech a prouvé qu'on pouvait envoyer de l'énergie sans fil depuis " +
    "l'orbite. En 2040, de grandes centrales solaires tournent autour de la Terre, éclairées en permanence, " +
    "et renvoient leur énergie par micro-ondes vers des champs d'antennes au sol. Le faisceau doit être " +
    "visé avec précision sur ces antennes. Ni nuages, ni nuit : la production ne s'arrête jamais.",
  secondes: 75,
  colonnes: 9,
  lignes: 4,
}

type Direction = { dx: number; dy: number }

function memeCase(a: Position, b: Position): boolean {
  return a.colonne === b.colonne && a.ligne === b.ligne
}

export function indexDuMiroir(grille: Grille, position: Position): number {
  return grille.miroirs.findIndex((miroir) => memeCase(miroir, position))
}

function estUnDebris(grille: Grille, position: Position): boolean {
  return grille.debris.some((debris) => memeCase(debris, position))
}

// Renvoie null quand le miroir, vu de face, renvoie le faisceau d'où il vient.
function reflechir(direction: Direction, orientation: Orientation): Direction | null {
  const { dx, dy } = direction
  if (orientation === 1) {
    return { dx: dy, dy: dx }
  }
  if (orientation === 3) {
    return { dx: -dy, dy: -dx }
  }
  const horizontal = orientation === 0
  const deProfil = horizontal ? dy === 0 : dx === 0
  return deProfil ? direction : null
}

function horsDeLaGrille(grille: Grille, position: Position): boolean {
  return position.colonne < 0 || position.colonne >= grille.colonnes || position.ligne < 0 || position.ligne >= grille.lignes
}

export function suivreLeFaisceau(grille: Grille, orientations: Orientation[]): Trajet {
  const cases: Position[] = [{ colonne: grille.source, ligne: -1 }]
  let position: Position = { colonne: grille.source, ligne: 0 }
  let direction: Direction = { dx: 0, dy: 1 }
  const pasMaximum = grille.colonnes * grille.lignes * 4

  for (let pas = 0; pas < pasMaximum; pas++) {
    cases.push(position)
    if (horsDeLaGrille(grille, position)) {
      if (position.ligne === grille.lignes) {
        return { cases, fin: position.colonne === grille.recepteur ? 'recepteur' : 'a-cote' }
      }
      return { cases, fin: 'espace' }
    }
    if (estUnDebris(grille, position)) {
      return { cases, fin: 'debris' }
    }
    const miroir = indexDuMiroir(grille, position)
    if (miroir >= 0) {
      const nouvelle = reflechir(direction, orientations[miroir])
      if (!nouvelle) {
        return { cases, fin: 'renvoye' }
      }
      direction = nouvelle
    }
    position = { colonne: position.colonne + direction.dx, ligne: position.ligne + direction.dy }
  }
  return { cases, fin: 'espace' }
}
