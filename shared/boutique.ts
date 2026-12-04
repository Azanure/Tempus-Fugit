import { INDICES, type Indice } from './indices'

export type TypeDArticle = 'definitif' | 'consommable' | 'cosmetique'

export type Article = {
  id: string
  nom: string
  description: string
  prix: number
  type: TypeDArticle
}

export type ArticleEnVitrine = Article & {
  possede: boolean
  epuise: boolean
  porte: boolean
}

export const BOUSSOLE = 'boussole'
export const PORTES_DU_TEMPS = 'portes-du-temps'
export const INDICE = 'indice'
export const MOTIF_MAREE = 'motif-maree'
export const MOTIF_OR = 'motif-or'
export const MOTIF_ARCHIVE = 'motif-archive'

export const PREFIXE_DES_INDICES = 'indice:'

export const PROMESSE_DU_MUSEE =
  "Taille du texte, contraste, clavier, mouvements réduits et lecture ne s'achètent pas : ils restent gratuits, dans les réglages."

export const ARTICLES: Article[] = [
  {
    id: BOUSSOLE,
    nom: "La boussole d'ARCHIVE",
    description: 'Un repère lumineux flotte au-dessus des œuvres qui ont encore quelque chose à te donner.',
    prix: 4,
    type: 'definitif',
  },
  {
    id: PORTES_DU_TEMPS,
    nom: 'Les portes du temps',
    description: "Passe d'une salle à l'autre sans traverser le hall.",
    prix: 6,
    type: 'definitif',
  },
  {
    id: INDICE,
    nom: 'Un indice du gardien',
    description: "Il te dit où regarder. Il en sait plus qu'il ne l'avoue.",
    prix: 2,
    type: 'consommable',
  },
  {
    id: MOTIF_MAREE,
    nom: 'Billet « Marée »',
    description: "Un billet couleur d'eau profonde.",
    prix: 2,
    type: 'cosmetique',
  },
  {
    id: MOTIF_OR,
    nom: 'Billet « Or »',
    description: "Un billet doré, comme ceux d'avant.",
    prix: 3,
    type: 'cosmetique',
  },
  {
    id: MOTIF_ARCHIVE,
    nom: 'Billet « Archive »',
    description: 'Un billet sombre, imprimé par ARCHIVE.',
    prix: 3,
    type: 'cosmetique',
  },
]

export function trouverArticle(id: string): Article | undefined {
  return ARTICLES.find((article) => article.id === id)
}

export function indicesAchetes(ameliorations: string[]): Indice[] {
  return INDICES.filter((indice) => ameliorations.includes(PREFIXE_DES_INDICES + indice.id))
}

export function prochainIndice(ameliorations: string[]): Indice | undefined {
  return INDICES.find((indice) => !ameliorations.includes(PREFIXE_DES_INDICES + indice.id))
}

export function motifPorte(ameliorations: string[]): string | null {
  const motifs = ameliorations.filter((id) => trouverArticle(id)?.type === 'cosmetique')
  return motifs.length > 0 ? motifs[motifs.length - 1] : null
}

export function vitrine(ameliorations: string[]): ArticleEnVitrine[] {
  const motif = motifPorte(ameliorations)

  return ARTICLES.map((article) => ({
    ...article,
    possede: ameliorations.includes(article.id),
    epuise: article.type === 'consommable' && prochainIndice(ameliorations) === undefined,
    porte: article.id === motif,
  }))
}
