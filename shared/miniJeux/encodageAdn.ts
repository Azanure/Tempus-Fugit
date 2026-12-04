import type { TextesDuMiniJeu } from './types'

// Encoder le savoir (la Bibliothèque dans une goutte) : chaque lettre devient son rang dans l'alphabet,
// écrit sur 6 bits, puis chaque paire de bits devient une base de l'ADN.

export type Base = 'A' | 'C' | 'G' | 'T'

export const BASES: Base[] = ['A', 'C', 'G', 'T']

export const BITS_DES_BASES: Record<Base, string> = {
  A: '00',
  C: '01',
  G: '10',
  T: '11',
}

export const BITS_PAR_LETTRE = 6
export const BASES_PAR_LETTRE = BITS_PAR_LETTRE / 2

export type ParametresEncodageAdn = TextesDuMiniJeu & {
  mots: string[]
  secondes: number
}

export type DonneesEncodageAdn = {
  mot: string
  secondes: number
}

export type ReponseEncodageAdn = {
  bases: string
}

export const MINI_JEU_ENCODAGE_ADN: ParametresEncodageAdn = {
  titre: 'Encoder le savoir',
  consigne:
    "Chaque lettre est écrite en binaire, sur 6 bits. L'ADN n'a que quatre bases : A, C, G et T, " +
    'deux bits chacune. Traduisez le mot en bases avant la fin du temps.',
  explication:
    "Un fichier n'est qu'une suite de 0 et de 1. L'ADN s'écrit avec quatre bases, A, C, G et T : chacune " +
    'peut donc porter deux bits. On traduit les bits en bases, on fabrique la molécule, et pour relire on la ' +
    "séquence. En 2038, les livres, les films et les archives de l'Humanité sont encodés ainsi dans de l'ADN " +
    "synthétique : quelques grammes suffisent, et une goutte se conserve des milliers d'années, quand un " +
    "serveur chauffe et s'use.",
  mots: ['LIRE', 'FILM', 'MOTS', 'CODE', 'SONS'],
  secondes: 90,
}

export function rangDeLaLettre(lettre: string): number {
  return lettre.charCodeAt(0) - 'A'.charCodeAt(0) + 1
}

export function bitsDeLaLettre(lettre: string): string {
  return rangDeLaLettre(lettre).toString(2).padStart(BITS_PAR_LETTRE, '0')
}

export function baseDesBits(bits: string): Base {
  return BASES.find((base) => BITS_DES_BASES[base] === bits) ?? 'A'
}

export function encoderLaLettre(lettre: string): string {
  const bits = bitsDeLaLettre(lettre)
  let bases = ''
  for (let rang = 0; rang < bits.length; rang += 2) {
    bases += baseDesBits(bits.slice(rang, rang + 2))
  }
  return bases
}
