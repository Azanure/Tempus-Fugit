import type { TextesDuMiniJeu } from './types'

// Le dessalement solaire (eau de mer potable) : trois réglages qui agissent les uns sur les autres.
// Il faut produire assez d'eau douce, sans sel, avec peu d'énergie du réseau, en quelques essais.
// L'usine (ses coefficients) reste au serveur : le site ne connaît que les mesures de chaque essai.

export type Reglage = {
  soleil: number
  pression: number
  filtre: number
}

export type Mesure = {
  // En mètres cubes par jour.
  debit: number
  // En grammes de sel par litre d'eau produite.
  sel: number
  // En kilowattheures du réseau par mètre cube.
  energie: number
}

export type ParametresDessalement = TextesDuMiniJeu & {
  essais: number
  reglageMaximum: number
  selMaximum: number
  energieMaximum: number
  toleranceDuDebit: number
}

export type DonneesDessalement = {
  essais: number
  reglageMaximum: number
  debitMinimum: number
  debitMaximum: number
  selMaximum: number
  energieMaximum: number
}

export type CoupDessalement = Reglage & {
  essai: number
}

export type ReponseAuCoupDessalement = Mesure & {
  reussi: boolean
}

export const MINI_JEU_DESSALEMENT: ParametresDessalement = {
  titre: 'Le dessalement solaire',
  consigne:
    "Réglez l'unité d'un village côtier : assez d'eau douce, moins de 0,5 g de sel par litre et peu " +
    "d'énergie du réseau. Les trois réglages agissent les uns sur les autres. Six essais.",
  explication:
    "Pour dessaler, on pousse l'eau de mer à travers une membrane plus fort que sa pression osmotique " +
    "(environ 27 bars) : l'eau passe, le sel reste. C'est l'osmose inverse. Il fallait beaucoup d'énergie, " +
    "donc beaucoup d'argent. De nouvelles membranes, mises au point avec l'aide de l'IA, et des panneaux " +
    "solaires devenus très bon marché changent les calculs : en 2035, une petite unité suffit pour un " +
    "village côtier.",
  essais: 6,
  reglageMaximum: 10,
  selMaximum: 0.5,
  energieMaximum: 1.5,
  toleranceDuDebit: 0.15,
}

export function mesureReussie(mesure: Mesure, donnees: DonneesDessalement): boolean {
  return (
    mesure.debit >= donnees.debitMinimum &&
    mesure.debit <= donnees.debitMaximum &&
    mesure.sel <= donnees.selMaximum &&
    mesure.energie <= donnees.energieMaximum
  )
}
