import { estDecouverte, nomDeLaSalle, OEUVRES_DANS_L_ORDRE } from './progression'
import { PRIX_DES_INVENTIONS } from './regles'
import type { Oeuvre, Visiteur } from './types'

export const ANNEE_DE_DEPART = 2026
// L'année d'où revient le visiteur : celle du musée sous l'eau, tant qu'il n'a pas rembobiné le monde.
export const ANNEE_DU_RETOUR = 2046

// Les inventions apparaissent sur la carte dans le même ordre que celui du musée.
export const INVENTIONS_DANS_L_ORDRE: Oeuvre[] = OEUVRES_DANS_L_ORDRE

export function prixDeLInvention(invention: Oeuvre): number {
  return PRIX_DES_INVENTIONS[invention.salle] ?? 1
}

export function prochaineInvention(visiteur: Visiteur): Oeuvre | undefined {
  return INVENTIONS_DANS_L_ORDRE.find((invention) => !visiteur.inventionsSurLaCarte.includes(invention.id))
}

// On ne fait apparaître que ce qu'on a déjà découvert dans le musée : le temps n'avance pas plus loin.
export function inventionADecouvrirDAbord(visiteur: Visiteur, invention: Oeuvre): string | null {
  if (estDecouverte(visiteur, invention.id)) {
    return null
  }
  return `Découvrez-la d'abord dans le musée (${nomDeLaSalle(invention)}).`
}

export function anneeSurLaCarte(visiteur: Visiteur): number {
  const derniere = INVENTIONS_DANS_L_ORDRE.filter((invention) =>
    visiteur.inventionsSurLaCarte.includes(invention.id),
  ).at(-1)
  return derniere?.annee ?? ANNEE_DE_DEPART
}

export function anneeActuelle(visiteur: Visiteur): number {
  return visiteur.dansLePasse ? anneeSurLaCarte(visiteur) : ANNEE_DU_RETOUR
}

export function toutesLesInventionsSontApparues(visiteur: Visiteur): boolean {
  return visiteur.inventionsSurLaCarte.length >= INVENTIONS_DANS_L_ORDRE.length
}
