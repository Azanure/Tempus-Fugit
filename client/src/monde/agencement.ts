import { Vector3 } from 'three'
import type { IdentifiantDeJeu } from '../../../shared/jeux'
import { OEUVRES_DANS_L_ORDRE } from '../../../shared/progression'

export type Position = [number, number, number]
export type Intervalle = [number, number]

export type Rectangle = {
  x: Intervalle
  z: Intervalle
}

export type Ouverture = {
  centre: number
  largeur: number
  bas?: number
  haut: number
}

export type Mur = {
  de: [number, number]
  a: [number, number]
  hauteur: number
  ouvertures?: Ouverture[]
  ligneDeCrue?: boolean
}

export const HAUTEUR_DES_YEUX = 1.65
// On entre à quelques pas de l'accueil, face au gardien.
export const POSITION_DE_DEPART: Position = [-4.5, HAUTEUR_DES_YEUX, 15]
export const POINT_REGARDE_AU_DEPART: Position = [-7, HAUTEUR_DES_YEUX, 10]

export const DIRECTION_DU_SOLEIL = new Vector3(0.4, 0.8, 0.45).normalize()
export const NIVEAU_DE_L_EAU = -1.1

export const EPAISSEUR_DES_MURS = 0.6
export const EPAISSEUR_DES_PLAFONDS = 1
export const HAUTEUR_DU_HALL = 12
export const HAUTEUR_DES_SALLES = 7
export const HAUTEUR_DE_LA_LIGNE_DE_CRUE = 0.55

export const HALL: Rectangle = { x: [-15, 15], z: [-24, 24] }
export const PUITS_DE_LUMIERE_DU_HALL: Rectangle = { x: [-2.5, 2.5], z: [-19, 19] }

export const SOCLE_DU_BATIMENT: Rectangle = { x: [-31, 17], z: [-38, 26] }
export const TERRASSE: Rectangle = { x: [-8, 8], z: [-46, -36] }
export const PASSAGE: Rectangle = { x: [-3, 3], z: [-36, -24] }

const PORTE_DE_SALLE = { largeur: 3.2, haut: 4.6 }
const GRANDE_OUVERTURE = { largeur: 6, haut: 9 }

function porte(centre: number): Ouverture {
  return { centre, ...PORTE_DE_SALLE }
}

// Les baies du hall donnent sur la campagne, à l'est.
function baie(centre: number): Ouverture {
  return { centre, largeur: 3.8, bas: 0.9, haut: 9 }
}

const MURS_DU_HALL: Mur[] = [
  { de: [-15, 24], a: [15, 24], hauteur: HAUTEUR_DU_HALL, ligneDeCrue: true },
  {
    de: [-15, -24],
    a: [15, -24],
    hauteur: HAUTEUR_DU_HALL,
    ligneDeCrue: true,
    ouvertures: [porte(-9), { centre: 0, ...GRANDE_OUVERTURE }, porte(9)],
  },
  {
    de: [-15, -24],
    a: [-15, 24],
    hauteur: HAUTEUR_DU_HALL,
    ligneDeCrue: true,
    ouvertures: [porte(-13), porte(1)],
  },
  {
    de: [15, -24],
    a: [15, 24],
    hauteur: HAUTEUR_DU_HALL,
    ligneDeCrue: true,
    ouvertures: [baie(-14), baie(-9), baie(-4), baie(1), baie(6), baie(11), baie(16)],
  },
]

const MURS_DES_SALLES: Mur[] = [
  { de: [-29, -20], a: [-29, 8], hauteur: HAUTEUR_DES_SALLES },
  { de: [-29, -20], a: [-15, -20], hauteur: HAUTEUR_DES_SALLES },
  { de: [-29, -6], a: [-15, -6], hauteur: HAUTEUR_DES_SALLES, ouvertures: [porte(-22)] },
  { de: [-29, 8], a: [-15, 8], hauteur: HAUTEUR_DES_SALLES },

  { de: [-15, -36], a: [-15, -24], hauteur: HAUTEUR_DES_SALLES },
  { de: [-15, -36], a: [-3, -36], hauteur: HAUTEUR_DES_SALLES },
  { de: [-3, -36], a: [-3, -24], hauteur: HAUTEUR_DES_SALLES },
  { de: [3, -36], a: [3, -24], hauteur: HAUTEUR_DES_SALLES },
  { de: [3, -36], a: [15, -36], hauteur: HAUTEUR_DES_SALLES },
  { de: [15, -36], a: [15, -24], hauteur: HAUTEUR_DES_SALLES },
]

const PARAPETS_DE_LA_TERRASSE: Mur[] = [
  { de: [-8, -46], a: [-8, -36], hauteur: 1.05 },
  { de: [8, -46], a: [8, -36], hauteur: 1.05 },
]

export const MURS: Mur[] = [...MURS_DU_HALL, ...MURS_DES_SALLES, ...PARAPETS_DE_LA_TERRASSE]

export const BORD_DES_MARCHES: Rectangle = { x: [-8, 8], z: [-48, -46.2] }

export type PlanDeSalle = {
  id: string
  zone: Rectangle
  // Milieu du mur par lequel on entre depuis le hall.
  entree: [number, number]
  // Mur de côté percé d'une porte en son milieu, vu depuis l'entrée.
  porteSurLeCote?: 'gauche' | 'droite'
  enseigne: { position: Position; rotation: number }
  murDuFond: { position: Position; rotation: number }
}

const FACE_EST = Math.PI / 2
const FACE_SUD = 0
const DECALAGE_DU_MUR = EPAISSEUR_DES_MURS / 2 + 0.01

export const PLANS_DES_SALLES: PlanDeSalle[] = [
  {
    id: 'sursaut',
    zone: { x: [-29, -15], z: [-20, -6] },
    entree: [-15, -13],
    porteSurLeCote: 'gauche',
    enseigne: { position: [-15 + DECALAGE_DU_MUR, 5.6, -13], rotation: FACE_EST },
    murDuFond: { position: [-29 + DECALAGE_DU_MUR, 4.4, -13], rotation: FACE_EST },
  },
  {
    id: 'bascule',
    zone: { x: [-29, -15], z: [-6, 8] },
    entree: [-15, 1],
    porteSurLeCote: 'droite',
    enseigne: { position: [-15 + DECALAGE_DU_MUR, 5.6, 1], rotation: FACE_EST },
    murDuFond: { position: [-29 + DECALAGE_DU_MUR, 4.4, 1], rotation: FACE_EST },
  },
  {
    id: 'montee',
    zone: { x: [-15, -3], z: [-36, -24] },
    entree: [-9, -24],
    enseigne: { position: [-9, 5.6, -24 + DECALAGE_DU_MUR], rotation: FACE_SUD },
    murDuFond: { position: [-9, 4.4, -36 + DECALAGE_DU_MUR], rotation: FACE_SUD },
  },
  {
    id: 'depart',
    zone: { x: [3, 15], z: [-36, -24] },
    entree: [9, -24],
    enseigne: { position: [9, 5.6, -24 + DECALAGE_DU_MUR], rotation: FACE_SUD },
    murDuFond: { position: [9, 4.4, -36 + DECALAGE_DU_MUR], rotation: FACE_SUD },
  },
]

export function centreDe(zone: Rectangle): [number, number] {
  return [(zone.x[0] + zone.x[1]) / 2, (zone.z[0] + zone.z[1]) / 2]
}

export type Emplacement = {
  id: string
  position: Position
  rotation: number
}

const DISTANCE_AU_MUR = 1.7

// Place dans une salle, en mètres depuis son centre :
// « cote » vers la droite quand on entre, « profondeur » vers le fond.
type PlaceDansLaSalle = {
  cote: number
  profondeur: number
  regard: 'droite' | 'gauche' | 'entree'
}

// Profondeurs le long d'un mur de côté, de l'entrée vers le fond, en part du demi-côté de la salle.
const LE_LONG_D_UN_MUR = [-0.5, 0, 0.45]
const DERRIERE_LA_PORTE = [0.3, 0.62]
const EN_FACE_DE_LA_PORTE = [-0.6, -0.2, 0.2, 0.6]

function profondeursLeLongDuMur(plan: PlanDeSalle, cote: 'gauche' | 'droite'): number[] {
  if (!plan.porteSurLeCote) {
    return LE_LONG_D_UN_MUR
  }
  return plan.porteSurLeCote === cote ? DERRIERE_LA_PORTE : EN_FACE_DE_LA_PORTE
}

// Les œuvres font le tour de la salle dans l'ordre des années, en suivant le mur de droite :
// le mur de droite vers le fond, le mur du fond, puis le mur de gauche en revenant.
// La salle I finit devant la porte de la salle II, et la salle II commence juste derrière.
function placesDansLaSalle(plan: PlanDeSalle): PlaceDansLaSalle[] {
  const demiCote = (plan.zone.x[1] - plan.zone.x[0]) / 2
  const contreLeMur = demiCote - DISTANCE_AU_MUR

  const droite = profondeursLeLongDuMur(plan, 'droite')
  const fond = [0.45, 0, -0.45]
  const gauche = [...profondeursLeLongDuMur(plan, 'gauche')].reverse()

  return [
    ...droite.map((part) => ({ cote: contreLeMur, profondeur: part * demiCote, regard: 'gauche' as const })),
    ...fond.map((part) => ({ cote: part * demiCote, profondeur: contreLeMur, regard: 'entree' as const })),
    ...gauche.map((part) => ({ cote: -contreLeMur, profondeur: part * demiCote, regard: 'droite' as const })),
  ]
}

function emplacementsDeLaSalle(plan: PlanDeSalle, ids: string[]): Emplacement[] {
  const [centreX, centreZ] = centreDe(plan.zone)
  const versLeFondX = Math.sign(centreX - plan.entree[0])
  const versLeFondZ = Math.sign(centreZ - plan.entree[1])
  const versLaDroiteX = -versLeFondZ
  const versLaDroiteZ = versLeFondX

  const places = placesDansLaSalle(plan)

  return ids.slice(0, places.length).map((id, index) => {
    const place = places[index]
    const x = centreX + versLaDroiteX * place.cote + versLeFondX * place.profondeur
    const z = centreZ + versLaDroiteZ * place.cote + versLeFondZ * place.profondeur

    let regardX = -versLeFondX
    let regardZ = -versLeFondZ
    if (place.regard === 'droite') {
      regardX = versLaDroiteX
      regardZ = versLaDroiteZ
    } else if (place.regard === 'gauche') {
      regardX = -versLaDroiteX
      regardZ = -versLaDroiteZ
    }

    return { id, position: [x, 0, z], rotation: Math.atan2(regardX, regardZ) }
  })
}

export const EMPLACEMENTS_DES_OEUVRES: Emplacement[] = PLANS_DES_SALLES.flatMap((plan) => {
  const oeuvres = OEUVRES_DANS_L_ORDRE.filter((oeuvre) => oeuvre.salle === plan.id)
  return emplacementsDeLaSalle(
    plan,
    oeuvres.map((oeuvre) => oeuvre.id),
  )
})

export const TITRE_DU_HALL: Position = [0, 10.5, -24 + DECALAGE_DU_MUR]
export const GRANDE_PORTE: Position = [0, 0, 24 - DECALAGE_DU_MUR]

export const BUREAU_D_ACCUEIL: Position = [-7, 0, 11]
export const TAILLE_DU_BUREAU: Position = [3.6, 1.05, 0.9]
export const POSITION_DU_GARDIEN: Position = [-7, 0, 9.95]

export const BANC: Position = [0, 0, 1]
export const TAILLE_DU_BANC: Position = [3.6, 0.45, 0.8]

export const POSITIONS_DES_JEUX: Record<IdentifiantDeJeu, Position> = {
  roulette: [8.5, 0, 9],
  vingtAns: [8.5, 0, -1],
  archive: [8.5, 0, -11],
  avenir: [12.4, 0, -14],
}

export const TAPIS_DU_CASINO: Rectangle = { x: [4.6, 13.4], z: [-21, 13.4] }

export const HAUTEUR_DE_LA_ROUE = 1.05
export const RAYON_DES_TABLES_RONDES = 1.5
export const TAILLE_DE_LA_TABLE_DE_DES: Position = [3.2, 0.9, 1.6]
export const TAILLE_DU_PUPITRE: Position = [0.9, 1.15, 1.7]

export const DISTANCE_D_INTERACTION = 3

export const HAUTEUR_DE_LA_TABLE_DE_VINGT_ANS = 0.92
export const ENSEIGNE_DU_CASINO: Position = [5.2, 4.4, -1]
