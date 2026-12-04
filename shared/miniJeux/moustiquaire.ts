import type { TextesDuMiniJeu } from './types'

// La moustiquaire (fin du paludisme) : des insectes se montrent un instant dans le village.
// On attrape les moustiques anophèles, on épargne les abeilles et les coccinelles.
// Le serveur tire les apparitions et recompte les prises (rang et instant de chacune).

export type Bestiole = 'anophele' | 'abeille' | 'coccinelle'

export type Apparition = {
  cachette: number
  bestiole: Bestiole
  // En secondes depuis le début de la nuit.
  debut: number
  duree: number
}

export type ParametresMoustiquaire = TextesDuMiniJeu & {
  secondes: number
  cachettes: number
  objectif: number
  // Points perdus pour une abeille ou une coccinelle attrapée.
  penalite: number
}

export type DonneesMoustiquaire = Omit<ParametresMoustiquaire, keyof TextesDuMiniJeu> & {
  apparitions: Apparition[]
}

export type Prise = {
  rang: number
  instant: number
}

export type ReponseMoustiquaire = {
  prises: Prise[]
}

// Un clic arrivé juste après la disparition compte encore (le temps que l'image s'affiche).
export const TOLERANCE_APRES_LA_DISPARITION = 0.15

export const MINI_JEU_MOUSTIQUAIRE: ParametresMoustiquaire = {
  titre: 'La moustiquaire',
  consigne:
    'La nuit, des moustiques anophèles sortent dans le village. Attrapez-en 14 avant le lever du jour. ' +
    'Épargnez les abeilles et les coccinelles : chacune attrapée coûte deux points.',
  explication:
    "Le paludisme est transmis par la piqûre d'un moustique, l'anophèle, qui pique surtout la nuit : " +
    "d'où les moustiquaires. Au début des années 2020, il tuait encore plus d'un demi-million de " +
    'personnes par an, surtout des enfants. Les vaccins RTS,S puis R21, de nouveaux traitements et des ' +
    "cartes des épidémies calculées par IA l'ont fait reculer pays après pays. En 2028, on ne parle plus " +
    "de lutte, mais d'élimination : la première grande maladie vaincue depuis la variole.",
  secondes: 30,
  cachettes: 9,
  objectif: 14,
  penalite: 2,
}

export function estVisible(apparition: Apparition, instant: number): boolean {
  return instant >= apparition.debut && instant < apparition.debut + apparition.duree
}

export function compterLesPoints(apparitions: Apparition[], prises: Prise[], penalite: number): number {
  let points = 0
  for (const prise of prises) {
    points += apparitions[prise.rang].bestiole === 'anophele' ? 1 : -penalite
  }
  return Math.max(points, 0)
}
