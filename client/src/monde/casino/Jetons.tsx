import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import {
  Color,
  CylinderGeometry,
  Euler,
  type InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from 'three'
import type { IdentifiantDeJeu } from '../../../../shared/jeux'
import { mouvementsReduits } from '../../reglages'
import {
  HAUTEUR_DE_LA_TABLE_DE_VINGT_ANS,
  POSITIONS_DES_JEUX,
  TAILLE_DE_LA_TABLE_DE_DES,
} from '../agencement'
import { hasard } from './outils'
import { creerMasqueDesJetons } from './textures'

const RAYON_DU_JETON = 0.034
const EPAISSEUR_DU_JETON = 0.011

const COULEURS = {
  ivoire: '#e9e0cc',
  bordeaux: '#7d2f2a',
  vert: '#2f5b4c',
  noir: '#1f1e1d',
  nuit: '#27344a',
}
type CouleurDeJeton = keyof typeof COULEURS

type Pile = {
  jeu: IdentifiantDeJeu
  x: number
  z: number
  couleurs: CouleurDeJeton[]
}

const HAUTEUR_DES_TABLES: Partial<Record<IdentifiantDeJeu, number>> = {
  vingtAns: HAUTEUR_DE_LA_TABLE_DE_VINGT_ANS,
  archive: TAILLE_DE_LA_TABLE_DE_DES[1],
}

const PILES: Pile[] = [
  { jeu: 'vingtAns', x: -0.97, z: -0.7, couleurs: ['ivoire', 'bordeaux', 'bordeaux', 'bordeaux'] },
  { jeu: 'vingtAns', x: -1.2, z: 0, couleurs: ['ivoire', 'ivoire', 'vert', 'vert', 'vert', 'vert', 'vert'] },
  { jeu: 'vingtAns', x: -1.26, z: 0.08, couleurs: ['noir', 'noir', 'noir'] },
  { jeu: 'vingtAns', x: -0.97, z: 0.7, couleurs: ['ivoire', 'ivoire', 'nuit', 'nuit', 'nuit'] },

  { jeu: 'archive', x: -1.22, z: 0, couleurs: ['ivoire', 'ivoire', 'ivoire', 'ivoire', 'bordeaux', 'bordeaux'] },
  { jeu: 'archive', x: -0.35, z: 0.5, couleurs: ['vert', 'vert', 'vert', 'vert'] },
  { jeu: 'archive', x: -0.27, z: 0.53, couleurs: ['bordeaux', 'bordeaux'] },
  { jeu: 'archive', x: 0.55, z: -0.5, couleurs: ['nuit', 'nuit', 'nuit', 'nuit', 'nuit', 'nuit', 'nuit'] },
  { jeu: 'archive', x: 0.64, z: -0.47, couleurs: ['noir', 'noir', 'noir', 'noir', 'noir'] },
  { jeu: 'archive', x: 1.22, z: 0, couleurs: ['nuit', 'nuit', 'nuit'] },
]

// Le présentoir de la banque, le long du bord droit de Vingt ans : des jetons couchés dans des rainures.
const PRESENTOIR = {
  x: -0.17,
  z: 0.62,
  rainures: ['ivoire', 'ivoire', 'vert', 'bordeaux', 'noir', 'nuit'] as CouleurDeJeton[],
  jetonsParRainure: 8,
  ecart: 0.074,
}

// ARCHIVE fait tourner un jeton sur la tranche, comme une pièce.
const JETON_QUI_TOURNE = { x: 0.95, z: -0.32 }

type Jeton = { matrice: Matrix4; couleur: Color }

function matrice(position: Vector3, rotation: Euler) {
  return new Matrix4().compose(position, new Quaternion().setFromEuler(rotation), new Vector3(1, 1, 1))
}

function creerLesJetons(): Jeton[] {
  const jetons: Jeton[] = []

  PILES.forEach((pile, indexDePile) => {
    const [x, , z] = POSITIONS_DES_JEUX[pile.jeu]
    const hauteur = HAUTEUR_DES_TABLES[pile.jeu] ?? 0

    pile.couleurs.forEach((couleur, etage) => {
      const graine = indexDePile * 17 + etage
      const position = new Vector3(
        x + pile.x + (hasard(graine) - 0.5) * 0.004,
        hauteur + EPAISSEUR_DU_JETON * (etage + 0.5) + 0.001,
        z + pile.z + (hasard(graine + 0.5) - 0.5) * 0.004,
      )
      jetons.push({
        matrice: matrice(position, new Euler(0, hasard(graine + 0.9) * Math.PI, 0)),
        couleur: new Color(COULEURS[couleur]),
      })
    })
  })

  const [x, , z] = POSITIONS_DES_JEUX.vingtAns
  PRESENTOIR.rainures.forEach((couleur, rainure) => {
    for (let i = 0; i < PRESENTOIR.jetonsParRainure; i++) {
      const position = new Vector3(
        x + PRESENTOIR.x - 0.04 + i * EPAISSEUR_DU_JETON,
        HAUTEUR_DE_LA_TABLE_DE_VINGT_ANS + 0.012 + RAYON_DU_JETON,
        z + PRESENTOIR.z + (rainure - (PRESENTOIR.rainures.length - 1) / 2) * PRESENTOIR.ecart,
      )
      jetons.push({
        matrice: matrice(position, new Euler(0, 0, Math.PI / 2)),
        couleur: new Color(COULEURS[couleur]),
      })
    }
  })

  return jetons
}

function creerLaGeometrie() {
  const geometrie = new CylinderGeometry(RAYON_DU_JETON, RAYON_DU_JETON, EPAISSEUR_DU_JETON, 28)
  const uv = geometrie.attributes.uv
  const normale = geometrie.attributes.normal

  for (let i = 0; i < uv.count; i++) {
    const surLaTranche = Math.abs(normale.getY(i)) < 0.5
    uv.setX(i, surLaTranche ? uv.getX(i) * 0.5 : 0.5 + uv.getX(i) * 0.5)
  }
  return geometrie
}

export function Jetons() {
  const maillage = useRef<InstancedMesh>(null)
  const jetons = useMemo(creerLesJetons, [])
  const geometrie = useMemo(creerLaGeometrie, [])
  const materiau = useMemo(
    () =>
      new MeshStandardMaterial({
        roughness: 0.42,
        emissive: '#efe6d4',
        emissiveIntensity: 0.4,
        emissiveMap: creerMasqueDesJetons(),
      }),
    [],
  )

  const indexQuiTourne = jetons.length
  const nombre = jetons.length + 1

  useLayoutEffect(() => {
    const instances = maillage.current
    if (!instances) {
      return
    }
    jetons.forEach((jeton, index) => {
      instances.setMatrixAt(index, jeton.matrice)
      instances.setColorAt(index, jeton.couleur)
    })
    instances.setColorAt(indexQuiTourne, new Color(COULEURS.bordeaux))
    placerLeJetonQuiTourne(instances, indexQuiTourne, 0)
    instances.computeBoundingSphere()
  }, [jetons, indexQuiTourne])

  useFrame(({ clock }) => {
    if (!maillage.current || mouvementsReduits()) {
      return
    }
    placerLeJetonQuiTourne(maillage.current, indexQuiTourne, clock.getElapsedTime())
  })

  return <instancedMesh ref={maillage} args={[geometrie, materiau, nombre]} receiveShadow />
}

const positionDuJetonQuiTourne = new Vector3()
const rotationDuJetonQuiTourne = new Euler(0, 0, 0, 'YXZ')
const matriceDuJetonQuiTourne = new Matrix4()
const echelleUnite = new Vector3(1, 1, 1)
const orientationDuJetonQuiTourne = new Quaternion()

function placerLeJetonQuiTourne(instances: InstancedMesh, index: number, temps: number) {
  const [x, , z] = POSITIONS_DES_JEUX.archive
  const inclinaison = 0.08 * Math.sin(temps * 1.3)

  positionDuJetonQuiTourne.set(
    x + JETON_QUI_TOURNE.x,
    TAILLE_DE_LA_TABLE_DE_DES[1] + RAYON_DU_JETON * Math.cos(inclinaison) + 0.002,
    z + JETON_QUI_TOURNE.z,
  )
  rotationDuJetonQuiTourne.set(Math.PI / 2 + inclinaison, temps * 5, 0)

  orientationDuJetonQuiTourne.setFromEuler(rotationDuJetonQuiTourne)
  matriceDuJetonQuiTourne.compose(positionDuJetonQuiTourne, orientationDuJetonQuiTourne, echelleUnite)
  instances.setMatrixAt(index, matriceDuJetonQuiTourne)
  instances.instanceMatrix.needsUpdate = true
}
