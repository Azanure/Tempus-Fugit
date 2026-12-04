import {
  BANC,
  BORD_DES_MARCHES,
  BUREAU_D_ACCUEIL,
  EMPLACEMENTS_DES_OEUVRES,
  MURS,
  POSITION_DU_GARDIEN,
  POSITIONS_DES_JEUX,
  type Rectangle,
  RAYON_DES_TABLES_RONDES,
  TAILLE_DE_LA_TABLE_DE_DES,
  TAILLE_DU_BANC,
  TAILLE_DU_BUREAU,
  TAILLE_DU_PUPITRE,
} from './agencement'
import { decouperMur, rectangleAuSol, rectangleAutourDe } from './construction'
import { COTE_DU_PIEDESTAL } from './Oeuvre'

const RAYON_DU_VISITEUR = 0.35
const HAUTEUR_FRANCHISSABLE = 1.8

export type Cercle = {
  x: number
  z: number
  rayon: number
}

export type Obstacles = {
  rectangles: Rectangle[]
  cercles: Cercle[]
}

function rectanglesDesMurs(): Rectangle[] {
  return MURS.flatMap(decouperMur)
    .filter((boite) => boite.centre[1] - boite.taille[1] / 2 < HAUTEUR_FRANCHISSABLE)
    .map(rectangleAuSol)
}

// Le décor acheté à la boutique ajoute ses obstacles ici quand il apparaît, et les retire quand il disparaît.
export const obstaclesDuDecor: Obstacles = { rectangles: [], cercles: [] }

export function creerObstacles(): Obstacles {
  const [largeurDuBureau, , profondeurDuBureau] = TAILLE_DU_BUREAU
  const [largeurDuBanc, , profondeurDuBanc] = TAILLE_DU_BANC
  const [largeurDesDes, , profondeurDesDes] = TAILLE_DE_LA_TABLE_DE_DES

  const rectangles: Rectangle[] = [
    ...rectanglesDesMurs(),
    rectangleAutourDe(BUREAU_D_ACCUEIL, largeurDuBureau + 0.06, profondeurDuBureau + 0.14),
    rectangleAutourDe(BANC, largeurDuBanc, profondeurDuBanc),
    rectangleAutourDe(POSITIONS_DES_JEUX.archive, largeurDesDes, profondeurDesDes),
    rectangleAutourDe(POSITIONS_DES_JEUX.avenir, TAILLE_DU_PUPITRE[0], TAILLE_DU_PUPITRE[2]),
    BORD_DES_MARCHES,
    ...EMPLACEMENTS_DES_OEUVRES.map((emplacement) =>
      rectangleAutourDe(emplacement.position, COTE_DU_PIEDESTAL, COTE_DU_PIEDESTAL),
    ),
  ]

  const cercles: Cercle[] = [
    { x: POSITION_DU_GARDIEN[0], z: POSITION_DU_GARDIEN[2], rayon: 0.35 },
    { x: POSITIONS_DES_JEUX.roulette[0], z: POSITIONS_DES_JEUX.roulette[2], rayon: RAYON_DES_TABLES_RONDES },
    { x: POSITIONS_DES_JEUX.vingtAns[0], z: POSITIONS_DES_JEUX.vingtAns[2], rayon: RAYON_DES_TABLES_RONDES },
  ]

  return { rectangles, cercles }
}

type PointAuSol = { x: number; z: number }

function sortirDuRectangle(point: PointAuSol, zone: Rectangle) {
  const gauche = zone.x[0] - RAYON_DU_VISITEUR
  const droite = zone.x[1] + RAYON_DU_VISITEUR
  const avant = zone.z[0] - RAYON_DU_VISITEUR
  const arriere = zone.z[1] + RAYON_DU_VISITEUR

  const dedans = point.x > gauche && point.x < droite && point.z > avant && point.z < arriere
  if (!dedans) {
    return
  }

  const versLaGauche = point.x - gauche
  const versLaDroite = droite - point.x
  const versLAvant = point.z - avant
  const versLArriere = arriere - point.z
  const plusCourt = Math.min(versLaGauche, versLaDroite, versLAvant, versLArriere)

  if (plusCourt === versLaGauche) {
    point.x = gauche
  } else if (plusCourt === versLaDroite) {
    point.x = droite
  } else if (plusCourt === versLAvant) {
    point.z = avant
  } else {
    point.z = arriere
  }
}

function sortirDuCercle(point: PointAuSol, cercle: Cercle) {
  const rayon = cercle.rayon + RAYON_DU_VISITEUR
  const dx = point.x - cercle.x
  const dz = point.z - cercle.z
  const distance = Math.hypot(dx, dz)

  if (distance < rayon && distance > 0) {
    point.x = cercle.x + (dx / distance) * rayon
    point.z = cercle.z + (dz / distance) * rayon
  }
}

function eloignerDe(point: PointAuSol, obstacles: Obstacles) {
  for (const zone of obstacles.rectangles) {
    sortirDuRectangle(point, zone)
  }
  for (const cercle of obstacles.cercles) {
    sortirDuCercle(point, cercle)
  }
}

export function eloignerDesObstacles(point: PointAuSol, obstacles: Obstacles) {
  eloignerDe(point, obstacles)
  eloignerDe(point, obstaclesDuDecor)
}
