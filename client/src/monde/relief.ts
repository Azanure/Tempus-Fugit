import { ANNEE_DU_RETOUR, INVENTIONS_DANS_L_ORDRE } from '../../../shared/avenir'
import { NIVEAU_DE_L_EAU, type Position, type Rectangle } from './agencement'
import { CONSTRUCTIONS } from './constructions'

// Les niveaux de la mer quand le visiteur rembobine le temps.
// Entre les deux, la plaine se noie un peu plus à chaque invention achetée.
export const NIVEAU_EN_2026 = -42
export const NIVEAU_AVANT_LE_DEPART = -17

const PLATEAU_DU_MUSEE = -4
const PIED_DE_LA_COLLINE_DU_MUSEE = -22
const BAS_DE_LA_PLAINE = -44
const FIN_DE_LA_PLAINE = 250
const FOND_DE_LA_MER = -58

// Le socle du musée, sa terrasse et ses marches : le terrain s'arrête tout autour.
const EMPRISE_DU_MUSEE: Rectangle = { x: [-31, 17], z: [-53, 26] }

type Colline = {
  x: number
  z: number
  rayon: number
  sommet: number
}

// Des collines au sommet plat, assez hautes pour rester au sec jusqu'au grand départ.
// Celles de l'est se voient depuis les baies du hall.
export const COLLINES: Colline[] = [
  { x: 80, z: -50, rayon: 42, sommet: -9 },
  { x: 85, z: 58, rayon: 42, sommet: -8 },
  { x: 160, z: -90, rayon: 46, sommet: -7 },
  { x: 170, z: 70, rayon: 46, sommet: -10 },
  { x: 215, z: -8, rayon: 42, sommet: -6 },
  { x: 25, z: 125, rayon: 44, sommet: -10 },
  { x: -105, z: 55, rayon: 46, sommet: -8 },
  { x: -95, z: -120, rayon: 46, sommet: -9 },
]

// Une baie profonde à l'est, où flottent les constructions de la mer.
export const BAIE = { x: 140, z: 0, rayon: 40 }

function hasard(i: number, j: number): number {
  const x = Math.sin(i * 127.1 + j * 311.7) * 43758.5453
  return x - Math.floor(x)
}

function lisser(t: number): number {
  return t * t * (3 - 2 * t)
}

// Bruit doux entre -1 et 1.
export function bruit(x: number, z: number): number {
  const i = Math.floor(x)
  const j = Math.floor(z)
  const fx = lisser(x - i)
  const fz = lisser(z - j)

  const a = hasard(i, j)
  const b = hasard(i + 1, j)
  const c = hasard(i, j + 1)
  const d = hasard(i + 1, j + 1)

  const valeur = a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz
  return valeur * 2 - 1
}

export function transition(debut: number, fin: number, valeur: number): number {
  const t = Math.min(Math.max((valeur - debut) / (fin - debut), 0), 1)
  return lisser(t)
}

function distanceAuMusee(x: number, z: number): number {
  const ecartX = Math.max(EMPRISE_DU_MUSEE.x[0] - x, 0, x - EMPRISE_DU_MUSEE.x[1])
  const ecartZ = Math.max(EMPRISE_DU_MUSEE.z[0] - z, 0, z - EMPRISE_DU_MUSEE.z[1])
  return Math.hypot(ecartX, ecartZ)
}

export function hauteurDuTerrain(x: number, z: number): number {
  const distance = distanceAuMusee(x, z)

  // La colline du musée, puis une longue plaine en pente régulière vers la mer :
  // à chaque invention, le rivage avance d'à peu près la même distance.
  let hauteur = PLATEAU_DU_MUSEE + (PIED_DE_LA_COLLINE_DU_MUSEE - PLATEAU_DU_MUSEE) * transition(4, 34, distance)
  const pente = Math.min(Math.max((distance - 34) / (FIN_DE_LA_PLAINE - 34), 0), 1)
  hauteur += (BAS_DE_LA_PLAINE - PIED_DE_LA_COLLINE_DU_MUSEE) * pente

  const relief = bruit(x / 70, z / 70) * 2.5 + bruit(x / 23, z / 23) * 1
  hauteur += relief * transition(10, 50, distance)

  for (const colline of COLLINES) {
    const ecart = Math.hypot(x - colline.x, z - colline.z)
    const montee = transition(colline.rayon, colline.rayon * 0.6, ecart)
    hauteur += (colline.sommet + bruit(x / 9, z / 9) * 0.3 - hauteur) * montee
  }

  const ecartALaBaie = Math.hypot(x - BAIE.x, z - BAIE.z)
  hauteur += (FOND_DE_LA_MER - hauteur) * transition(BAIE.rayon, BAIE.rayon * 0.4, ecartALaBaie)

  const versLaMer = transition(260, 360, distance)
  return hauteur + (FOND_DE_LA_MER - hauteur) * versLaMer
}

export type ConstructionSurLaCarte = {
  id: string
  position: Position
  rotation: number
  // Le centre de la colline ou de la baie : la caméra filme depuis l'extérieur, vers lui.
  centre: [number, number]
}

// Quatre emplacements sur chaque sommet, tournés vers le musée.
const EMPLACEMENTS_SUR_LES_COLLINES = COLLINES.flatMap((colline) => {
  const versLeMusee = Math.atan2(-colline.x, -colline.z)
  return [0, 1, 2, 3].map((rang) => {
    const angle = versLeMusee + Math.PI / 4 + (rang * Math.PI) / 2
    const x = colline.x + Math.sin(angle) * colline.rayon * 0.32
    const z = colline.z + Math.cos(angle) * colline.rayon * 0.32
    return {
      position: [x, hauteurDuTerrain(x, z), z] as Position,
      rotation: versLeMusee,
      centre: [colline.x, colline.z] as [number, number],
    }
  })
})

const EMPLACEMENTS_DANS_LA_BAIE = [0, 1, 2, 3, 4, 5].map((rang) => {
  const angle = rang * ((Math.PI * 2) / 5)
  const rayon = rang === 0 ? 0 : BAIE.rayon * 0.45
  const x = BAIE.x + Math.sin(angle) * rayon
  const z = BAIE.z + Math.cos(angle) * rayon
  return { position: [x, 0, z] as Position, rotation: angle, centre: [BAIE.x, BAIE.z] as [number, number] }
})

// La Lune, à l'est, au-dessus de l'horizon : les constructions du ciel tournent autour.
export const POSITION_DE_LA_LUNE: Position = [950, 260, -200]
export const RAYON_DE_LA_LUNE = 46
export const RAYON_DE_L_ORBITE = 110

const EMPLACEMENTS_DANS_LE_CIEL = [0, 1, 2].map((rang) => {
  const angle = -0.6 + rang * 1.2
  const x = POSITION_DE_LA_LUNE[0] - 70
  const y = POSITION_DE_LA_LUNE[1] + Math.cos(angle) * RAYON_DE_L_ORBITE
  const z = POSITION_DE_LA_LUNE[2] + Math.sin(angle) * RAYON_DE_L_ORBITE
  return {
    position: [x, y, z] as Position,
    rotation: angle,
    centre: [POSITION_DE_LA_LUNE[0], POSITION_DE_LA_LUNE[2]] as [number, number],
  }
})

// La fusée du grand départ se dresse au milieu de la colline qui fait face aux baies du hall.
const COLLINE_DU_GRAND_DEPART = COLLINES[4]
const EMPLACEMENT_DU_GRAND_DEPART = {
  position: [
    COLLINE_DU_GRAND_DEPART.x,
    hauteurDuTerrain(COLLINE_DU_GRAND_DEPART.x, COLLINE_DU_GRAND_DEPART.z),
    COLLINE_DU_GRAND_DEPART.z,
  ] as Position,
  rotation: 0,
  centre: [COLLINE_DU_GRAND_DEPART.x, COLLINE_DU_GRAND_DEPART.z] as [number, number],
}

const EMPLACEMENTS = {
  colline: EMPLACEMENTS_SUR_LES_COLLINES,
  mer: EMPLACEMENTS_DANS_LA_BAIE,
  ciel: EMPLACEMENTS_DANS_LE_CIEL,
}

// Les inventions prennent les emplacements de leur lieu dans l'ordre chronologique :
// les plus anciennes sur les collines les plus proches.
const prochainEmplacement = { colline: 0, mer: 0, ciel: 0 }

export const CONSTRUCTIONS_SUR_LA_CARTE: ConstructionSurLaCarte[] = INVENTIONS_DANS_L_ORDRE.flatMap((invention) => {
  const construction = CONSTRUCTIONS[invention.id]
  if (!construction) {
    return []
  }

  if (invention.id === 'grand-depart') {
    return [{ id: invention.id, ...EMPLACEMENT_DU_GRAND_DEPART }]
  }

  const emplacement = EMPLACEMENTS[construction.lieu][prochainEmplacement[construction.lieu]]
  prochainEmplacement[construction.lieu]++
  if (!emplacement) {
    return []
  }

  return [{ id: invention.id, ...emplacement }]
})

export function niveauDeLaMer(dansLePasse: boolean, nombreDInventions: number): number {
  if (!dansLePasse) {
    return NIVEAU_DE_L_EAU
  }
  const total = INVENTIONS_DANS_L_ORDRE.length
  const avancee = Math.min(nombreDInventions, total - 1) / (total - 1)
  return NIVEAU_EN_2026 + (NIVEAU_AVANT_LE_DEPART - NIVEAU_EN_2026) * avancee
}

// Le niveau de la mer à la fin d'une année, quand toutes les inventions de cette année sont apparues.
// En 2046, après le grand départ, la mer a tout englouti : c'est le présent du musée.
export function niveauDeLaMerEn(annee: number): number {
  if (annee >= ANNEE_DU_RETOUR) {
    return NIVEAU_DE_L_EAU
  }
  const apparues = INVENTIONS_DANS_L_ORDRE.filter((invention) => invention.annee <= annee).length
  return niveauDeLaMer(true, apparues)
}
