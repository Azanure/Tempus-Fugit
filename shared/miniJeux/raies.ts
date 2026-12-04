import type { TextesDuMiniJeu } from './types'

// Le spectre (une planète habitable) : chaque gaz de l'atmosphère creuse des raies sombres, toujours
// aux mêmes longueurs d'onde. On compare les spectres de plusieurs mondes aux raies de référence pour
// trouver celui qui a ensemble de la vapeur d'eau, de l'oxygène et du méthane.
// Les raies de référence sont publiques ; la bonne planète de chaque manche reste au serveur.

export type Gaz = 'eau' | 'oxygene' | 'methane' | 'dioxyde'

export type Reference = {
  gaz: Gaz
  formule: string
  nom: string
  // Longueurs d'onde en micromètres.
  raies: number[]
}

export type Raie = {
  position: number
  profondeur: number
}

export type Planete = {
  nom: string
  raies: Raie[]
}

export type ParametresRaies = TextesDuMiniJeu & {
  manches: number
  planetesParManche: number
  erreursPermises: number
  // Les mélanges des autres mondes : il y manque toujours au moins un des trois gaz.
  leurres: Gaz[][]
}

export type DonneesRaies = {
  manches: Planete[][]
  erreursPermises: number
}

export type CoupRaies = {
  manche: number
  choix: number
}

export type ReponseAuCoupRaies = {
  juste: boolean
  bonne: number
  gazDesPlanetes: Gaz[][]
}

export const LONGUEUR_D_ONDE_MINIMUM = 0.6
export const LONGUEUR_D_ONDE_MAXIMUM = 2.4
export const GAZ_RECHERCHES: Gaz[] = ['eau', 'oxygene', 'methane']

export const REFERENCES: Reference[] = [
  { gaz: 'eau', formule: 'H₂O', nom: "vapeur d'eau", raies: [0.94, 1.14, 1.38, 1.87] },
  { gaz: 'oxygene', formule: 'O₂', nom: 'oxygène', raies: [0.69, 0.76, 1.27] },
  { gaz: 'methane', formule: 'CH₄', nom: 'méthane', raies: [0.89, 1.66, 2.32] },
  { gaz: 'dioxyde', formule: 'CO₂', nom: 'dioxyde de carbone', raies: [1.58, 2.01, 2.06] },
]

export const MINI_JEU_RAIES: ParametresRaies = {
  titre: 'Le spectre',
  consigne:
    "Chaque gaz laisse des raies sombres dans la lumière qui traverse l'air d'une planète. " +
    "Affichez les raies de référence, puis trouvez le monde qui a à la fois de la vapeur d'eau, " +
    "de l'oxygène et du méthane. Quatre manches, une erreur permise.",
  explication:
    "Quand la lumière d'une étoile traverse l'atmosphère d'une planète, chaque gaz absorbe des longueurs " +
    "d'onde bien précises : des raies sombres, comme une signature. Depuis 2022, le télescope James Webb " +
    "lisait ainsi l'air des exoplanètes. En 2043, son successeur, le Habitable Worlds Observatory, trouve " +
    "ensemble de la vapeur d'eau, de l'oxygène et du méthane autour d'une étoile voisine. Un monde où l'on " +
    "pourrait respirer : Nova.",
  manches: 4,
  planetesParManche: 3,
  erreursPermises: 1,
  leurres: [
    ['eau', 'oxygene'],
    ['eau', 'methane', 'dioxyde'],
    ['oxygene', 'methane'],
    ['eau', 'oxygene', 'dioxyde'],
    ['oxygene', 'methane', 'dioxyde'],
    ['eau', 'dioxyde'],
    ['methane', 'dioxyde'],
  ],
}
