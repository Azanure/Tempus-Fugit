import type { TextesDuMiniJeu } from './types'

// Tester l'avenir (jumeau numérique) : on choisit des projets dans un budget, puis on lance la
// tempête dans le jumeau. La hauteur d'eau de chaque quartier reste au serveur : seule une
// simulation la montre. Les hauteurs se comptent en décimètres pour éviter les arrondis.

export type IdQuartier = 'hauts' | 'centre' | 'berges' | 'plage' | 'port' | 'docks'

export type IdProjet = 'digue' | 'quais' | 'parc' | 'pompes' | 'reloger'

export type ModeleDeQuartier = {
  id: IdQuartier
  nom: string
  habitantsMinimum: number
  habitantsMaximum: number
  eauMinimum: number
  eauMaximum: number
}

export type Projet = {
  id: IdProjet
  nom: string
  effet: string
  cout: number
  baisses: Partial<Record<IdQuartier, number>>
  reloge?: IdQuartier
}

export type ParametresJumeau = TextesDuMiniJeu & {
  quartiers: ModeleDeQuartier[]
  projets: Projet[]
  budget: number
  objectif: number
  simulations: number
}

export type Quartier = {
  id: IdQuartier
  nom: string
  // En milliers d'habitants.
  habitants: number
}

export type DonneesJumeau = {
  quartiers: Quartier[]
  projets: Projet[]
  budget: number
  objectif: number
  simulations: number
}

export type CoupJumeau = {
  projets: IdProjet[]
}

export type QuartierSimule = {
  id: IdQuartier
  eau: number
  auSec: boolean
  reloge: boolean
}

export type ReponseAuCoupJumeau = {
  quartiers: QuartierSimule[]
  partAuSec: number
  simulationsRestantes: number
}

export type ReponseJumeau = {
  projets: IdProjet[]
}

export const MINI_JEU_JUMEAU: ParametresJumeau = {
  titre: "Tester l'avenir",
  consigne:
    'Une forte tempête est annoncée sur la ville. Choisissez des projets sans dépasser le budget, ' +
    "puis lancez la tempête dans le jumeau numérique pour voir où va l'eau. " +
    'Trois simulations, puis validez un plan qui garde au sec au moins 80 % des habitants.',
  explication:
    "Un jumeau numérique sert à essayer avant de décider : on y lance la même tempête autant de fois " +
    "qu'il faut, avec ou sans digue, sans risquer une seule maison. Le programme Destination Earth, " +
    "lancé par l'Union européenne en 2022, simule en 2039 l'océan, l'air, les villes et les champs au " +
    "kilomètre près. Il a montré très tôt où l'eau irait. On ne l'a pas toujours écouté.",
  budget: 7,
  objectif: 80,
  simulations: 3,
  quartiers: [
    { id: 'hauts', nom: 'Les Hauts', habitantsMinimum: 4, habitantsMaximum: 7, eauMinimum: 0, eauMaximum: 0 },
    { id: 'centre', nom: 'Le Centre', habitantsMinimum: 12, habitantsMaximum: 20, eauMinimum: 2, eauMaximum: 12 },
    { id: 'berges', nom: 'Les Berges', habitantsMinimum: 5, habitantsMaximum: 10, eauMinimum: 4, eauMaximum: 15 },
    { id: 'plage', nom: 'La Plage', habitantsMinimum: 4, habitantsMaximum: 8, eauMinimum: 6, eauMaximum: 20 },
    { id: 'port', nom: 'Le Port', habitantsMinimum: 7, habitantsMaximum: 12, eauMinimum: 5, eauMaximum: 18 },
    { id: 'docks', nom: 'Les Docks', habitantsMinimum: 5, habitantsMaximum: 9, eauMinimum: 4, eauMaximum: 14 },
  ],
  projets: [
    {
      id: 'digue',
      nom: 'Digue sur le front de mer',
      effet: '−1 m : Plage, Port, Docks',
      cout: 5,
      baisses: { plage: 10, port: 10, docks: 10 },
    },
    {
      id: 'quais',
      nom: 'Surélever les quais',
      effet: '−1 m : Port',
      cout: 2,
      baisses: { port: 10 },
    },
    {
      id: 'parc',
      nom: 'Parc inondable',
      effet: '−1 m : Centre, Berges',
      cout: 3,
      baisses: { centre: 10, berges: 10 },
    },
    {
      id: 'pompes',
      nom: 'Stations de pompage',
      effet: '−0,5 m : Centre, Docks',
      cout: 2,
      baisses: { centre: 5, docks: 5 },
    },
    {
      id: 'reloger',
      nom: 'Reloger la Plage',
      effet: 'Ses habitants vont aux Hauts',
      cout: 3,
      baisses: {},
      reloge: 'plage',
    },
  ],
}

export function coutDuPlan(projets: Projet[], choisis: IdProjet[]): number {
  return projets.filter((projet) => choisis.includes(projet.id)).reduce((somme, projet) => somme + projet.cout, 0)
}
