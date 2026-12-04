import type { TextesDuMiniJeu } from './types'

// Le coffrage (le béton qui mange du CO₂) : une couche de béton frais glisse au-dessus du chantier,
// on l'arrête bien au-dessus de la précédente. Ce qui dépasse tombe. Les positions se comptent
// en pixels de la scène ; le serveur rejoue chaque couche à partir des positions envoyées.

export type Couche = {
  x: number
  largeur: number
}

export type ParametresCoffrage = TextesDuMiniJeu & {
  couches: number
  largeurDeLaScene: number
  largeurInitiale: number
  vitesseInitiale: number
  // Pixels par seconde gagnés à chaque couche.
  acceleration: number
  // Une couche posée à moins de ce nombre de pixels de la précédente est parfaitement alignée.
  tolerance: number
  // Le CO₂ gardé par une couche, en kilos par pixel de largeur.
  kilosParPixel: number
}

export type DonneesCoffrage = Omit<ParametresCoffrage, keyof TextesDuMiniJeu>

// La position (bord gauche) de chaque couche au moment où le joueur l'a arrêtée.
export type ReponseCoffrage = {
  positions: number[]
}

export type CouchePosee = {
  couche: Couche | null
  parfaite: boolean
}

export const MINI_JEU_COFFRAGE: ParametresCoffrage = {
  titre: 'Le coffrage',
  consigne:
    'Chaque couche de béton glisse au-dessus du chantier : arrêtez-la bien au-dessus de la précédente. ' +
    'Ce qui dépasse tombe, et la suivante sera plus étroite. Montez neuf couches.',
  explication:
    'Le ciment produisait environ 8 % des émissions mondiales de CO₂. Des chercheurs ont appris à injecter ' +
    "du CO₂ capturé dans le béton frais, où il se change en pierre, et à remplacer une partie du clinker par " +
    "de l'argile cuite. En 2029, ces recettes deviennent la règle sur les grands chantiers : chaque couche " +
    "coulée garde du carbone au lieu d'en rejeter.",
  couches: 9,
  largeurDeLaScene: 560,
  largeurInitiale: 200,
  vitesseInitiale: 170,
  acceleration: 16,
  tolerance: 5,
  kilosParPixel: 0.1,
}

export function premiereCouche(largeurDeLaScene: number, largeurInitiale: number): Couche {
  return { x: (largeurDeLaScene - largeurInitiale) / 2, largeur: largeurInitiale }
}

export function poserUneCouche(dessous: Couche, x: number, tolerance: number): CouchePosee {
  if (Math.abs(x - dessous.x) <= tolerance) {
    return { couche: { ...dessous }, parfaite: true }
  }
  const gauche = Math.max(x, dessous.x)
  const droite = Math.min(x + dessous.largeur, dessous.x + dessous.largeur)
  if (droite <= gauche) {
    return { couche: null, parfaite: false }
  }
  return { couche: { x: gauche, largeur: droite - gauche }, parfaite: false }
}

export function kilosDeLaCouche(couche: Couche, kilosParPixel: number): number {
  return Math.round(couche.largeur * kilosParPixel)
}
