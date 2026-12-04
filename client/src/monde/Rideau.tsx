import { Text } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useRef, useState } from 'react'
import {
  BoxGeometry,
  CylinderGeometry,
  DoubleSide,
  type Group,
  MeshPhysicalMaterial,
  TorusGeometry,
} from 'three'
import { POLICE_DES_TITRES, POLICE_DU_TEXTE_MOYENNE } from '../polices'
import { mouvementsReduits } from '../reglages'
import { HAUTEUR_DES_SALLES } from './agencement'
import { LAITON } from './materiaux'

// Un rideau de velours entoure chaque œuvre pas encore accessible.
// Quand l'œuvre se débloque, il remonte comme un rideau de théâtre, puis disparaît dans le plafond.

const RAYON = 0.62
const HAUTEUR = 2.85
const NOMBRE_DE_PLIS = 14
const PROFONDEUR_DES_PLIS = 0.045
const HAUTEUR_DU_LAMBREQUIN = 0.3

const DUREE_DE_LA_MONTEE = 1.6
const DUREE_DE_LA_SORTIE = 0.9
const DELAI_DU_CHARGEMENT = 3000

// Un cylindre ouvert dont le bord ondule pour faire des plis, un peu évasé vers le bas.
function creerTissuPlisse(rayon: number, hauteur: number, plis: number, profondeur: number, evasement: number) {
  const geometrie = new CylinderGeometry(rayon, rayon, hauteur, plis * 8, 10, true).translate(0, -hauteur / 2, 0)
  const positions = geometrie.attributes.position

  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i)
    const y = positions.getY(i)
    const z = positions.getZ(i)

    const angle = Math.atan2(z, x)
    const versLeBas = -y / hauteur
    const pli = 1 + (profondeur / rayon) * Math.sin(angle * plis)
    const ouverture = 1 + evasement * versLeBas * versLeBas

    positions.setX(i, x * pli * ouverture)
    positions.setZ(i, z * pli * ouverture)
  }

  geometrie.computeVertexNormals()
  return geometrie
}

const GEOMETRIE_DU_TISSU = creerTissuPlisse(RAYON, HAUTEUR, NOMBRE_DE_PLIS, PROFONDEUR_DES_PLIS, 0.08)
const GEOMETRIE_DU_LAMBREQUIN = creerTissuPlisse(RAYON + 0.07, HAUTEUR_DU_LAMBREQUIN, NOMBRE_DE_PLIS * 2, 0.02, 0)
const GEOMETRIE_DE_LA_COURONNE = new TorusGeometry(RAYON + 0.08, 0.025, 8, 64).rotateX(Math.PI / 2)
const GEOMETRIE_DU_CABLE = new CylinderGeometry(0.008, 0.008, HAUTEUR_DES_SALLES - HAUTEUR, 6).translate(
  0,
  (HAUTEUR_DES_SALLES - HAUTEUR) / 2,
  0,
)
const GEOMETRIE_DE_LA_PLAQUE = new BoxGeometry(0.42, 0.2, 0.012)

const VELOURS = new MeshPhysicalMaterial({
  color: '#6b1820',
  roughness: 0.85,
  sheen: 1,
  sheenColor: '#c2505c',
  sheenRoughness: 0.5,
  side: DoubleSide,
})

const VELOURS_DU_LAMBREQUIN = new MeshPhysicalMaterial({
  color: '#5a141b',
  roughness: 0.8,
  sheen: 1,
  sheenColor: '#b8434f',
  side: DoubleSide,
})

type Props = {
  ferme: boolean
  annee: number
}

export function Rideau({ ferme, annee }: Props) {
  const groupe = useRef<Group>(null)
  const tissu = useRef<Group>(null)
  // 0 : rideau fermé ; 1 : tissu remonté ; 2 : rideau rangé dans le plafond.
  const avancee = useRef(ferme ? 0 : 2)
  const [range, setRange] = useState(!ferme)
  const [montage] = useState(() => performance.now())

  if (ferme && range) {
    avancee.current = 0
    setRange(false)
  }

  useFrame((_, delta) => {
    if (!groupe.current || !tissu.current) {
      return
    }

    // Juste après le chargement, la progression du visiteur arrive : ses rideaux déjà ouverts ne rejouent pas l'animation.
    const auChargement = performance.now() - montage < DELAI_DU_CHARGEMENT

    if (ferme) {
      avancee.current = 0
    } else if (mouvementsReduits() || auChargement) {
      avancee.current = 2
    } else if (avancee.current < 1) {
      avancee.current = Math.min(1, avancee.current + delta / DUREE_DE_LA_MONTEE)
    } else {
      avancee.current = Math.min(2, avancee.current + delta / DUREE_DE_LA_SORTIE)
    }

    const montee = Math.min(avancee.current, 1)
    const sortie = Math.max(avancee.current - 1, 0)

    tissu.current.scale.y = Math.max(1 - adoucir(montee), 0.001)
    groupe.current.position.y = HAUTEUR + (HAUTEUR_DES_SALLES - HAUTEUR) * adoucir(sortie)

    if (avancee.current >= 2 && !range) {
      setRange(true)
    }
  })

  if (range) {
    return null
  }

  return (
    <group ref={groupe} position={[0, HAUTEUR, 0]}>
      <group ref={tissu}>
        <mesh geometry={GEOMETRIE_DU_TISSU} material={VELOURS} castShadow />
        <PlaqueDuRideau annee={annee} />
      </group>
      <mesh geometry={GEOMETRIE_DU_LAMBREQUIN} material={VELOURS_DU_LAMBREQUIN} />
      <mesh geometry={GEOMETRIE_DE_LA_COURONNE} material={LAITON} />
      <mesh geometry={GEOMETRIE_DU_CABLE} material={LAITON} />
    </group>
  )
}

function PlaqueDuRideau({ annee }: { annee: number }) {
  const devant = RAYON + PROFONDEUR_DES_PLIS + 0.03

  return (
    <group position={[0, -HAUTEUR + 1.45, devant]}>
      <mesh geometry={GEOMETRIE_DE_LA_PLAQUE} material={LAITON} />
      <Text
        font={POLICE_DES_TITRES}
        fontSize={0.075}
        color="#2a211d"
        position={[0, 0.028, 0.008]}
        anchorY="middle"
      >
        {String(annee)}
      </Text>
      <Text
        font={POLICE_DU_TEXTE_MOYENNE}
        fontSize={0.026}
        letterSpacing={0.2}
        color="#2a211d"
        position={[0, -0.05, 0.008]}
        anchorY="middle"
      >
        À DÉCOUVRIR
      </Text>
    </group>
  )
}

function adoucir(t: number): number {
  return t * t * (3 - 2 * t)
}
