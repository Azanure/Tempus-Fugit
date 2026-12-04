import type { TextesDuMiniJeu } from './types'

// Le robot chimiste (laboratoire autonome) : retrouver une couleur en mélangeant des gouttes
// de trois réactifs. Le bécher plein, on le mesure : le robot donne l'écart et un conseil.
// La recette cherchée est tirée par le serveur et n'est jamais envoyée au site.

export type Couleur = [number, number, number]

export type Reactif = {
  nom: string
  couleur: Couleur
}

// Le nombre de gouttes de chaque réactif, dans l'ordre des réactifs.
export type Gouttes = number[]

export type ParametresPaillasse = TextesDuMiniJeu & {
  reactifs: Reactif[]
  capacite: number
  essais: number
}

export type DonneesPaillasse = Omit<ParametresPaillasse, keyof TextesDuMiniJeu> & {
  cible: Couleur
}

export type CoupPaillasse = {
  gouttes: Gouttes
}

export type MesurePaillasse = {
  // De 0 (la même couleur) à 100.
  ecart: number
  conseil: string
  juste: boolean
}

export const MINI_JEU_PAILLASSE: ParametresPaillasse = {
  titre: 'Le robot chimiste',
  consigne:
    'Retrouvez la couleur cible en mélangeant des gouttes de trois réactifs. Remplissez le bécher, ' +
    "puis mesurez : le robot vous donne l'écart et un conseil. Cinq mesures au plus.",
  explication:
    'Essayer, mesurer, corriger : vous venez de faire à la main la boucle de tout chercheur. Dans un ' +
    "laboratoire autonome, des bras robotisés préparent les échantillons et une IA lit les résultats, " +
    "puis choisit seule l'expérience suivante, jour et nuit. Nés au début des années 2020, à Liverpool " +
    'ou à Berkeley, ces laboratoires deviennent assez fiables en 2027 pour mener de vrais programmes : ' +
    'environ un an de recherche en une semaine.',
  reactifs: [
    { nom: 'bleu', couleur: [28, 150, 214] },
    { nom: 'rouge', couleur: [214, 44, 110] },
    { nom: 'jaune', couleur: [246, 206, 52] },
  ],
  capacite: 8,
  essais: 5,
}

// Les pigments se mélangent comme des filtres : chaque canal est une moyenne géométrique.
export function couleurDuMelange(reactifs: Reactif[], gouttes: Gouttes): Couleur {
  const total = gouttes.reduce((somme, nombre) => somme + nombre, 0)
  if (total === 0) {
    return [255, 255, 255]
  }
  const canal = (rang: number) => {
    let logarithmes = 0
    reactifs.forEach((reactif, position) => {
      logarithmes += gouttes[position] * Math.log(reactif.couleur[rang])
    })
    return Math.round(Math.exp(logarithmes / total))
  }
  return [canal(0), canal(1), canal(2)]
}

export function ecartEntre(premiere: Couleur, seconde: Couleur): number {
  const distance = Math.hypot(premiere[0] - seconde[0], premiere[1] - seconde[1], premiere[2] - seconde[2])
  return Math.round((distance / Math.hypot(255, 255, 255)) * 100)
}

export function enCss(couleur: Couleur): string {
  return `rgb(${couleur[0]}, ${couleur[1]}, ${couleur[2]})`
}

export function decrireLesGouttes(reactifs: Reactif[], gouttes: Gouttes): string {
  return reactifs.map((reactif, position) => `${gouttes[position]} ${reactif.nom}`).join(', ')
}
