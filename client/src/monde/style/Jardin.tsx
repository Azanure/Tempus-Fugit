import { useEffect, useMemo, useRef } from 'react'
import {
  BoxGeometry,
  type BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  CylinderGeometry,
  DoubleSide,
  IcosahedronGeometry,
  type InstancedMesh,
  type Material,
  MeshStandardMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  TorusGeometry,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { hasard } from '../casino/outils'
import type { Obstacles } from '../collisions'
import { LAITON } from '../materiaux'
import { type Placement, useObstacles, useOmbresAJour, usePlacements } from './outilsDuDecor'

const PALMIERS: Placement[] = [
  { position: [-3.7, 0, 22.4], rotation: 0.4 },
  { position: [3.7, 0, 22.4], rotation: 2.1 },
  { position: [-13.6, 0, 19.5], rotation: 1.2, echelle: 1.08 },
  { position: [-13.6, 0, 7], rotation: 3.9, echelle: 0.92 },
  { position: [-13.6, 0, -6.5], rotation: 5.1 },
  { position: [-13.6, 0, -20.6], rotation: 0.9, echelle: 1.1 },
  { position: [-4.2, 0, -22.6], rotation: 2.8, echelle: 0.95 },
  { position: [4, 0, -22.6], rotation: 4.4 },
]

const BUIS: Placement[] = [
  { position: [-2.6, 0, 1], rotation: 0 },
  { position: [2.6, 0, 1], rotation: 0.7 },
]

const RAYON_DU_POT = 0.46
const HAUTEUR_DU_POT = 0.72
const COTE_DU_BAC = 0.62
const HAUTEUR_DU_BAC = 0.5

const ANNEAUX_DU_TRONC = 12
const HAUTEUR_D_UN_ANNEAU = 0.27
const INCLINAISON_DU_TRONC = 0.007
const PALMES = 9

const FAIENCE = new MeshStandardMaterial({ color: '#efebe3', roughness: 0.38 })
const TERREAU = new MeshStandardMaterial({ color: '#3a2c22', roughness: 1 })
const ECORCE = new MeshStandardMaterial({ color: '#8b7356', roughness: 0.95 })
const FEUILLAGE_DU_BUIS = new MeshStandardMaterial({ color: '#41603a', roughness: 0.9 })

function decalageDuTronc(anneau: number) {
  return INCLINAISON_DU_TRONC * anneau * anneau
}

function geometrieDuTronc(): BufferGeometry {
  const anneaux: BufferGeometry[] = []
  for (let i = 0; i < ANNEAUX_DU_TRONC; i++) {
    const rayon = 0.16 - i * 0.006
    const anneau = new CylinderGeometry(rayon * 0.92, rayon * 1.12, HAUTEUR_D_UN_ANNEAU, 10)
    anneau.translate(decalageDuTronc(i), HAUTEUR_DU_POT + (i + 0.5) * HAUTEUR_D_UN_ANNEAU, 0)
    anneaux.push(anneau)
  }
  return fusionnerEtLiberer(anneaux)
}

// Une palme : un plan courbé qui retombe vers le bout et se plie le long de sa nervure.
function geometrieDUnePalme(): BufferGeometry {
  const longueur = 1.9
  const largeur = 1
  const palme = new PlaneGeometry(largeur, longueur, 4, 12)
  const positions = palme.attributes.position

  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i)
    const t = (positions.getY(i) + longueur / 2) / longueur
    const chute = -t * t * 0.95
    const pli = -Math.abs(x) * 0.4
    positions.setXYZ(i, x, chute + pli, t * longueur)
  }
  palme.computeVertexNormals()
  return palme
}

function geometrieDesPalmes(): BufferGeometry {
  const sommetX = decalageDuTronc(ANNEAUX_DU_TRONC)
  const sommetY = HAUTEUR_DU_POT + ANNEAUX_DU_TRONC * HAUTEUR_D_UN_ANNEAU

  const palmes: BufferGeometry[] = []
  for (let i = 0; i < PALMES; i++) {
    const palme = geometrieDUnePalme()
    const elevation = 0.25 + hasard(i + 0.3) * 0.55
    palme.rotateX(-elevation)
    palme.rotateY((i / PALMES) * Math.PI * 2 + hasard(i + 0.7) * 0.4)
    palme.translate(sommetX, sommetY - 0.05, 0)
    palmes.push(palme)
  }
  return fusionnerEtLiberer(palmes)
}

function fusionnerEtLiberer(geometries: BufferGeometry[]): BufferGeometry {
  const fusion = mergeGeometries(geometries)
  for (const geometrie of geometries) {
    geometrie.dispose()
  }
  return fusion
}

// Des folioles de chaque côté de la nervure, plus longues au milieu de la palme.
function creerTextureDesPalmes(): CanvasTexture {
  const largeur = 256
  const hauteur = 512
  const toile = document.createElement('canvas')
  toile.width = largeur
  toile.height = hauteur
  const dessin = toile.getContext('2d')!
  const milieu = largeur / 2

  for (let j = 0; j < 46; j++) {
    const t = j / 46
    const y = hauteur * (1 - t) - 6
    const longueur = 118 * Math.pow(Math.sin(Math.PI * (0.1 + 0.85 * t)), 0.7)
    const vert = 30 + hasard(j + 0.2) * 18

    for (const cote of [-1, 1]) {
      const boutX = milieu + cote * longueur * 0.9
      const boutY = y - longueur * 0.55
      dessin.fillStyle = `hsl(${88 + hasard(j + cote) * 16}, 38%, ${vert}%)`
      dessin.beginPath()
      dessin.moveTo(milieu, y + 4)
      dessin.quadraticCurveTo(milieu + cote * longueur * 0.5, y - 6, boutX, boutY)
      dessin.quadraticCurveTo(milieu + cote * longueur * 0.45, y - 18, milieu, y - 6)
      dessin.fill()
    }
  }

  dessin.strokeStyle = '#6f7240'
  dessin.lineWidth = 5
  dessin.beginPath()
  dessin.moveTo(milieu, hauteur)
  dessin.lineTo(milieu, 8)
  dessin.stroke()

  const texture = new CanvasTexture(toile)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

function geometrieDuBuis(): BufferGeometry {
  const boule = new IcosahedronGeometry(0.4, 3)
  const positions = boule.attributes.position
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i)
    const y = positions.getY(i)
    const z = positions.getZ(i)
    const relief = 1 + (hasard(x * 13.1 + y * 7.7 + z * 3.3) - 0.5) * 0.12
    positions.setXYZ(i, x * relief, y * relief, z * relief)
  }
  boule.computeVertexNormals()
  boule.translate(0, HAUTEUR_DU_BAC + 0.36, 0)
  return boule
}

function creerLesFormes() {
  return {
    pot: new CylinderGeometry(RAYON_DU_POT, RAYON_DU_POT * 0.76, HAUTEUR_DU_POT, 32).translate(
      0,
      HAUTEUR_DU_POT / 2,
      0,
    ),
    bordDuPot: new TorusGeometry(RAYON_DU_POT, 0.022, 8, 40).rotateX(Math.PI / 2).translate(0, HAUTEUR_DU_POT, 0),
    terreau: new CircleGeometry(RAYON_DU_POT - 0.03, 24).rotateX(-Math.PI / 2).translate(0, HAUTEUR_DU_POT - 0.04, 0),
    tronc: geometrieDuTronc(),
    palmes: geometrieDesPalmes(),
    bac: new BoxGeometry(COTE_DU_BAC, HAUTEUR_DU_BAC, COTE_DU_BAC).translate(0, HAUTEUR_DU_BAC / 2, 0),
    bordDuBac: new BoxGeometry(COTE_DU_BAC + 0.04, 0.035, COTE_DU_BAC + 0.04).translate(0, HAUTEUR_DU_BAC, 0),
    buis: geometrieDuBuis(),
  }
}

function obstaclesDuJardin(): Obstacles {
  return {
    cercles: PALMIERS.map(({ position, echelle = 1 }) => ({
      x: position[0],
      z: position[2],
      rayon: RAYON_DU_POT * echelle,
    })),
    rectangles: BUIS.map(({ position }) => ({
      x: [position[0] - COTE_DU_BAC / 2, position[0] + COTE_DU_BAC / 2],
      z: [position[2] - COTE_DU_BAC / 2, position[2] + COTE_DU_BAC / 2],
    })),
  }
}

export function Jardin() {
  const formes = useMemo(creerLesFormes, [])
  const feuillage = useMemo(
    () =>
      new MeshStandardMaterial({
        map: creerTextureDesPalmes(),
        alphaTest: 0.45,
        side: DoubleSide,
        roughness: 0.75,
      }),
    [],
  )
  const obstacles = useMemo(obstaclesDuJardin, [])

  useObstacles(obstacles)
  useOmbresAJour()

  useEffect(() => {
    return () => {
      Object.values(formes).forEach((forme) => forme.dispose())
      feuillage.map?.dispose()
      feuillage.dispose()
    }
  }, [formes, feuillage])

  return (
    <group>
      <Instances geometrie={formes.pot} materiau={FAIENCE} placements={PALMIERS} />
      <Instances geometrie={formes.bordDuPot} materiau={LAITON} placements={PALMIERS} />
      <Instances geometrie={formes.terreau} materiau={TERREAU} placements={PALMIERS} ombres={false} />
      <Instances geometrie={formes.tronc} materiau={ECORCE} placements={PALMIERS} />
      <Instances geometrie={formes.palmes} materiau={feuillage} placements={PALMIERS} />

      <Instances geometrie={formes.bac} materiau={FAIENCE} placements={BUIS} />
      <Instances geometrie={formes.bordDuBac} materiau={LAITON} placements={BUIS} />
      <Instances geometrie={formes.buis} materiau={FEUILLAGE_DU_BUIS} placements={BUIS} />
    </group>
  )
}

type ProprietesDesInstances = {
  geometrie: BufferGeometry
  materiau: Material
  placements: Placement[]
  ombres?: boolean
}

function Instances({ geometrie, materiau, placements, ombres = true }: ProprietesDesInstances) {
  const maillage = useRef<InstancedMesh>(null)
  usePlacements(maillage, placements)

  return (
    <instancedMesh
      ref={maillage}
      args={[geometrie, materiau, placements.length]}
      castShadow={ombres}
      receiveShadow
    />
  )
}
