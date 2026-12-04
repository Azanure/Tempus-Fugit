import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import {
  BoxGeometry,
  CircleGeometry,
  CylinderGeometry,
  type Group,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
} from 'three'
import { mouvementsReduits } from '../../reglages'
import { HAUTEUR_DE_LA_TABLE_DE_VINGT_ANS, POSITIONS_DES_JEUX, RAYON_DES_TABLES_RONDES } from '../agencement'
import { BOIS_SOMBRE, CUIR, LAITON, PIERRE_BLANCHE } from '../materiaux'
import { type CartePosee, geometrieDeCarte, geometrieDesCartesPosees, MATERIAU_DES_CARTES } from './cartes'
import { fusionner } from './outils'
import { creerTextureDuFeutreDeVingtAns } from './textures'

const HAUTEUR = HAUTEUR_DE_LA_TABLE_DE_VINGT_ANS
const RAYON_DU_FEUTRE = RAYON_DES_TABLES_RONDES - 0.12
const RAYON_DU_BOURRELET = RAYON_DES_TABLES_RONDES - 0.06
const EPAISSEUR_DU_PLATEAU = 0.12

// Le joueur est à l'ouest, sur l'arrondi ; la banque se tient derrière le bord droit, à l'est.
function demiAnneau(rayon: number, epaisseur: number) {
  return new TorusGeometry(rayon, epaisseur, 12, 64, Math.PI).rotateX(Math.PI / 2).rotateY(-Math.PI / 2)
}

const SABOT = { x: -0.2, z: -0.66 }
const PRESENTOIR = { x: -0.17, z: 0.62 }

const GEOMETRIE_DU_PIED = fusionner([{ geometrie: new BoxGeometry(0.7, 0.8, 1.6), position: [-0.35, 0.4, 0] }])

const GEOMETRIE_DU_BOIS = fusionner([
  {
    geometrie: new CylinderGeometry(
      RAYON_DES_TABLES_RONDES,
      RAYON_DES_TABLES_RONDES - 0.06,
      EPAISSEUR_DU_PLATEAU,
      64,
      1,
      false,
      Math.PI,
      Math.PI,
    ),
    position: [0, HAUTEUR - EPAISSEUR_DU_PLATEAU / 2, 0],
  },
  {
    geometrie: new BoxGeometry(0.01, EPAISSEUR_DU_PLATEAU, RAYON_DES_TABLES_RONDES * 2),
    position: [-0.005, HAUTEUR - EPAISSEUR_DU_PLATEAU / 2, 0],
  },
  { geometrie: new BoxGeometry(0.17, 0.1, 0.13), position: [SABOT.x, HAUTEUR + 0.05, SABOT.z] },
  { geometrie: new BoxGeometry(0.13, 0.012, 0.47), position: [PRESENTOIR.x, HAUTEUR + 0.006, PRESENTOIR.z] },
])

const GEOMETRIE_DU_CUIR = fusionner([
  { geometrie: demiAnneau(RAYON_DU_BOURRELET, 0.06), position: [0, HAUTEUR, 0] },
  { geometrie: new SphereGeometry(0.06, 16, 12), position: [-0.001, HAUTEUR, RAYON_DU_BOURRELET] },
  { geometrie: new SphereGeometry(0.06, 16, 12), position: [-0.001, HAUTEUR, -RAYON_DU_BOURRELET] },
])

const GEOMETRIE_DU_LAITON = fusionner([
  { geometrie: demiAnneau(RAYON_DU_FEUTRE, 0.006), position: [0, HAUTEUR + 0.001, 0] },
  { geometrie: demiAnneau(RAYON_DES_TABLES_RONDES - 0.02, 0.01), position: [0, HAUTEUR - 0.1, 0] },
  { geometrie: new BoxGeometry(0.022, 0.012, RAYON_DU_FEUTRE * 2), position: [-0.012, HAUTEUR + 0.004, 0] },
  { geometrie: new BoxGeometry(0.72, 0.03, 1.62), position: [-0.35, 0.015, 0] },
  {
    geometrie: new BoxGeometry(0.008, 0.085, 0.12),
    position: [SABOT.x - 0.087, HAUTEUR + 0.05, SABOT.z],
    rotation: [0, 0, -0.35],
  },
  { geometrie: new BoxGeometry(0.17, 0.006, 0.006), position: [SABOT.x, HAUTEUR + 0.1, SABOT.z - 0.065] },
  { geometrie: new BoxGeometry(0.17, 0.006, 0.006), position: [SABOT.x, HAUTEUR + 0.1, SABOT.z + 0.065] },
  { geometrie: new BoxGeometry(0.006, 0.016, 0.48), position: [PRESENTOIR.x - 0.065, HAUTEUR + 0.012, PRESENTOIR.z] },
  { geometrie: new BoxGeometry(0.006, 0.016, 0.48), position: [PRESENTOIR.x + 0.065, HAUTEUR + 0.012, PRESENTOIR.z] },
])

function feutreEnDemiDisque() {
  const geometrie = new CircleGeometry(RAYON_DU_FEUTRE, 64, Math.PI / 2, Math.PI).rotateX(-Math.PI / 2)
  const uv = geometrie.attributes.uv
  for (let i = 0; i < uv.count; i++) {
    uv.setX(i, uv.getX(i) * 2)
  }
  return geometrie.translate(0, HAUTEUR + 0.0005, 0)
}

const GEOMETRIE_DU_FEUTRE = feutreEnDemiDisque()
const MATERIAU_DU_FEUTRE = new MeshStandardMaterial({
  map: creerTextureDuFeutreDeVingtAns(RAYON_DU_FEUTRE),
  roughness: 1,
})

// Une carte posée à la distance « rayon » du centre, dans la direction « angle », tournée vers la banque.
function carteDuJoueur(angle: number, rayon: number, carte: Omit<CartePosee, 'x' | 'z' | 'angle'>, decalage = 0) {
  const direction = Math.PI + angle
  return {
    ...carte,
    x: Math.cos(direction) * rayon + Math.sin(direction) * decalage,
    z: Math.sin(direction) * rayon - Math.cos(direction) * decalage,
    angle: Math.PI / 2 - direction + decalage * 2,
  }
}

const CARTES: CartePosee[] = [
  carteDuJoueur(-0.62, 0.96, { face: '2031', dos: 'dosVingtAns' }, -0.02),
  carteDuJoueur(-0.62, 0.96, { face: '2038', dos: 'dosVingtAns', etage: 1 }, 0.035),
  carteDuJoueur(0, 0.98, { face: '2026', dos: 'dosVingtAns' }, -0.025),
  carteDuJoueur(0, 0.98, { face: '2031', dos: 'dosVingtAns', etage: 1 }, 0.03),
  carteDuJoueur(0.62, 0.96, { face: '2038', dos: 'dosVingtAns', retournee: true }, -0.02),
  carteDuJoueur(0.62, 0.96, { face: '2026', dos: 'dosVingtAns', retournee: true, etage: 1 }, 0.03),
  { x: -0.38, z: -0.08, angle: -Math.PI / 2 + 0.06, face: '2046', dos: 'dosVingtAns' },
  { x: -0.4, z: 0.06, angle: -Math.PI / 2 - 0.08, face: '2026', dos: 'dosVingtAns', retournee: true, etage: 1 },
]

const GEOMETRIE_DES_CARTES = geometrieDesCartesPosees(CARTES, HAUTEUR)
const GEOMETRIE_DE_LA_CARTE_QUI_FLOTTE = geometrieDeCarte('2046', 'dosVingtAns')

export function TableDeVingtEtUn() {
  return (
    <group position={POSITIONS_DES_JEUX.vingtAns}>
      <mesh geometry={GEOMETRIE_DU_PIED} material={PIERRE_BLANCHE} castShadow receiveShadow />
      <mesh geometry={GEOMETRIE_DU_BOIS} material={BOIS_SOMBRE} castShadow receiveShadow />
      <mesh geometry={GEOMETRIE_DU_CUIR} material={CUIR} castShadow receiveShadow />
      <mesh geometry={GEOMETRIE_DU_LAITON} material={LAITON} />
      <mesh geometry={GEOMETRIE_DU_FEUTRE} material={MATERIAU_DU_FEUTRE} receiveShadow />
      <mesh geometry={GEOMETRIE_DES_CARTES} material={MATERIAU_DES_CARTES} receiveShadow />
      <CarteQuiFlotte />
    </group>
  )
}

// La prochaine invention attend au-dessus du tapis et se retourne lentement.
function CarteQuiFlotte() {
  const carte = useRef<Group>(null)
  const hauteur = HAUTEUR + 0.42

  useFrame(({ clock }, delta) => {
    if (!carte.current || mouvementsReduits()) {
      return
    }
    carte.current.rotation.y += delta * 0.5
    carte.current.position.y = hauteur + Math.sin(clock.getElapsedTime() * 1.1) * 0.03
  })

  return (
    <group ref={carte} position={[-0.72, hauteur, 0]} rotation-y={-Math.PI / 2}>
      <mesh
        geometry={GEOMETRIE_DE_LA_CARTE_QUI_FLOTTE}
        material={MATERIAU_DES_CARTES}
        rotation-x={Math.PI / 2}
        scale={1.6}
      />
    </group>
  )
}
