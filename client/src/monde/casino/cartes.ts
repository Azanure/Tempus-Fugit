import { type BufferGeometry, MeshStandardMaterial, PlaneGeometry } from 'three'
import { fusionner } from './outils'
import {
  COLONNES_DE_L_ATLAS,
  creerAtlasDesCartes,
  type FaceDeCarte,
  FACES_DES_CARTES,
  LIGNES_DE_L_ATLAS,
} from './textures'

export const LARGEUR_DE_CARTE = 0.1
export const LONGUEUR_DE_CARTE = 0.15

export const MATERIAU_DES_CARTES = new MeshStandardMaterial({
  map: creerAtlasDesCartes(),
  roughness: 0.55,
  alphaTest: 0.5,
})

function faceDeLAtlas(face: FaceDeCarte): PlaneGeometry {
  const index = FACES_DES_CARTES.indexOf(face)
  const colonne = index % COLONNES_DE_L_ATLAS
  const ligne = Math.floor(index / COLONNES_DE_L_ATLAS)

  const plan = new PlaneGeometry(LARGEUR_DE_CARTE, LONGUEUR_DE_CARTE)
  const uv = plan.attributes.uv
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(
      i,
      (colonne + uv.getX(i)) / COLONNES_DE_L_ATLAS,
      1 - (ligne + 1 - uv.getY(i)) / LIGNES_DE_L_ATLAS,
    )
  }
  return plan
}

// Une carte à plat, face visible vers le haut, dos vers le bas.
export function geometrieDeCarte(face: FaceDeCarte, dos: FaceDeCarte): BufferGeometry {
  return fusionner([
    { geometrie: faceDeLAtlas(face), position: [0, 0.0006, 0], rotation: [-Math.PI / 2, 0, 0] },
    { geometrie: faceDeLAtlas(dos), position: [0, -0.0006, 0], rotation: [Math.PI / 2, 0, 0] },
  ])
}

export type CartePosee = {
  x: number
  z: number
  angle: number
  face: FaceDeCarte
  dos: FaceDeCarte
  retournee?: boolean
  etage?: number
}

export function geometrieDesCartesPosees(cartes: CartePosee[], hauteur: number): BufferGeometry {
  return fusionner(
    cartes.map((carte) => ({
      geometrie: geometrieDeCarte(carte.face, carte.dos),
      position: [carte.x, hauteur + 0.0008 + (carte.etage ?? 0) * 0.0014, carte.z],
      rotation: [0, carte.angle, carte.retournee ? Math.PI : 0],
    })),
  )
}
