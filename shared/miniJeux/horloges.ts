import type { TextesDuMiniJeu } from './types'

// Rajeunir à moitié (vieillir sans maladie) : chaque cellule a une horloge d'âge qui avance.
// Une dose la rajeunit d'un coup ; à zéro, elle redevient cellule souche et oublie son rôle.
// Il faut amener toutes les cellules dans la bande en même temps. Aucun secret : le site et le
// serveur rejouent les mêmes doses avec la même fonction.

export type Cellule = {
  nom: string
  age: number
  // Années d'âge gagnées par seconde.
  vitesse: number
}

export type ParametresHorloges = TextesDuMiniJeu & {
  noms: string[]
  ageMinimum: number
  ageMaximumAuDepart: number
  vitesseMinimum: number
  vitesseMaximum: number
  ageMaximum: number
  bandeBasse: number
  bandeHaute: number
  dose: number
  secondes: number
}

export type DonneesHorloges = {
  cellules: Cellule[]
  ageMaximum: number
  bandeBasse: number
  bandeHaute: number
  dose: number
  secondes: number
}

export type Dose = {
  cellule: number
  // Secondes de jeu écoulées, pauses non comprises.
  temps: number
}

export type ReponseHorloges = {
  doses: Dose[]
  fin: number
}

export type EtatDesCellules = {
  ages: number[]
  oubliees: boolean[]
}

export const MINI_JEU_HORLOGES: ParametresHorloges = {
  titre: 'Rajeunir à moitié',
  consigne:
    "Chaque cellule vieillit sous vos yeux. Une dose la rajeunit, mais à zéro elle oublie son rôle. " +
    'Amenez toutes les cellules dans la bande dorée en même temps, sans en perdre une.',
  explication:
    "En 2006, Shinya Yamanaka a montré qu'avec quatre gènes, on pouvait ramener une cellule adulte à " +
    "l'état de cellule souche : jeune, mais sans mémoire de ce qu'elle était, peau, cartilage ou neurone. " +
    "Il a fallu plus de trente ans pour apprendre à ne la rajeunir qu'à moitié, sans qu'elle oublie son " +
    "rôle. En 2042, les premiers traitements retardent ainsi l'arthrose, la cataracte et certaines démences.",
  noms: ['Peau', 'Cartilage', 'Cristallin', 'Neurone', 'Muscle', 'Foie'],
  ageMinimum: 55,
  ageMaximumAuDepart: 85,
  vitesseMinimum: 0.6,
  vitesseMaximum: 2,
  ageMaximum: 100,
  bandeBasse: 30,
  bandeHaute: 45,
  dose: 12,
  secondes: 45,
}

function vieillir(donnees: DonneesHorloges, etat: EtatDesCellules, secondes: number) {
  etat.ages = etat.ages.map((age, rang) => {
    if (etat.oubliees[rang]) {
      return age
    }
    return Math.min(donnees.ageMaximum, age + donnees.cellules[rang].vitesse * secondes)
  })
}

// L'âge de chaque cellule au temps donné, une fois les doses (déjà triées par temps) appliquées.
export function etatAuTemps(donnees: DonneesHorloges, doses: Dose[], temps: number): EtatDesCellules {
  const etat: EtatDesCellules = {
    ages: donnees.cellules.map((cellule) => cellule.age),
    oubliees: donnees.cellules.map(() => false),
  }
  let instant = 0
  for (const dose of doses) {
    if (dose.temps > temps) {
      break
    }
    vieillir(donnees, etat, dose.temps - instant)
    instant = dose.temps
    if (!etat.oubliees[dose.cellule]) {
      etat.ages[dose.cellule] = Math.max(etat.ages[dose.cellule] - donnees.dose, 0)
      etat.oubliees[dose.cellule] = etat.ages[dose.cellule] === 0
    }
  }
  vieillir(donnees, etat, temps - instant)
  return etat
}

// L'âge affiché est arrondi : la bande se juge sur ce même arrondi.
export function dansLaBande(donnees: DonneesHorloges, age: number): boolean {
  const affiche = Math.round(age)
  return affiche >= donnees.bandeBasse && affiche <= donnees.bandeHaute
}

export function toutesDansLaBande(donnees: DonneesHorloges, etat: EtatDesCellules): boolean {
  return etat.ages.every((age, rang) => !etat.oubliees[rang] && dansLaBande(donnees, age))
}
