import { useFrame } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import {
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  type Group,
  type Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
} from 'three'
import { CASES_DE_LA_ROUE } from '../../../../shared/roue'
import { useEtat } from '../../etat'
import { mouvementsReduits } from '../../reglages'
import { HAUTEUR_DE_LA_ROUE, POSITIONS_DES_JEUX, RAYON_DES_TABLES_RONDES } from '../agencement'
import { BOIS_SOMBRE, LAITON, PIERRE_BLANCHE } from '../materiaux'
import { fusionner, melanger } from './outils'
import { BANDES_DE_LA_ROUE, creerTextureDeLaRoue } from './textures'

export const DUREE_DE_ROTATION = 4.5

const RAYON_DE_LA_ROUE = BANDES_DE_LA_ROUE.poches
const RAYON_DU_BOURRELET = RAYON_DES_TABLES_RONDES - 0.06
const RAYON_DE_LA_PISTE = 1.315
const RAYON_DES_POCHES = (BANDES_DE_LA_ROUE.nombres + BANDES_DE_LA_ROUE.poches) / 2
const RAYON_DE_LA_BILLE = 0.022

const ANGLE_DU_REPERE = -Math.PI / 2
const ANGLE_D_UNE_CASE = (Math.PI * 2) / CASES_DE_LA_ROUE.length
const TOUR = Math.PI * 2

const VITESSE_AU_REPOS = 0.1
const PAUSE_APRES_UN_TIRAGE = 5
// Part du lancer après laquelle la bille est tombée dans sa poche et tourne avec la roue.
const ATTERRISSAGE = 0.8

const DESSUS_DE_LA_TABLE = HAUTEUR_DE_LA_ROUE + 0.01

const GEOMETRIE_DU_PIED = new CylinderGeometry(0.42, 0.5, 0.84, 40).translate(0, 0.42, 0)

const GEOMETRIE_DU_BOIS = fusionner([
  {
    geometrie: new CylinderGeometry(RAYON_DES_TABLES_RONDES, RAYON_DES_TABLES_RONDES - 0.1, 0.22, 72),
    position: [0, DESSUS_DE_LA_TABLE - 0.11, 0],
  },
  {
    geometrie: new TorusGeometry(RAYON_DU_BOURRELET, 0.06, 14, 96),
    position: [0, DESSUS_DE_LA_TABLE, 0],
    rotation: [Math.PI / 2, 0, 0],
  },
])

const GEOMETRIE_DU_LAITON_DE_LA_TABLE = fusionner([
  { geometrie: new TorusGeometry(0.5, 0.022, 10, 48), position: [0, 0.03, 0], rotation: [Math.PI / 2, 0, 0] },
  { geometrie: new TorusGeometry(0.44, 0.016, 10, 48), position: [0, 0.82, 0], rotation: [Math.PI / 2, 0, 0] },
  {
    geometrie: new TorusGeometry(RAYON_DES_TABLES_RONDES - 0.04, 0.012, 8, 96),
    position: [0, DESSUS_DE_LA_TABLE - 0.12, 0],
    rotation: [Math.PI / 2, 0, 0],
  },
  {
    geometrie: new TorusGeometry(RAYON_DU_BOURRELET - 0.058, 0.007, 8, 96),
    position: [0, DESSUS_DE_LA_TABLE + 0.004, 0],
    rotation: [Math.PI / 2, 0, 0],
  },
  {
    geometrie: new ConeGeometry(0.05, 0.14, 4),
    position: [0, DESSUS_DE_LA_TABLE + 0.085, RAYON_DU_BOURRELET],
    rotation: [-Math.PI / 2, 0, 0],
  },
  ...[1, 2, 3, 5, 6, 7].map((huitieme) => {
    const angle = (huitieme / 8) * TOUR + ANGLE_DU_REPERE
    return {
      geometrie: new SphereGeometry(0.022, 12, 8),
      position: [
        Math.cos(angle) * RAYON_DU_BOURRELET,
        DESSUS_DE_LA_TABLE + 0.058,
        -Math.sin(angle) * RAYON_DU_BOURRELET,
      ] as [number, number, number],
    }
  }),
])

const GEOMETRIE_DU_PLATEAU_DE_LA_ROUE = new CircleGeometry(RAYON_DE_LA_ROUE, 96).rotateX(-Math.PI / 2)
const MATERIAU_DU_PLATEAU_DE_LA_ROUE = new MeshStandardMaterial({
  map: creerTextureDeLaRoue(RAYON_DE_LA_ROUE),
  roughness: 0.45,
})

const GEOMETRIE_DU_MOYEU = new CylinderGeometry(0.3, 0.34, 0.05, 48).translate(0, 0.025, 0)

const GEOMETRIE_DU_LAITON_DE_LA_ROUE = fusionner([
  { geometrie: new TorusGeometry(RAYON_DE_LA_ROUE, 0.022, 10, 120), rotation: [Math.PI / 2, 0, 0] },
  { geometrie: new TorusGeometry(0.33, 0.01, 8, 48), position: [0, 0.05, 0], rotation: [Math.PI / 2, 0, 0] },
  { geometrie: new CylinderGeometry(0.02, 0.07, 0.22, 20), position: [0, 0.16, 0] },
  { geometrie: new CylinderGeometry(0.012, 0.012, 0.4, 8), position: [0, 0.25, 0], rotation: [0, 0, Math.PI / 2] },
  { geometrie: new CylinderGeometry(0.012, 0.012, 0.4, 8), position: [0, 0.25, 0], rotation: [Math.PI / 2, 0, 0] },
  { geometrie: new SphereGeometry(0.022, 12, 8), position: [0.2, 0.25, 0] },
  { geometrie: new SphereGeometry(0.022, 12, 8), position: [-0.2, 0.25, 0] },
  { geometrie: new SphereGeometry(0.022, 12, 8), position: [0, 0.25, 0.2] },
  { geometrie: new SphereGeometry(0.022, 12, 8), position: [0, 0.25, -0.2] },
  { geometrie: new SphereGeometry(0.03, 16, 10), position: [0, 0.28, 0] },
])

const GEOMETRIE_DE_LA_BILLE = new SphereGeometry(RAYON_DE_LA_BILLE, 20, 14)
const MATERIAU_DE_LA_BILLE = new MeshStandardMaterial({ color: '#f6f2ea', roughness: 0.18 })

export function TableDeRoulette() {
  return (
    <group position={POSITIONS_DES_JEUX.roulette}>
      <mesh geometry={GEOMETRIE_DU_PIED} material={PIERRE_BLANCHE} castShadow receiveShadow />
      <mesh geometry={GEOMETRIE_DU_BOIS} material={BOIS_SOMBRE} castShadow receiveShadow />
      <mesh geometry={GEOMETRIE_DU_LAITON_DE_LA_TABLE} material={LAITON} />
      <group position={[0, HAUTEUR_DE_LA_ROUE + 0.02, 0]}>
        <Roue />
      </group>
    </group>
  )
}

function angleDuCentreDeLaCase(index: number): number {
  return (index + 0.5) * ANGLE_D_UNE_CASE
}

function modulo(angle: number): number {
  return ((angle % TOUR) + TOUR) % TOUR
}

function ralentir(t: number): number {
  return 1 - Math.pow(1 - t, 3)
}

function adoucir(t: number): number {
  return t * t * (3 - 2 * t)
}

// Les angles suivent le plateau vu de dessus : un point d'angle a est en (cos a, -sin a) sur x et z.
function placerLaBille(bille: Mesh, angle: number, rayon: number, hauteur: number) {
  bille.position.set(Math.cos(angle) * rayon, hauteur, -Math.sin(angle) * rayon)
}

const HAUTEUR_SUR_LA_PISTE = DESSUS_DE_LA_TABLE - (HAUTEUR_DE_LA_ROUE + 0.02) + RAYON_DE_LA_BILLE
const HAUTEUR_DANS_LA_POCHE = RAYON_DE_LA_BILLE - 0.004

function rayonDeLaBille(progression: number): number {
  if (progression < 0.08) {
    return melanger(RAYON_DES_POCHES, RAYON_DE_LA_PISTE, adoucir(progression / 0.08))
  }
  if (progression < 0.65) {
    return RAYON_DE_LA_PISTE
  }
  return melanger(RAYON_DE_LA_PISTE, RAYON_DES_POCHES, adoucir((progression - 0.65) / 0.35))
}

function hauteurDeLaBille(progression: number): number {
  if (progression < 0.08) {
    return melanger(HAUTEUR_DANS_LA_POCHE, HAUTEUR_SUR_LA_PISTE, progression / 0.08)
  }
  if (progression < 0.65) {
    return HAUTEUR_SUR_LA_PISTE
  }
  const chute = (progression - 0.65) / 0.35
  const rebonds = Math.abs(Math.sin(chute * Math.PI * 3)) * 0.03 * (1 - chute)
  return melanger(HAUTEUR_SUR_LA_PISTE, HAUTEUR_DANS_LA_POCHE, chute) + rebonds
}

function Roue() {
  const roue = useRef<Group>(null)
  const bille = useRef<Mesh>(null)
  const tirage = useEtat((etat) => etat.tirage)

  // Angle de la bille par rapport à la roue, quand elle est posée dans une poche.
  const billeDansLaRoue = useRef(angleDuCentreDeLaCase(0))
  const pauseRestante = useRef(0)
  const lancer = useRef({
    enCours: false,
    ecoule: 0,
    roueDepart: 0,
    roueArrivee: 0,
    billeDepart: 0,
    billeArrivee: 0,
    pocheArrivee: 0,
  })

  useEffect(() => {
    if (!tirage || !roue.current) {
      return
    }

    const angleActuel = roue.current.rotation.y
    const pocheArrivee = angleDuCentreDeLaCase(tirage.caseTiree)
    const roueArrivee = angleActuel + modulo(ANGLE_DU_REPERE - pocheArrivee - angleActuel) + TOUR * 5

    if (mouvementsReduits()) {
      roue.current.rotation.y = roueArrivee
      billeDansLaRoue.current = pocheArrivee
      lancer.current.enCours = false
      return
    }

    // La bille tourne en sens inverse de la roue et doit rejoindre sa poche au moment de l'atterrissage.
    const billeDepart = angleActuel + billeDansLaRoue.current
    const roueALAtterrissage = melanger(angleActuel, roueArrivee, ralentir(ATTERRISSAGE))
    const billeALAtterrissage = roueALAtterrissage + pocheArrivee
    const billeArrivee = billeDepart - modulo(billeDepart - billeALAtterrissage) - TOUR * 3

    lancer.current = {
      enCours: true,
      ecoule: 0,
      roueDepart: angleActuel,
      roueArrivee,
      billeDepart,
      billeArrivee,
      pocheArrivee,
    }
  }, [tirage])

  useFrame((_, delta) => {
    if (!roue.current || !bille.current) {
      return
    }
    const etape = lancer.current

    if (etape.enCours) {
      etape.ecoule += delta
      const progression = Math.min(1, etape.ecoule / DUREE_DE_ROTATION)
      roue.current.rotation.y = melanger(etape.roueDepart, etape.roueArrivee, ralentir(progression))

      if (progression < ATTERRISSAGE) {
        const vol = progression / ATTERRISSAGE
        const angle = melanger(etape.billeDepart, etape.billeArrivee, ralentir(vol))
        placerLaBille(bille.current, angle, rayonDeLaBille(vol), hauteurDeLaBille(vol))
        return
      }

      if (progression >= 1) {
        etape.enCours = false
        pauseRestante.current = PAUSE_APRES_UN_TIRAGE
      }
      billeDansLaRoue.current = etape.pocheArrivee
    } else if (pauseRestante.current > 0) {
      pauseRestante.current -= delta
    } else if (!mouvementsReduits()) {
      roue.current.rotation.y += delta * VITESSE_AU_REPOS
    }

    placerLaBille(bille.current, roue.current.rotation.y + billeDansLaRoue.current, RAYON_DES_POCHES, HAUTEUR_DANS_LA_POCHE)
  })

  return (
    <group>
      <group ref={roue}>
        <mesh geometry={GEOMETRIE_DU_PLATEAU_DE_LA_ROUE} material={MATERIAU_DU_PLATEAU_DE_LA_ROUE} receiveShadow />
        <mesh geometry={GEOMETRIE_DU_MOYEU} material={BOIS_SOMBRE} />
        <mesh geometry={GEOMETRIE_DU_LAITON_DE_LA_ROUE} material={LAITON} />
      </group>
      <mesh ref={bille} geometry={GEOMETRIE_DE_LA_BILLE} material={MATERIAU_DE_LA_BILLE} />
    </group>
  )
}
