import type { TextesDuMiniJeu } from './types'

// La lettre fautive (guérir en une injection) : on compare l'ADN du patient à une référence saine,
// on corrige la ou les lettres fautives avant la fin du temps. La correction se fait au serveur.

export type Base = 'A' | 'C' | 'G' | 'T'

export const BASES: Base[] = ['A', 'C', 'G', 'T']

export type MancheADN = {
  titre: string
  // Le brin sain, ou son brin complémentaire si « complementaire » est vrai.
  reference: string
  patient: string
  complementaire: boolean
  nombreDeFautes: number
  secondes: number
  explication: string
}

export type ParametresLettreFautive = TextesDuMiniJeu & {
  manchesNecessaires: number
}

export type DonneesLettreFautive = {
  manches: MancheADN[]
  manchesNecessaires: number
}

// Le brin corrigé par le joueur pour la manche demandée.
export type CoupLettreFautive = {
  manche: number
  brin: string
}

export type ReponseAuCoupLettreFautive = {
  juste: boolean
  sain: string
}

export const MINI_JEU_LETTRE_FAUTIVE: ParametresLettreFautive = {
  titre: 'La lettre fautive',
  consigne:
    "Comparez l'ADN du patient à la référence saine, trouvez la lettre fautive et corrigez-la avant la fin du temps. " +
    'Trois patients ; il faut en guérir deux.',
  explication:
    "L'ADN s'écrit avec quatre lettres, A, C, G et T, et une seule lettre fausse peut suffire à rendre malade : " +
    "dans la drépanocytose, un A devenu T change l'hémoglobine. Les deux brins de l'ADN se répondent, A face à T " +
    "et C face à G. Les outils de correction s'en servent pour trouver l'endroit exact. En 2025, un bébé américain " +
    'avait reçu une correction conçue pour lui seul ; en 2032, une injection suffit.',
  manchesNecessaires: 2,
}

export const PAIRES: Record<Base, Base> = { A: 'T', T: 'A', C: 'G', G: 'C' }

export function complementaire(brin: string): string {
  return [...brin].map((lettre) => PAIRES[lettre as Base]).join('')
}

export function estUnBrin(texte: unknown, longueur: number): texte is string {
  return typeof texte === 'string' && texte.length === longueur && /^[ACGT]*$/.test(texte)
}
