import type { TextesDuMiniJeu } from './types'

// La fronde lunaire (Artemis II) : la capsule tourne autour de la Terre, il faut allumer
// le moteur quand elle traverse l'arc doré. Les positions se comptent en tours (de 0 à 1).

export type ParametresFronde = TextesDuMiniJeu & {
  libelleDuBouton: string
  essais: number
  reussitesNecessaires: number
  toursParSeconde: number
  // Largeur de l'arc doré au premier allumage, en part du tour complet.
  largeurInitiale: number
  // L'arc est multiplié par ce nombre après chaque allumage réussi.
  retrecissement: number
  messageReussi: string
  messageTropTot: string
  messageTropTard: string
}

export type DonneesFronde = Omit<ParametresFronde, keyof TextesDuMiniJeu> & {
  // Le centre de l'arc doré pour chaque essai. La Lune est toujours à l'opposé.
  centres: number[]
}

// La position de la capsule à chaque allumage.
export type ReponseFronde = {
  allumages: number[]
}

// La Lune reste à droite de la Terre, à un angle tiré entre -ECART et +ECART (en tours).
export const ECART_MAXIMAL_DE_LA_LUNE = 0.03

export const MINI_JEU_FRONDE: ParametresFronde = {
  titre: 'La fronde lunaire',
  consigne:
    "Orion tourne autour de la Terre. Allumez son moteur quand la capsule passe dans l'arc doré : " +
    "elle filera vers la Lune et reviendra seule. Trois allumages réussis, l'arc rétrécit à chaque fois.",
  explication:
    "Artemis II ne s'est ni posée ni mise en orbite autour de la Lune. Après quelques tours de la Terre, " +
    "un seul allumage bien placé a lancé Orion vers la Lune. La gravité lunaire l'a ensuite fait tourner " +
    'derrière la face cachée, comme une fronde, et l\'a renvoyée vers la Terre sans autre gros allumage. ' +
    "C'est la trajectoire de « retour libre », en forme de huit, celle qui avait ramené l'équipage " +
    "d'Apollo 13 en 1970.",
  libelleDuBouton: 'Allumer le moteur',
  essais: 6,
  reussitesNecessaires: 3,
  toursParSeconde: 0.3,
  largeurInitiale: 0.15,
  retrecissement: 0.7,
  messageReussi: 'Allumage parfait : Orion file vers la Lune, en fait le tour et revient.',
  messageTropTot: 'Trop tôt : Orion part de travers et manque la Lune.',
  messageTropTard: 'Trop tard : Orion passe loin de la Lune.',
}

// Écart entre la capsule et le centre de l'arc, de -0,5 à 0,5 tour. Négatif : trop tôt.
export function ecartSurLeTour(position: number, centre: number): number {
  let ecart = (position - centre) % 1
  if (ecart < -0.5) {
    ecart += 1
  }
  if (ecart >= 0.5) {
    ecart -= 1
  }
  return ecart
}

export function largeurDeLaFenetre(largeurInitiale: number, retrecissement: number, reussites: number): number {
  return largeurInitiale * retrecissement ** reussites
}

export function dansLaFenetre(position: number, centre: number, largeur: number): boolean {
  return Math.abs(ecartSurLeTour(position, centre)) <= largeur / 2
}
