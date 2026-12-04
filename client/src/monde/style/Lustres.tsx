import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import {
  type BufferGeometry,
  CylinderGeometry,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OctahedronGeometry,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  TorusGeometry,
  AdditiveBlending,
} from 'three'
import { HAUTEUR_DU_HALL, type Position } from '../agencement'
import { fusionner, type Piece } from '../casino/outils'
import { creerTextureDeHalo } from '../casino/textures'
import { LAITON } from '../materiaux'
import { heureActuelle } from './heures'

const POSITIONS_DES_LUSTRES: Position[] = [
  [-8.5, 7.4, 13],
  [-8.5, 7.4, 0],
  [-8.5, 7.4, -13],
]

const BRAS = 8
const RAYON_DU_GRAND_ANNEAU = 0.95
const RAYON_DU_PETIT_ANNEAU = 0.55
const HAUTEUR_DU_PETIT_ANNEAU = 0.55
const PENDELOQUES_PAR_ANNEAU = 28

const CRISTAL = new MeshStandardMaterial({
  color: '#ffffff',
  roughness: 0.05,
  metalness: 0.2,
  transparent: true,
  opacity: 0.75,
  envMapIntensity: 2.5,
})

function autourDuCentre(nombre: number, rayon: number, y: number, creer: (angle: number) => Piece): Piece[] {
  return Array.from({ length: nombre }, (_, i) => {
    const angle = (i / nombre) * Math.PI * 2
    const piece = creer(angle)
    piece.position = [Math.cos(angle) * rayon, y, Math.sin(angle) * rayon]
    return piece
  })
}

function geometrieDuLaiton(hauteurDuPlafond: number): BufferGeometry {
  const hautDuLustre = 0.9
  const longueurDeLaChaine = hauteurDuPlafond - hautDuLustre

  return fusionner([
    {
      geometrie: new CylinderGeometry(0.012, 0.012, longueurDeLaChaine, 6),
      position: [0, hautDuLustre + longueurDeLaChaine / 2, 0],
    },
    { geometrie: new CylinderGeometry(0.05, 0.035, 1.3, 16), position: [0, 0.25, 0] },
    { geometrie: new SphereGeometry(0.09, 16, 12), position: [0, -0.42, 0] },
    { geometrie: new TorusGeometry(RAYON_DU_GRAND_ANNEAU, 0.022, 8, 64), rotation: [Math.PI / 2, 0, 0] },
    {
      geometrie: new TorusGeometry(RAYON_DU_PETIT_ANNEAU, 0.018, 8, 48),
      position: [0, HAUTEUR_DU_PETIT_ANNEAU, 0],
      rotation: [Math.PI / 2, 0, 0],
    },
    ...autourDuCentre(BRAS, RAYON_DU_GRAND_ANNEAU / 2, -0.06, (angle) => ({
      geometrie: new CylinderGeometry(0.012, 0.012, RAYON_DU_GRAND_ANNEAU, 6),
      rotation: [0, -angle, Math.PI / 2 - 0.12],
    })),
    ...autourDuCentre(BRAS, RAYON_DU_GRAND_ANNEAU, 0.05, () => ({
      geometrie: new CylinderGeometry(0.03, 0.022, 0.1, 12),
    })),
    ...autourDuCentre(BRAS / 2, RAYON_DU_PETIT_ANNEAU, HAUTEUR_DU_PETIT_ANNEAU + 0.05, () => ({
      geometrie: new CylinderGeometry(0.026, 0.02, 0.09, 12),
    })),
  ])
}

function geometrieDesAmpoules(): BufferGeometry {
  return fusionner([
    ...autourDuCentre(BRAS, RAYON_DU_GRAND_ANNEAU, 0.16, () => ({ geometrie: new SphereGeometry(0.04, 12, 8) })),
    ...autourDuCentre(BRAS / 2, RAYON_DU_PETIT_ANNEAU, HAUTEUR_DU_PETIT_ANNEAU + 0.15, () => ({
      geometrie: new SphereGeometry(0.035, 12, 8),
    })),
  ])
}

function geometrieDesPendeloques(): BufferGeometry {
  const pendeloque = (angle: number, rayon: number, y: number, taille: number): Piece => ({
    geometrie: new OctahedronGeometry(taille, 0),
    position: [Math.cos(angle) * rayon, y, Math.sin(angle) * rayon],
    echelle: [0.7, 1.6, 0.7],
  })

  const pieces: Piece[] = []
  for (let i = 0; i < PENDELOQUES_PAR_ANNEAU; i++) {
    const angle = ((i + 0.5) / PENDELOQUES_PAR_ANNEAU) * Math.PI * 2
    pieces.push(pendeloque(angle, RAYON_DU_GRAND_ANNEAU, -0.09 - (i % 2) * 0.06, 0.035))
    if (i % 2 === 0) {
      pieces.push(pendeloque(angle, RAYON_DU_PETIT_ANNEAU, HAUTEUR_DU_PETIT_ANNEAU - 0.08, 0.03))
    }
  }
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2
    pieces.push(pendeloque(angle, 0.16, -0.55 - (i % 3) * 0.05, 0.03))
  }
  return fusionner(pieces)
}

export function Lustres() {
  const formes = useMemo(
    () => ({
      laiton: geometrieDuLaiton(HAUTEUR_DU_HALL - POSITIONS_DES_LUSTRES[0][1]),
      ampoules: geometrieDesAmpoules(),
      pendeloques: geometrieDesPendeloques(),
    }),
    [],
  )

  const lueur = useMemo(() => new MeshBasicMaterial({ color: '#fff0d0', toneMapped: false }), [])
  const halo = useMemo(
    () =>
      new SpriteMaterial({
        map: creerTextureDeHalo(),
        color: '#ffd9a0',
        blending: AdditiveBlending,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        opacity: 0.2,
      }),
    [],
  )
  const halos = useMemo(
    () =>
      POSITIONS_DES_LUSTRES.map((position) => {
        const sprite = new Sprite(halo)
        sprite.position.set(position[0], position[1] + 0.2, position[2])
        sprite.scale.setScalar(3.4)
        return sprite
      }),
    [halo],
  )

  useFrame(() => {
    halo.opacity = 0.12 + heureActuelle.lampes * 0.45
  })

  useEffect(() => {
    return () => {
      Object.values(formes).forEach((forme) => forme.dispose())
      halo.map?.dispose()
      halo.dispose()
      lueur.dispose()
    }
  }, [formes, halo, lueur])

  return (
    <group>
      {POSITIONS_DES_LUSTRES.map((position, index) => (
        <group key={index} position={position}>
          <mesh geometry={formes.laiton} material={LAITON} />
          <mesh geometry={formes.ampoules} material={lueur} />
          <mesh geometry={formes.pendeloques} material={CRISTAL} />
        </group>
      ))}
      {halos.map((sprite, index) => (
        <primitive key={index} object={sprite} />
      ))}
    </group>
  )
}
