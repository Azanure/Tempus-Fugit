import { RoundedBox } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import {
  BoxGeometry,
  CircleGeometry,
  CylinderGeometry,
  type Group,
  type Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three'
import { mouvementsReduits } from '../../reglages'
import { POSITIONS_DES_JEUX, TAILLE_DE_LA_TABLE_DE_DES } from '../agencement'
import { BOIS_SOMBRE, CUIR, LAITON, PIERRE_BLANCHE, VERRE_FUME } from '../materiaux'
import { type CartePosee, geometrieDeCarte, geometrieDesCartesPosees, MATERIAU_DES_CARTES } from './cartes'
import { fusionner, materiauDeLueur, useApproche } from './outils'
import { creerTextureDeHalo, creerTextureDeLIris, creerTextureDuFeutreDArchive } from './textures'

const [LARGEUR, HAUTEUR, PROFONDEUR] = TAILLE_DE_LA_TABLE_DE_DES
const EPAISSEUR_DU_PLATEAU = 0.12
const RETRAIT_DU_BOURRELET = 0.06
const RAYON_DU_BOURRELET = 0.06
const LARGEUR_DU_FEUTRE = LARGEUR - 0.24
const PROFONDEUR_DU_FEUTRE = PROFONDEUR - 0.24

// Le visiteur joue côté sud (z positif) ; ARCHIVE se tient en face, côté nord.
const PLACE_D_ARCHIVE = new Vector3(0, HAUTEUR + 0.6, -0.56)

function cadre(largeur: number, profondeur: number, epaisseur: number, hauteur: number, y: number) {
  return [
    { geometrie: new BoxGeometry(largeur, hauteur, epaisseur), position: [0, y, -profondeur / 2] },
    { geometrie: new BoxGeometry(largeur, hauteur, epaisseur), position: [0, y, profondeur / 2] },
    { geometrie: new BoxGeometry(epaisseur, hauteur, profondeur), position: [-largeur / 2, y, 0] },
    { geometrie: new BoxGeometry(epaisseur, hauteur, profondeur), position: [largeur / 2, y, 0] },
  ] as { geometrie: BoxGeometry; position: [number, number, number] }[]
}

function bourrelet() {
  const demiLargeur = LARGEUR / 2 - RETRAIT_DU_BOURRELET
  const demiProfondeur = PROFONDEUR / 2 - RETRAIT_DU_BOURRELET
  const boudin = (longueur: number) => new CylinderGeometry(RAYON_DU_BOURRELET, RAYON_DU_BOURRELET, longueur, 16, 1, true)

  return fusionner([
    { geometrie: boudin(demiLargeur * 2), position: [0, HAUTEUR, -demiProfondeur], rotation: [0, 0, Math.PI / 2] },
    { geometrie: boudin(demiLargeur * 2), position: [0, HAUTEUR, demiProfondeur], rotation: [0, 0, Math.PI / 2] },
    { geometrie: boudin(demiProfondeur * 2), position: [-demiLargeur, HAUTEUR, 0], rotation: [Math.PI / 2, 0, 0] },
    { geometrie: boudin(demiProfondeur * 2), position: [demiLargeur, HAUTEUR, 0], rotation: [Math.PI / 2, 0, 0] },
    ...[-1, 1].flatMap((sensX) =>
      [-1, 1].map((sensZ) => ({
        geometrie: new SphereGeometry(RAYON_DU_BOURRELET, 16, 12),
        position: [sensX * demiLargeur, HAUTEUR, sensZ * demiProfondeur] as [number, number, number],
      })),
    ),
  ])
}

const GEOMETRIE_DU_PIED = new BoxGeometry(LARGEUR - 0.4, HAUTEUR - EPAISSEUR_DU_PLATEAU, PROFONDEUR - 0.4).translate(
  0,
  (HAUTEUR - EPAISSEUR_DU_PLATEAU) / 2,
  0,
)
const GEOMETRIE_DU_BOIS = new BoxGeometry(LARGEUR, EPAISSEUR_DU_PLATEAU, PROFONDEUR).translate(
  0,
  HAUTEUR - EPAISSEUR_DU_PLATEAU / 2,
  0,
)
const GEOMETRIE_DU_CUIR = bourrelet()
const GEOMETRIE_DU_LAITON = fusionner([
  ...cadre(LARGEUR_DU_FEUTRE, PROFONDEUR_DU_FEUTRE, 0.012, 0.006, HAUTEUR + 0.002),
  ...cadre(LARGEUR + 0.012, PROFONDEUR + 0.012, 0.012, 0.016, HAUTEUR - 0.1),
  ...cadre(LARGEUR - 0.38, PROFONDEUR - 0.38, 0.03, 0.03, 0.015),
])

const GEOMETRIE_DU_FEUTRE = new PlaneGeometry(LARGEUR_DU_FEUTRE, PROFONDEUR_DU_FEUTRE)
  .rotateX(-Math.PI / 2)
  .translate(0, HAUTEUR + 0.0005, 0)
const MATERIAU_DU_FEUTRE = new MeshStandardMaterial({
  map: creerTextureDuFeutreDArchive(LARGEUR_DU_FEUTRE, PROFONDEUR_DU_FEUTRE),
  roughness: 1,
})

const CARTES: CartePosee[] = [
  { x: -0.2, z: -0.3, angle: Math.PI + 0.18, face: '2031', dos: 'dosArchive', retournee: true },
  { x: -0.07, z: -0.32, angle: Math.PI + 0.06, face: '2038', dos: 'dosArchive', retournee: true, etage: 1 },
  { x: 0.06, z: -0.32, angle: Math.PI - 0.06, face: '2026', dos: 'dosArchive', retournee: true, etage: 2 },
  { x: 0.19, z: -0.3, angle: Math.PI - 0.18, face: '2046', dos: 'dosArchive', retournee: true, etage: 3 },
  { x: -0.1, z: 0.3, angle: 0.05, face: 'verite', dos: 'dosArchive' },
  { x: 0.1, z: 0.3, angle: -0.05, face: 'bluff', dos: 'dosArchive' },
  ...[0, 1, 2, 3].map((etage) => ({
    x: -0.98,
    z: -0.36,
    angle: 0.3 + etage * 0.05,
    face: '2026' as const,
    dos: 'dosArchive' as const,
    retournee: true,
    etage,
  })),
]

const GEOMETRIE_DES_CARTES = geometrieDesCartesPosees(CARTES, HAUTEUR)
const GEOMETRIE_DE_L_AFFIRMATION = geometrieDeCarte('verite', 'bluff')

export function TableDArchive() {
  return (
    <group position={POSITIONS_DES_JEUX.archive}>
      <mesh geometry={GEOMETRIE_DU_PIED} material={PIERRE_BLANCHE} castShadow receiveShadow />
      <mesh geometry={GEOMETRIE_DU_BOIS} material={BOIS_SOMBRE} castShadow receiveShadow />
      <mesh geometry={GEOMETRIE_DU_CUIR} material={CUIR} castShadow receiveShadow />
      <mesh geometry={GEOMETRIE_DU_LAITON} material={LAITON} />
      <mesh geometry={GEOMETRIE_DU_FEUTRE} material={MATERIAU_DU_FEUTRE} receiveShadow />
      <mesh geometry={GEOMETRIE_DES_CARTES} material={MATERIAU_DES_CARTES} receiveShadow />
      <Affirmation />
      <PresenceDArchive />
    </group>
  )
}

const PERIODE_DE_L_AFFIRMATION = 7
const DUREE_DU_RETOURNEMENT = 1.8

// Au centre du tapis, la carte d'ARCHIVE se retourne de temps en temps : vérité, puis bluff.
function Affirmation() {
  const carte = useRef<Mesh>(null)

  useFrame(({ clock }) => {
    if (!carte.current || mouvementsReduits()) {
      return
    }
    const temps = clock.getElapsedTime()
    const retournements = Math.floor(temps / PERIODE_DE_L_AFFIRMATION)
    const dansLeCycle = temps - retournements * PERIODE_DE_L_AFFIRMATION
    const debut = PERIODE_DE_L_AFFIRMATION - DUREE_DU_RETOURNEMENT
    const avancee = Math.max(0, (dansLeCycle - debut) / DUREE_DU_RETOURNEMENT)
    const adoucie = avancee * avancee * (3 - 2 * avancee)

    carte.current.rotation.z = Math.PI * (retournements + adoucie)
    carte.current.position.y = HAUTEUR + 0.002 + Math.sin(Math.PI * avancee) * 0.09
  })

  return (
    <mesh
      ref={carte}
      geometry={GEOMETRIE_DE_L_AFFIRMATION}
      material={MATERIAU_DES_CARTES}
      position={[0, HAUTEUR + 0.002, 0]}
      scale={1.3}
    />
  )
}

const GEOMETRIE_DE_L_IRIS = new CircleGeometry(0.055, 48)
const GEOMETRIE_DU_HALO = new PlaneGeometry(1.4, 1.4)
const GEOMETRIE_DE_LA_FLAQUE = new CircleGeometry(0.6, 48).rotateX(-Math.PI / 2)
const GEOMETRIE_DE_L_ORBITE = fusionner([
  { geometrie: new TorusGeometry(0.068, 0.006, 10, 48) },
  { geometrie: new TorusGeometry(0.16, 0.004, 6, 64), position: [0, -0.47, -0.036], rotation: [Math.PI / 2, 0, 0] },
])

const COULEUR_D_ARCHIVE = '#8fd0ff'
const LIMITE_DU_REGARD = 1.15
const PERIODE_DU_CLIGNEMENT = 6.5

// ARCHIVE, l'intelligence du musée, flotte derrière sa table, respire et suit le visiteur des yeux.
function PresenceDArchive() {
  const corps = useRef<Group>(null)
  const iris = useRef<Mesh>(null)
  const approche = useApproche('archive')

  const materiaux = useMemo(() => {
    const halo = creerTextureDeHalo()
    return {
      iris: new MeshBasicMaterial({ map: creerTextureDeLIris(), toneMapped: false }),
      halo: materiauDeLueur(halo, COULEUR_D_ARCHIVE, 0.2),
      flaque: materiauDeLueur(halo, COULEUR_D_ARCHIVE, 0.25),
    }
  }, [])

  const visiteur = useMemo(() => new Vector3(), [])

  useFrame(({ camera, clock }, delta) => {
    if (!corps.current || !iris.current) {
      return
    }
    const temps = clock.getElapsedTime()
    const proche = approche.current
    const fige = mouvementsReduits()
    const souffle = fige ? 0.5 : 0.5 + 0.5 * Math.sin(temps * 1.2)

    materiaux.halo.opacity = 0.1 + souffle * 0.08 + proche * 0.18
    materiaux.flaque.opacity = 0.12 + souffle * 0.08 + proche * 0.2
    materiaux.iris.color.setScalar(0.75 + souffle * 0.15 + proche * 0.35)

    if (fige) {
      return
    }

    corps.current.position.y = PLACE_D_ARCHIVE.y + Math.sin(temps * 0.8) * 0.025

    corps.current.parent!.worldToLocal(visiteur.copy(camera.position))
    visiteur.sub(corps.current.position)
    const lacet = Math.max(-LIMITE_DU_REGARD, Math.min(LIMITE_DU_REGARD, Math.atan2(visiteur.x, visiteur.z)))
    const tangage = Math.atan2(visiteur.y, Math.hypot(visiteur.x, visiteur.z))
    corps.current.rotation.y += (lacet - corps.current.rotation.y) * Math.min(1, delta * 2.5)

    const retard = Math.atan2(visiteur.x, visiteur.z) - corps.current.rotation.y
    iris.current.position.x = Math.max(-0.012, Math.min(0.012, retard * 0.03))
    iris.current.position.y = 0.1 + Math.max(-0.012, Math.min(0.012, tangage * 0.04))

    const dansLeCycle = temps % PERIODE_DU_CLIGNEMENT
    iris.current.scale.y = dansLeCycle < 0.2 ? Math.abs(Math.cos((dansLeCycle / 0.2) * Math.PI)) : 1
  })

  return (
    <group>
      <group ref={corps} position={PLACE_D_ARCHIVE}>
        <RoundedBox args={[0.34, 0.58, 0.07]} radius={0.03} smoothness={3} material={VERRE_FUME} />
        <mesh geometry={GEOMETRIE_DE_L_ORBITE} material={LAITON} position={[0, 0.1, 0.036]} />
        <mesh ref={iris} geometry={GEOMETRIE_DE_L_IRIS} material={materiaux.iris} position={[0, 0.1, 0.037]} />
        <mesh geometry={GEOMETRIE_DU_HALO} material={materiaux.halo} position={[0, 0.05, -0.06]} />
      </group>
      <mesh geometry={GEOMETRIE_DE_LA_FLAQUE} material={materiaux.flaque} position={[0, HAUTEUR + 0.004, -0.5]} />
    </group>
  )
}
