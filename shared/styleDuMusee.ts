export type CategorieDeStyle = 'lumiere' | 'sol' | 'accent' | 'decor' | 'ambiance' | 'interface'

export type Categorie = {
  id: CategorieDeStyle
  nom: string
  // Plusieurs articles d'une catégorie cumulable peuvent être installés en même temps.
  cumulable: boolean
}

export type ArticleDeStyle = {
  id: string
  nom: string
  description: string
  prix: number
  categorie: CategorieDeStyle
}

export type StyleDuMusee = {
  lumiere: string
  sol: string
  accent: string
  interface: string
  decor: string[]
  ambiance: string[]
}

export const CATEGORIES_DE_STYLE: Categorie[] = [
  { id: 'lumiere', nom: 'Lumière', cumulable: false },
  { id: 'sol', nom: 'Sols', cumulable: false },
  { id: 'accent', nom: 'Accents', cumulable: false },
  { id: 'decor', nom: 'Décor', cumulable: true },
  { id: 'ambiance', nom: 'Ambiance', cumulable: true },
  { id: 'interface', nom: 'Interface', cumulable: false },
]

export const STYLE_PAR_DEFAUT: StyleDuMusee = {
  lumiere: 'midi',
  sol: 'marbre-blanc',
  accent: 'or',
  interface: 'papier',
  decor: [],
  ambiance: [],
}

export const ARTICLES_DE_STYLE: ArticleDeStyle[] = [
  {
    id: 'midi',
    nom: 'Midi',
    description: 'Le soleil au plus haut, la lumière blanche des musées.',
    prix: 0,
    categorie: 'lumiere',
  },
  {
    id: 'aube',
    nom: 'Aube dorée',
    description: "Le soleil se lève sur la mer et entre par les baies de l'est.",
    prix: 8,
    categorie: 'lumiere',
  },
  {
    id: 'crepuscule',
    nom: 'Crépuscule',
    description: "Le ciel rosit, les lampes du musée s'allument une à une.",
    prix: 10,
    categorie: 'lumiere',
  },
  {
    id: 'nuit',
    nom: 'Nuit étoilée',
    description: "La Lune, les étoiles, et le musée éclairé de l'intérieur.",
    prix: 12,
    categorie: 'lumiere',
  },

  {
    id: 'marbre-blanc',
    nom: 'Marbre blanc',
    description: 'Les grandes dalles claires du musée.',
    prix: 0,
    categorie: 'sol',
  },
  {
    id: 'terrazzo',
    nom: 'Terrazzo',
    description: 'Des éclats de pierre colorés pris dans le ciment poli.',
    prix: 6,
    categorie: 'sol',
  },
  {
    id: 'chevrons',
    nom: 'Parquet en chevrons',
    description: 'Du chêne posé en pointes, comme dans les vieux palais.',
    prix: 8,
    categorie: 'sol',
  },
  {
    id: 'marbre-noir',
    nom: 'Marbre noir',
    description: 'Un sol sombre et veiné où la lumière se reflète.',
    prix: 10,
    categorie: 'sol',
  },

  {
    id: 'or',
    nom: 'Laiton doré',
    description: 'Le métal chaud des rampes, des cadres et des tables.',
    prix: 0,
    categorie: 'accent',
  },
  {
    id: 'cuivre',
    nom: 'Cuivre',
    description: 'Un métal rose et chaud, poli comme un sou neuf.',
    prix: 4,
    categorie: 'accent',
  },
  {
    id: 'vert-de-gris',
    nom: 'Vert-de-gris',
    description: 'Le bronze que la mer a patiné pendant vingt ans.',
    prix: 5,
    categorie: 'accent',
  },
  {
    id: 'argent',
    nom: 'Argent',
    description: 'Un métal froid et clair, très 2046.',
    prix: 5,
    categorie: 'accent',
  },

  {
    id: 'jardin',
    nom: "Jardin d'hiver",
    description: 'Des palmiers et des buis en pots dans le hall.',
    prix: 10,
    categorie: 'decor',
  },
  {
    id: 'tapis-rouge',
    nom: 'Tapis rouge',
    description: "De la grande porte jusqu'au casino, entre deux cordons.",
    prix: 6,
    categorie: 'decor',
  },
  {
    id: 'lustres',
    nom: 'Lustres de cristal',
    description: 'Trois lustres suspendus au-dessus du hall.',
    prix: 12,
    categorie: 'decor',
  },

  {
    id: 'poussiere',
    nom: 'Poussière de lumière',
    description: "De l'or qui flotte dans les rayons du jour. La nuit, des lucioles.",
    prix: 5,
    categorie: 'ambiance',
  },
  {
    id: 'souffle',
    nom: 'Le souffle du hall',
    description: 'Le murmure de la grande salle et la mer au loin. Le volume se règle dans les réglages.',
    prix: 4,
    categorie: 'ambiance',
  },

  {
    id: 'papier',
    nom: 'Papier',
    description: "Le blanc cassé et l'encre du musée.",
    prix: 0,
    categorie: 'interface',
  },
  {
    id: 'tapis-vert',
    nom: 'Tapis vert',
    description: 'Les panneaux prennent la couleur du feutre du casino.',
    prix: 5,
    categorie: 'interface',
  },
  {
    id: 'ambre',
    nom: "Ambre d'ARCHIVE",
    description: "L'écran sombre et les lettres ambrées d'ARCHIVE.",
    prix: 5,
    categorie: 'interface',
  },
  {
    id: 'maree',
    nom: 'Marée',
    description: 'Le bleu de la mer qui monte, sur du papier clair.',
    prix: 4,
    categorie: 'interface',
  },
]

export function trouverArticleDeStyle(id: string): ArticleDeStyle | undefined {
  return ARTICLES_DE_STYLE.find((article) => article.id === id)
}

export function articlesDeLaCategorie(categorie: CategorieDeStyle): ArticleDeStyle[] {
  return ARTICLES_DE_STYLE.filter((article) => article.categorie === categorie)
}

export function trouverCategorie(id: CategorieDeStyle): Categorie {
  return CATEGORIES_DE_STYLE.find((categorie) => categorie.id === id)!
}

export function estGratuit(article: ArticleDeStyle): boolean {
  return article.prix === 0
}

export function possedeLeStyle(ameliorations: string[], article: ArticleDeStyle): boolean {
  return estGratuit(article) || ameliorations.includes(article.id)
}

// Ce qui est installé, catégorie par catégorie, à partir de la liste des articles choisis.
export function styleInstalle(styleEquipe: string[]): StyleDuMusee {
  const style: StyleDuMusee = { ...STYLE_PAR_DEFAUT, decor: [], ambiance: [] }

  for (const id of styleEquipe) {
    const article = trouverArticleDeStyle(id)
    if (!article) {
      continue
    }
    if (article.categorie === 'decor' || article.categorie === 'ambiance') {
      style[article.categorie].push(article.id)
    } else {
      style[article.categorie] = article.id
    }
  }

  return style
}

export function estInstalle(style: StyleDuMusee, article: ArticleDeStyle): boolean {
  const choix = style[article.categorie]
  return Array.isArray(choix) ? choix.includes(article.id) : choix === article.id
}
