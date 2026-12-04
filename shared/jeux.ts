export type IdentifiantDeJeu = 'roulette' | 'vingtAns' | 'archive' | 'avenir'

export type Jeu = {
  id: IdentifiantDeJeu
  nom: string
  description: string
  disponible: boolean
}

export const JEUX: Jeu[] = [
  {
    id: 'roulette',
    nom: 'La Roue des Marées',
    description: 'Misez sur une couleur ou sur une ville.',
    disponible: true,
  },
  {
    id: 'vingtAns',
    nom: 'Vingt ans',
    description: 'Partez de 2026 et approchez-vous de 2046 sans jamais le dépasser.',
    disponible: true,
  },
  {
    id: 'archive',
    nom: "La table d'ARCHIVE",
    description: 'ARCHIVE affirme, vous misez : vérité ou bluff ?',
    disponible: true,
  },
  {
    id: 'avenir',
    nom: "Le Pupitre de l'Avenir",
    description: "Jouez avec l'avenir : faites apparaître les inventions, et regardez ce qu'elles coûtent.",
    disponible: true,
  },
]

export function trouverJeu(id: string): Jeu | undefined {
  return JEUX.find((jeu) => jeu.id === id)
}
