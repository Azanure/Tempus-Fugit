export type Indice = {
  id: string
  nom: string
  ou: string
  description: string
}

export const INDICES: Indice[] = [
  {
    id: 'escalier',
    nom: "L'escalier",
    ou: 'Au bout de la terrasse',
    description: "Les marches ne s'arrêtent pas au niveau de l'eau : elles continuent de descendre.",
  },
  {
    id: 'laisse-de-mer',
    nom: 'La ligne sur les murs',
    ou: 'Murs du hall principal, à hauteur de genou',
    description:
      "Une fine ligne grise court sur tous les murs, à la même hauteur : la trace d'une ancienne crue.",
  },
  {
    id: 'gardien-niveau',
    nom: 'Le niveau monte',
    ou: 'Dialogue du gardien : « Où sommes-nous ? » puis « Le reste ? »',
    description: "Le gardien parle du niveau qui monte, comme d'une évidence.",
  },
  {
    id: 'gardien-annee',
    nom: "L'année incertaine",
    ou: 'Dialogue du gardien : « En quelle année sommes-nous ? »',
    description:
      "Il hésite sur l'année, dit qu'il ne « descend » plus, puis nie l'avoir dit et parle des marches.",
  },
  {
    id: 'fusion-trop-tard',
    nom: 'Trop tard',
    ou: 'Salle II, la fusion (2031)',
    description: 'La fiche dit que la fusion est arrivée « peut-être un peu trop tard ».',
  },
  {
    id: 'ici-meme',
    nom: 'Ici même',
    ou: 'Salle IV, œuvre voilée : les Cités Flottantes (2044)',
    description: 'Le lieu indiqué est « ici même », avec les coordonnées du Vieux-Port de Marseille.',
  },
  {
    id: 'roue-des-marees',
    nom: 'Les villes de la roue',
    ou: 'Hall principal, sur la Roue des Marées',
    description: 'Toutes les cases portent des noms de villes côtières. La case zéro : « Niveau zéro ».',
  },
  {
    id: 'altitude',
    nom: "L'altitude",
    ou: 'Version terminal (curl), en haut de chaque écran',
    description: "L'en-tête affiche « Altitude : 0 m », et parfois « Altitude : -14 m ».",
  },
]
