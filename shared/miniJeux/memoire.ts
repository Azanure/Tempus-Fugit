import type { TextesDuMiniJeu } from './types'

// La mémoire d'ARCHIVE : une vitrine s'affiche quelques secondes, puis ARCHIVE la recompose de
// mémoire. Un objet a disparu, est apparu, a été remplacé, ou la date de son cartel a changé :
// il faut le désigner. Les vitrines recomposées et les changements restent au serveur
// jusqu'au moment de les montrer.

export type Forme =
  | 'amphore'
  | 'globe'
  | 'livre'
  | 'sablier'
  | 'cle'
  | 'fiole'
  | 'medaille'
  | 'boussole'
  | 'plume'
  | 'coquillage'

export type ObjetDeVitrine = {
  forme: Forme
  annee: number
}

// Une case par emplacement de la vitrine, « null » quand elle est vide.
export type Vitrine = (ObjetDeVitrine | null)[]

export type Manche = {
  vitrine: Vitrine
  secondes: number
  changements: number
}

export type SorteDeChangement = 'disparu' | 'ajoute' | 'remplace' | 'date'

export type ReglageDeManche = {
  objets: number
  secondes: number
  changements: number
  sortes: SorteDeChangement[]
}

export type ParametresMemoire = TextesDuMiniJeu & {
  emplacements: number
  manches: ReglageDeManche[]
  erreursPermises: number
}

export type DonneesMemoire = {
  emplacements: number
  manches: Manche[]
  erreursPermises: number
}

export type CoupMemoire =
  | { type: 'recomposer'; manche: number }
  | { type: 'designer'; manche: number; emplacement: number }

export type ReponseRecomposer = {
  vitrine: Vitrine
}

export type Changement = {
  emplacement: number
  texte: string
}

export type ReponseDesigner = {
  juste: boolean
  // Une fois tous les essais de la manche joués : ce qui avait changé.
  changements: Changement[] | null
}

export const PREMIERE_ANNEE = 2026
export const DERNIERE_ANNEE = 2046

export const NOMS_DES_FORMES: Record<Forme, string> = {
  amphore: 'une amphore',
  globe: 'un globe',
  livre: 'un livre',
  sablier: 'un sablier',
  cle: 'une clé',
  fiole: 'une fiole',
  medaille: 'une médaille',
  boussole: 'une boussole',
  plume: 'une plume',
  coquillage: 'un coquillage',
}

export const MINI_JEU_MEMOIRE: ParametresMemoire = {
  titre: "La mémoire d'ARCHIVE",
  consigne:
    'ARCHIVE vous montre une vitrine quelques secondes, puis la recompose de mémoire. Un objet manque, ' +
    "s'ajoute ou n'est plus le même, ou un cartel a changé de date : désignez-le. Quatre vitrines, une seule erreur permise.",
  explication:
    "ARCHIVE garde tout : les noms, les voix, les plans, et aussi les erreurs. On lui a confié la mémoire de " +
    "l'Humanité pour qu'elle ne se perde pas. Mais une mémoire se relit et se vérifie. Comme elle le dit " +
    'elle-même : regardez bien les dates, ce sont les seules choses que vous pourrez emporter.',
  emplacements: 8,
  erreursPermises: 1,
  manches: [
    { objets: 5, secondes: 6, changements: 1, sortes: ['disparu', 'remplace'] },
    { objets: 6, secondes: 6, changements: 1, sortes: ['disparu', 'ajoute', 'remplace'] },
    { objets: 6, secondes: 5, changements: 1, sortes: ['date'] },
    { objets: 7, secondes: 6, changements: 2, sortes: ['disparu', 'ajoute', 'remplace', 'date'] },
  ],
}
