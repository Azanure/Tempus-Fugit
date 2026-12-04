import { prochaineDecouverte } from './progression'
import { BILLETS_AU_DEPART } from './regles'
import type { Visiteur } from './types'

// Les grands moments de l'histoire. Chacun n'arrive qu'une fois par visiteur.
export const ACCUEIL_DU_GARDIEN = 'accueil-du-gardien'
export const FIN_DU_MUSEE = 'fin-du-musee'
export const FIN_DU_MONDE = 'fin-du-monde'

export const MOMENTS_DU_RECIT = [ACCUEIL_DU_GARDIEN, FIN_DU_MUSEE, FIN_DU_MONDE]

type VisiteurOuPersonne = Visiteur | null | undefined

export function aVecu(visiteur: VisiteurOuPersonne, moment: string): boolean {
  return visiteur?.momentsDuRecit.includes(moment) ?? false
}

// Toutes les œuvres du musée sont découvertes : leurs activités sont réussies.
export function aToutDecouvert(visiteur: VisiteurOuPersonne): boolean {
  return Boolean(visiteur) && prochaineDecouverte(visiteur) === undefined
}

// Y a-t-il quelque chose à reprendre ? Sinon, « Continuer » n'a pas de sens.
export function aCommenceLaVisite(visiteur: VisiteurOuPersonne): boolean {
  if (!visiteur) {
    return false
  }
  return (
    visiteur.momentsDuRecit.length > 0 ||
    visiteur.activitesReussies.length > 0 ||
    visiteur.oeuvresDevoilees.length > 0 ||
    visiteur.inventionsSurLaCarte.length > 0 ||
    visiteur.ameliorations.length > 0 ||
    visiteur.billets !== BILLETS_AU_DEPART
  )
}
