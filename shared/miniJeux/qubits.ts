import type { TextesDuMiniJeu } from './types'

// Les qubits : une puce de 3 × 3 qubits. Agir sur un qubit le retourne, avec ceux qui lui sont
// intriqués (ses voisins). Il faut tout ramener à 0 en un nombre limité d'actions.

export type ParametresQubits = TextesDuMiniJeu & {
  cote: number
  erreurs: number
  actionsMaximum: number
}

export type DonneesQubits = {
  cote: number
  // true : le qubit est à 1 (retourné par une erreur).
  etat: boolean[]
  actionsMaximum: number
}

export type ReponseQubits = {
  actions: number[]
}

export const MINI_JEU_QUBITS: ParametresQubits = {
  titre: 'Les qubits',
  consigne:
    'Des erreurs ont retourné des qubits. Ramenez-les tous à 0 : agir sur un qubit le retourne, ' +
    'et retourne aussi ceux qui lui sont intriqués, reliés par un trait. Sept actions au plus.',
  explication:
    "Un qubit est si fragile qu'un rien le fait basculer : c'est pour cela que les premiers ordinateurs " +
    "quantiques faisaient trop d'erreurs pour servir. La correction d'erreurs répartit chaque information sur " +
    'de nombreux qubits liés entre eux, repère les erreurs sans lire le calcul et les répare à mesure. Montrée ' +
    'sur de petites puces vers 2024, elle passe ensuite à grande échelle : en 2037, une machine simule exactement ' +
    'des molécules hors de portée de tout ordinateur classique.',
  cote: 3,
  erreurs: 3,
  actionsMaximum: 7,
}

export function qubitsIntriques(position: number, cote: number): number[] {
  const ligne = Math.floor(position / cote)
  const colonne = position % cote
  const voisins = [position]
  if (ligne > 0) {
    voisins.push(position - cote)
  }
  if (ligne < cote - 1) {
    voisins.push(position + cote)
  }
  if (colonne > 0) {
    voisins.push(position - 1)
  }
  if (colonne < cote - 1) {
    voisins.push(position + 1)
  }
  return voisins
}

export function agirSurUnQubit(etat: boolean[], position: number, cote: number): boolean[] {
  const nouvelEtat = [...etat]
  for (const voisin of qubitsIntriques(position, cote)) {
    nouvelEtat[voisin] = !nouvelEtat[voisin]
  }
  return nouvelEtat
}

export function qubitsAUn(etat: boolean[]): number {
  return etat.filter((retourne) => retourne).length
}
