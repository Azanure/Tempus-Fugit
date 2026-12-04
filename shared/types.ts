export type FormeOeuvre =
  // Salle I · Le sursaut
  | 'capsuleLunaire'
  | 'laboratoire'
  | 'batterie'
  | 'moustique'
  | 'seringue'
  | 'tuteur'
  | 'beton'
  | 'organe'
  | 'captureCarbone'
  // Salle II · La bascule
  | 'fusion'
  | 'cachalot'
  | 'helice'
  | 'cerveau'
  | 'barrage'
  | 'meteo'
  | 'arbres'
  | 'dessalement'
  | 'traducteur'
  // Salle III · La montée
  | 'levitation'
  | 'corail'
  | 'mangrove'
  | 'quantique'
  | 'goutte'
  | 'graines'
  | 'mars'
  | 'globe'
  | 'satelliteSolaire'
  // Salle IV · Partir ou rester
  | 'maisonAmphibie'
  | 'traite'
  | 'cellule'
  | 'fusee'
  | 'exoplanete'
  | 'cite'
  | 'algues'
  | 'pacte'
  | 'archive'

export type DetailsOeuvre = {
  titre: string
  categorie: string
  resume: string
  histoire: string
  lieu?: string
}

export type Oeuvre = DetailsOeuvre & {
  id: string
  annee: number
  salle: string
  forme: FormeOeuvre
  voilee: boolean
}

export type OeuvreVue = {
  id: string
  annee: number
  salle: string
  forme: FormeOeuvre
  cachee: boolean
  details: DetailsOeuvre | null
  // Les coups de cœur du public, tous visiteurs confondus, et celui du visiteur.
  coeurs: number
  coeurDonne: boolean
}

export type Visiteur = {
  code: string
  billets: number
  oeuvresDevoilees: string[]
  // Les moments de l'histoire déjà vécus : l'accueil du gardien, les fins (voir shared/recit.ts).
  momentsDuRecit: string[]
  activitesReussies: string[]
  // Le nombre d'essais ratés à chaque mini-jeu, par œuvre.
  echecsAuxMiniJeux: Record<string, number>
  ameliorations: string[]
  // Les articles de style installés dans le musée (lumière, sol, décor...), achetés à la boutique.
  styleEquipe: string[]
  // Le Pupitre de l'Avenir : le visiteur est-il revenu en 2026, et quelles inventions a-t-il fait apparaître ?
  dansLePasse: boolean
  inventionsSurLaCarte: string[]
}

export type Pari = 'rouge' | 'noir' | number

export type ResultatTirage = {
  caseTiree: number
  gagne: boolean
  gain: number
  visiteur: Visiteur
}

export type ReponseDuGardien = {
  donne: boolean
  message: string
  visiteur: Visiteur
}
