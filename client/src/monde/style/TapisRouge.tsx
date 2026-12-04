import { useEffect, useMemo } from 'react'
import {
  BoxGeometry,
  type BufferGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  MeshStandardMaterial,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from 'three'
import type { Rectangle } from '../agencement'
import { fusionner, type Piece } from '../casino/outils'
import type { Obstacles } from '../collisions'
import { LAITON } from '../materiaux'
import { useObstacles, useOmbresAJour } from './outilsDuDecor'

// De la grande porte, le tapis remonte le hall puis tourne vers le casino.
const ALLEE: Rectangle = { x: [-1.1, 1.1], z: [11, 23.6] }
const VIRAGE: Rectangle = { x: [-1.1, 4.54], z: [11, 13.2] }

const EPAISSEUR = 0.014
const LARGEUR_DU_LISERE = 0.05

const POTEAUX_Z = [14, 17.5, 21]
const ECART_DES_POTEAUX = 1.5
const HAUTEUR_DES_POTEAUX = 0.95
const RAYON_DES_POTEAUX = 0.13

const VELOURS = new MeshStandardMaterial({ color: '#7d1820', roughness: 0.92 })
const CORDON = new MeshStandardMaterial({ color: '#8f1d26', roughness: 0.6 })

function boiteAuSol(zone: Rectangle, hauteur: number, retrait = 0): Piece {
  const largeur = zone.x[1] - zone.x[0] - retrait * 2
  const profondeur = zone.z[1] - zone.z[0] - retrait * 2
  return {
    geometrie: new BoxGeometry(largeur, hauteur, profondeur),
    position: [(zone.x[0] + zone.x[1]) / 2, hauteur / 2, (zone.z[0] + zone.z[1]) / 2],
  }
}

function geometrieDuTapis(): BufferGeometry {
  return fusionner([boiteAuSol(ALLEE, EPAISSEUR, LARGEUR_DU_LISERE), boiteAuSol(VIRAGE, EPAISSEUR, LARGEUR_DU_LISERE)])
}

function geometrieDuLisere(): BufferGeometry {
  return fusionner([boiteAuSol(ALLEE, EPAISSEUR - 0.002), boiteAuSol(VIRAGE, EPAISSEUR - 0.002)])
}

function positionsDesPoteaux(): [number, number][] {
  return POTEAUX_Z.flatMap((z) => [
    [-ECART_DES_POTEAUX, z] as [number, number],
    [ECART_DES_POTEAUX, z] as [number, number],
  ])
}

function geometrieDesPoteaux(): BufferGeometry {
  const pieces: Piece[] = positionsDesPoteaux().flatMap(([x, z]) => [
    { geometrie: new CylinderGeometry(RAYON_DES_POTEAUX, RAYON_DES_POTEAUX + 0.02, 0.04, 24), position: [x, 0.02, z] },
    {
      geometrie: new CylinderGeometry(0.025, 0.03, HAUTEUR_DES_POTEAUX, 12),
      position: [x, HAUTEUR_DES_POTEAUX / 2, z],
    },
    { geometrie: new SphereGeometry(0.05, 16, 12), position: [x, HAUTEUR_DES_POTEAUX + 0.03, z] },
  ])
  return fusionner(pieces)
}

// Un cordon de velours qui pend un peu entre deux poteaux.
function cordon(x: number, deZ: number, aZ: number): BufferGeometry {
  const haut = HAUTEUR_DES_POTEAUX - 0.06
  const courbe = new CatmullRomCurve3([
    new Vector3(x, haut, deZ),
    new Vector3(x, haut - 0.16, (deZ + aZ) / 2),
    new Vector3(x, haut, aZ),
  ])
  return new TubeGeometry(courbe, 20, 0.022, 8, false)
}

function geometrieDesCordons(): BufferGeometry {
  const pieces: Piece[] = []
  for (const x of [-ECART_DES_POTEAUX, ECART_DES_POTEAUX]) {
    for (let i = 0; i < POTEAUX_Z.length - 1; i++) {
      pieces.push({ geometrie: cordon(x, POTEAUX_Z[i], POTEAUX_Z[i + 1]) })
    }
  }
  return fusionner(pieces)
}

function obstaclesDesCordons(): Obstacles {
  const premier = POTEAUX_Z[0]
  const dernier = POTEAUX_Z[POTEAUX_Z.length - 1]
  return {
    cercles: [],
    rectangles: [-ECART_DES_POTEAUX, ECART_DES_POTEAUX].map((x) => ({
      x: [x - 0.05, x + 0.05],
      z: [premier - RAYON_DES_POTEAUX, dernier + RAYON_DES_POTEAUX],
    })),
  }
}

export function TapisRouge() {
  const formes = useMemo(
    () => ({
      tapis: geometrieDuTapis(),
      lisere: geometrieDuLisere(),
      poteaux: geometrieDesPoteaux(),
      cordons: geometrieDesCordons(),
    }),
    [],
  )
  const obstacles = useMemo(obstaclesDesCordons, [])

  useObstacles(obstacles)
  useOmbresAJour()

  useEffect(() => {
    return () => Object.values(formes).forEach((forme) => forme.dispose())
  }, [formes])

  return (
    <group>
      <mesh geometry={formes.lisere} material={LAITON} receiveShadow />
      <mesh geometry={formes.tapis} material={VELOURS} receiveShadow />
      <mesh geometry={formes.poteaux} material={LAITON} castShadow />
      <mesh geometry={formes.cordons} material={CORDON} castShadow />
    </group>
  )
}
