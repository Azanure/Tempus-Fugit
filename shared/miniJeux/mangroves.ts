import type { TextesDuMiniJeu } from './types'

// Les mangroves : on plante une forêt sur la vasière, entre la mer et les maisons.
// Chaque vague descend sa colonne et perd la moitié de sa force à chaque mangrove traversée.

export type ParametresMangroves = TextesDuMiniJeu & {
  colonnes: number
  rangees: number
  // La force qu'une maison supporte sans être inondée.
  forceSupportee: number
}

export type DonneesMangroves = Omit<ParametresMangroves, keyof TextesDuMiniJeu> & {
  // La force de la vague de chaque colonne, de 1 à 4.
  vagues: number[]
  maisons: boolean[]
  mangroves: number
}

export type Plantation = {
  colonne: number
  rangee: number
}

export type ReponseMangroves = {
  plantations: Plantation[]
}

export const MINI_JEU_MANGROVES: ParametresMangroves = {
  titre: 'Les mangroves',
  consigne:
    "Une tempête approche. Plantez vos mangroves sur la vasière : chaque arbre qu'une vague traverse lui retire " +
    "la moitié de sa force. Une maison tient tant que la vague qui l'atteint ne dépasse pas la force 1.",
  explication:
    "Les racines enchevêtrées des mangroves freinent l'eau : quelques centaines de mètres de forêt absorbent une " +
    "grande partie de la force des vagues, mieux que le béton. Et après une tempête, la mangrove repousse seule. " +
    "Du Bangladesh à l'Indonésie, on en replante des milliers de kilomètres, aux endroits exacts que désignent " +
    "les modèles : là où les vagues frappent fort et où il y a des maisons à protéger. Une digue s'use avec le " +
    'temps. Une forêt, elle, grandit.',
  colonnes: 7,
  rangees: 3,
  forceSupportee: 1,
}

export const PART_ABSORBEE_PAR_UNE_MANGROVE = 0.5

export function forceApresLaForet(force: number, mangroves: number): number {
  return force * (1 - PART_ABSORBEE_PAR_UNE_MANGROVE) ** mangroves
}

export function mangrovesDeLaColonne(plantations: Plantation[], colonne: number): number {
  return plantations.filter((plantation) => plantation.colonne === colonne).length
}

export function maisonALAbri(force: number, forceSupportee: number): boolean {
  return force <= forceSupportee
}

export function enForce(force: number): string {
  return String(Math.round(force * 100) / 100).replace('.', ',')
}
