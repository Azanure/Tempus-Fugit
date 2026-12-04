import type { TextesDuMiniJeu } from './types'

// Le clavier de la pensée : un clavier à balayage, comme ceux des personnes paralysées avant les implants.
// Les lignes s'allument tour à tour, puis les lettres de la ligne choisie ; un seul geste sélectionne.

export type Vitesse = 'lente' | 'moyenne' | 'rapide'

export type Selection = {
  ligne: number
  colonne: number
}

export type ParametresBalayage = TextesDuMiniJeu & {
  mots: string[]
  secondesParVitesse: Record<Vitesse, number>
  vitesseParDefaut: Vitesse
  // Après autant de passages sur une ligne sans sélection, on revient au choix des lignes.
  passagesAvantRetour: number
  secondesMaximum: number
}

export type DonneesBalayage = Omit<ParametresBalayage, keyof TextesDuMiniJeu | 'mots'> & {
  mot: string
  grille: string[][]
}

export type ReponseBalayage = {
  selections: Selection[]
}

export const EFFACER = '⌫'

// Les lettres les plus fréquentes en français sont en haut à gauche : le balayage les atteint plus vite.
export const GRILLE: string[][] = [
  ['E', 'A', 'I', 'S', 'N', 'R'],
  ['T', 'O', 'L', 'U', 'D', 'C'],
  ['M', 'P', 'G', 'B', 'V', 'H'],
  ['F', 'Q', 'Y', 'X', 'J', 'K'],
  [EFFACER, 'W', 'Z'],
]

export const NOMS_DES_VITESSES: Record<Vitesse, string> = {
  lente: 'Lente',
  moyenne: 'Moyenne',
  rapide: 'Rapide',
}

export const MINI_JEU_BALAYAGE: ParametresBalayage = {
  titre: 'Le clavier de la pensée',
  consigne:
    "Vous ne pouvez faire qu'un seul geste. Les lignes, puis les lettres, s'allument tour à tour : appuyez sur Espace " +
    'quand la bonne est allumée, pour écrire le mot demandé.',
  explication:
    "Avant les implants, une personne paralysée qui ne pouvait bouger qu'un sourcil écrivait ainsi, lettre après " +
    "lettre, quelques mots par minute. Les lettres les plus fréquentes en français, E, A, I, S, sont placées là où " +
    "le balayage passe d'abord. En 2023, en laboratoire, des implants décodaient déjà plus de 60 mots par minute. " +
    "En 2033, une IA transforme l'intention de parler en voix, presque sans délai, avec le timbre d'avant.",
  mots: ['BONJOUR', 'MERCI', 'SALUT', 'MAMAN', 'BRAVO'],
  secondesParVitesse: { lente: 1.2, moyenne: 0.85, rapide: 0.6 },
  vitesseParDefaut: 'moyenne',
  passagesAvantRetour: 2,
  secondesMaximum: 90,
}

export function caseDeLaGrille(grille: string[][], selection: Selection): string | undefined {
  return grille[selection.ligne]?.[selection.colonne]
}

export function ecrire(grille: string[][], selections: Selection[]): string {
  let texte = ''
  for (const selection of selections) {
    const lettre = caseDeLaGrille(grille, selection)
    if (lettre === EFFACER) {
      texte = texte.slice(0, -1)
    } else if (lettre) {
      texte += lettre
    }
  }
  return texte
}
