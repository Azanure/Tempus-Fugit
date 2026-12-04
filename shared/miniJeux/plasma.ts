import type { TextesDuMiniJeu } from './types'

// Le plasma (fusion) : le plasma dérive vers la paroi du tokamak, on le repousse au centre.
// Sa position va de -1 (paroi de gauche) à 1 (paroi de droite). Pas de secret ici.

export type Vague = {
  frequence: number
  amplitude: number
  phase: number
}

export type Choc = {
  temps: number
  force: number
}

export type ParametresPlasma = TextesDuMiniJeu & {
  secondesNecessaires: number
  secondesMaximum: number
  zoneSure: number
  // Plus le plasma s'écarte du centre, plus il est poussé vers la paroi.
  instabilite: number
  poussee: number
  amortissement: number
  pauseApresDisruption: number
}

export type DonneesPlasma = Omit<ParametresPlasma, keyof TextesDuMiniJeu> & {
  vagues: Vague[]
  chocs: Choc[]
}

export type ReponsePlasma = {
  // Les secondes passées dans la zone sûre.
  energie: number
  disruptions: number
}

export const MINI_JEU_PLASMA: ParametresPlasma = {
  titre: 'Le plasma',
  consigne:
    'Le plasma dérive sans cesse vers la paroi du réacteur. Repoussez-le vers la zone centrale, où il produit ' +
    "de l'énergie, et remplissez la jauge avant la fin du temps. S'il touche la paroi, il s'éteint un instant.",
  explication:
    'Dans un tokamak, le plasma est dix fois plus chaud que le cœur du Soleil : aucune paroi ne le supporte. ' +
    "Des aimants géants le tiennent suspendu dans le vide, mais sa position est instable : il faut la corriger " +
    "des milliers de fois par seconde. Dès 2022, une IA avait appris à piloter ces aimants. Une énergie abondante, " +
    "sans carbone et presque sans déchets, raccordée au réseau en 2031. Arrivée tard, peut-être un peu trop tard.",
  secondesNecessaires: 16,
  secondesMaximum: 40,
  zoneSure: 0.4,
  instabilite: 1.6,
  poussee: 2.6,
  amortissement: 1.4,
  pauseApresDisruption: 1.5,
}

export function perturbation(vagues: Vague[], temps: number): number {
  return vagues.reduce(
    (total, vague) => total + vague.amplitude * Math.sin(2 * Math.PI * vague.frequence * temps + vague.phase),
    0,
  )
}
