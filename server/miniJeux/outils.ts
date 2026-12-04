import { randomInt } from 'node:crypto'
import { ErreurDeVisite } from '../visiteurs'
import type { PartieEnCours } from './types'

export function lireChamp(objet: unknown, nom: string): unknown {
  if (typeof objet !== 'object' || objet === null) {
    return undefined
  }
  return (objet as Record<string, unknown>)[nom]
}

export function lireNombre(objet: unknown, nom: string, minimum: number, maximum: number): number {
  const valeur = lireChamp(objet, nom)
  const valide = typeof valeur === 'number' && Number.isFinite(valeur) && valeur >= minimum && valeur <= maximum
  if (!valide) {
    throw new ErreurDeVisite('Cette partie a envoyé une valeur impossible.')
  }
  return valeur
}

export function lireListe(objet: unknown, nom: string, longueurMaximum: number): unknown[] {
  const valeur = lireChamp(objet, nom)
  if (!Array.isArray(valeur) || valeur.length > longueurMaximum) {
    throw new ErreurDeVisite('Cette partie a envoyé une liste impossible.')
  }
  return valeur
}

export function melanger<T>(elements: T[]): T[] {
  const melange = [...elements]
  for (let i = melange.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    const temporaire = melange[i]
    melange[i] = melange[j]
    melange[j] = temporaire
  }
  return melange
}

export function nombreAuHasard(minimum: number, maximum: number): number {
  return minimum + (randomInt(1_000_000) / 1_000_000) * (maximum - minimum)
}

export function dureeDeLaPartie(partie: PartieEnCours): number {
  return Date.now() - partie.debut
}

// Pour les jeux d'adresse : un score envoyé trop vite n'a pas pu être joué.
export function exigerUneDureeMinimale(partie: PartieEnCours, millisecondes: number) {
  if (dureeDeLaPartie(partie) < millisecondes) {
    throw new ErreurDeVisite('Cette partie est terminée bien trop vite pour avoir été jouée.')
  }
}

export function pluriel(nombre: number, mot: string): string {
  return nombre > 1 ? `${nombre} ${mot}s` : `${nombre} ${mot}`
}
