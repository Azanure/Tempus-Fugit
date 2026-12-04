import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import {
  AdditiveBlending,
  type BufferGeometry,
  type ColorRepresentation,
  DoubleSide,
  Euler,
  Matrix4,
  MeshBasicMaterial,
  Quaternion,
  type Texture,
  Vector3,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { IdentifiantDeJeu } from '../../../../shared/jeux'
import { useEtat } from '../../etat'
import type { Position } from '../agencement'

export type Piece = {
  geometrie: BufferGeometry
  position?: Position
  rotation?: Position
  echelle?: Position
}

// Une seule géométrie pour plusieurs pièces du même matériau : un seul appel de dessin.
export function fusionner(pieces: Piece[]): BufferGeometry {
  const matrice = new Matrix4()

  const geometries = pieces.map(({ geometrie, position = [0, 0, 0], rotation = [0, 0, 0], echelle = [1, 1, 1] }) => {
    matrice.compose(
      new Vector3(...position),
      new Quaternion().setFromEuler(new Euler(...rotation)),
      new Vector3(...echelle),
    )
    return geometrie.applyMatrix4(matrice)
  })

  const fusion = mergeGeometries(geometries)
  for (const geometrie of geometries) {
    geometrie.dispose()
  }
  return fusion
}

// Monte vers 1 quand le visiteur vise ce poste de jeu, redescend doucement sinon.
export function useApproche(id: IdentifiantDeJeu) {
  const approche = useRef(0)

  useFrame((_, delta) => {
    const cible = useEtat.getState().cible
    const vise = cible?.type === 'jeu' && cible.id === id ? 1 : 0
    approche.current += (vise - approche.current) * Math.min(1, delta * 4)
  })

  return approche
}

export function materiauDeLueur(texture: Texture, couleur: ColorRepresentation, opacite: number) {
  return new MeshBasicMaterial({
    map: texture,
    color: couleur,
    transparent: true,
    opacity: opacite,
    blending: AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    side: DoubleSide,
    forceSinglePass: true,
  })
}

export function melanger(de: number, a: number, part: number) {
  return de + (a - de) * part
}

export function hasard(graine: number) {
  const x = Math.sin(graine * 127.1) * 43758.5453
  return x - Math.floor(x)
}
