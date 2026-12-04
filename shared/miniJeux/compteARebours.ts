import type { TextesDuMiniJeu } from './types'

// Le compte à rebours (le grand départ) : chaque contrôle de la procédure demande une flèche,
// à donner avant la fin de son créneau. Les créneaux raccourcissent jusqu'au départ.

export type Fleche = 'haut' | 'bas' | 'gauche' | 'droite'

export type Controle = {
  libelle: string
  fleche: Fleche
  secondes: number
}

export type ParametresCompteARebours = TextesDuMiniJeu & {
  controles: string[]
  erreursPermises: number
  secondesAuDebut: number
  secondesALaFin: number
  messageJuste: string
  messageErreur: string
  messageTempsEcoule: string
}

export type DonneesCompteARebours = {
  controles: Controle[]
  erreursPermises: number
  messageJuste: string
  messageErreur: string
  messageTempsEcoule: string
}

// Pour chaque contrôle : la flèche donnée (null si le créneau est passé) et le délai en millisecondes.
export type ReponseAuControle = {
  fleche: Fleche | null
  delai: number
}

export type ReponseCompteARebours = {
  reponses: ReponseAuControle[]
}

export const FLECHES: Fleche[] = ['gauche', 'haut', 'bas', 'droite']

export const MINI_JEU_COMPTE_A_REBOURS: ParametresCompteARebours = {
  titre: 'Le compte à rebours',
  consigne:
    'Le convoi est prêt au départ. Validez chaque contrôle de la procédure avec la flèche indiquée, ' +
    'avant la fin de son créneau. Deux écarts sont tolérés.',
  explication:
    'Conformément au Plan de transfert, les premiers convois quittent l\'orbite terrestre en 2042. ' +
    'Chaque passager est sélectionné, préparé et accompagné. La traversée vers Nova dure dix-neuf ans ' +
    "environ et se déroule en sommeil prolongé, dans des conditions de sécurité optimales. " +
    "Une nouvelle page s'ouvre pour l'Humanité. Tout s'est passé comme prévu.",
  controles: [
    'Carburant',
    'Passagers en sommeil',
    'Trajectoire vers Nova',
    'Boucliers thermiques',
    'Communications',
    'Écoutilles',
    'Propulsion',
    'Feu vert du Plan de transfert',
  ],
  erreursPermises: 2,
  secondesAuDebut: 2.4,
  secondesALaFin: 1.3,
  messageJuste: 'vert.',
  messageErreur: 'écart mineur, la procédure se poursuit.',
  messageTempsEcoule: 'contrôle reporté, la procédure se poursuit.',
}
