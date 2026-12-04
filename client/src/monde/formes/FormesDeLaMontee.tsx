import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { DoubleSide } from 'three'
import type { Group, Mesh, MeshBasicMaterial } from 'three'
import { useRotationLente } from './outils'

type Vecteur = [number, number, number]

export function Levitation() {
  const objet = useRotationLente(0.2)
  const train = useRef<Group>(null)

  useFrame(({ clock }) => {
    if (train.current) {
      train.current.position.y = 0.02 + Math.sin(clock.getElapsedTime() * 1.6) * 0.03
    }
  })

  return (
    <group ref={objet}>
      <mesh position={[0, -0.5, 0]}>
        <boxGeometry args={[0.18, 0.3, 0.18]} />
        <meshStandardMaterial color="#b9bec4" roughness={0.5} />
      </mesh>
      <mesh position={[0, -0.3, 0]}>
        <boxGeometry args={[1.4, 0.1, 0.34]} />
        <meshStandardMaterial color="#8b929b" metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh position={[0, -0.244, 0]}>
        <boxGeometry args={[1.3, 0.012, 0.1]} />
        <meshBasicMaterial color="#8fe3ff" toneMapped={false} />
      </mesh>
      <mesh position={[0, -0.19, 0]}>
        <boxGeometry args={[0.9, 0.08, 0.22]} />
        <meshBasicMaterial color="#9fe8ff" transparent opacity={0.3} depthWrite={false} toneMapped={false} />
      </mesh>

      <group ref={train}>
        <mesh rotation-z={Math.PI / 2} castShadow>
          <capsuleGeometry args={[0.15, 0.8, 8, 16]} />
          <meshStandardMaterial color="#f4f6f8" metalness={0.3} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0.04, 0]}>
          <boxGeometry args={[0.62, 0.05, 0.31]} />
          <meshBasicMaterial color="#bfe6ff" toneMapped={false} />
        </mesh>
        <mesh position={[0, -0.05, 0]}>
          <boxGeometry args={[0.8, 0.02, 0.305]} />
          <meshStandardMaterial color="#2b6fd6" roughness={0.4} />
        </mesh>
      </group>
    </group>
  )
}

type Rameau = {
  position: Vecteur
  rotation: Vecteur
  longueur: number
  couleur: string
  rameaux?: Rameau[]
}

const RAMEAUX_DU_CORAIL: Rameau[] = [
  {
    position: [0, 0, 0],
    rotation: [0, 0, 0.1],
    longueur: 0.55,
    couleur: '#ff7a6b',
    rameaux: [
      { position: [0, 0.3, 0], rotation: [0, 0, -0.7], longueur: 0.3, couleur: '#ff9a7f' },
      { position: [0, 0.42, 0], rotation: [0.6, 0, 0.3], longueur: 0.25, couleur: '#ffb38a' },
    ],
  },
  {
    position: [0.08, 0, 0.04],
    rotation: [0.3, 0, -0.6],
    longueur: 0.5,
    couleur: '#ffa94d',
    rameaux: [{ position: [0, 0.28, 0], rotation: [-0.5, 0, 0.5], longueur: 0.25, couleur: '#ffc56b' }],
  },
  {
    position: [-0.08, 0, 0],
    rotation: [-0.2, 0, 0.7],
    longueur: 0.48,
    couleur: '#b78cff',
    rameaux: [{ position: [0, 0.26, 0], rotation: [0.4, 0, -0.6], longueur: 0.24, couleur: '#d2b3ff' }],
  },
  {
    position: [0, 0, -0.08],
    rotation: [-0.7, 0, -0.1],
    longueur: 0.42,
    couleur: '#ff6f9f',
  },
]

function Branche({ rameau }: { rameau: Rameau }) {
  const rayon = rameau.longueur * 0.09

  return (
    <group position={rameau.position} rotation={rameau.rotation}>
      <mesh position={[0, rameau.longueur / 2, 0]}>
        <cylinderGeometry args={[rayon * 0.7, rayon, rameau.longueur, 8]} />
        <meshStandardMaterial color={rameau.couleur} roughness={0.7} />
      </mesh>
      <mesh position={[0, rameau.longueur, 0]}>
        <sphereGeometry args={[rayon + 0.02, 12, 10]} />
        <meshStandardMaterial color={rameau.couleur} emissive={rameau.couleur} emissiveIntensity={0.5} />
      </mesh>
      {rameau.rameaux?.map((enfant, index) => (
        <Branche key={index} rameau={enfant} />
      ))}
    </group>
  )
}

export function Corail() {
  const objet = useRotationLente(0.15)
  const branches = useRef<Group>(null)

  useFrame(({ clock }) => {
    if (branches.current) {
      const temps = clock.getElapsedTime()
      branches.current.rotation.z = Math.sin(temps * 0.8) * 0.05
      branches.current.rotation.x = Math.sin(temps * 0.6) * 0.04
    }
  })

  return (
    <group ref={objet}>
      <mesh position={[0, -0.5, 0]} scale={[1.3, 0.55, 1.1]} castShadow>
        <dodecahedronGeometry args={[0.3, 0]} />
        <meshStandardMaterial color="#9b9184" roughness={0.9} flatShading />
      </mesh>
      <group ref={branches} position={[0, -0.4, 0]}>
        {RAMEAUX_DU_CORAIL.map((rameau, index) => (
          <Branche key={index} rameau={rameau} />
        ))}
      </group>
    </group>
  )
}

const NIVEAU_DE_L_EAU = -0.55

const RACINES = [
  { angle: 0, rayon: 0.42 },
  { angle: 1.3, rayon: 0.36 },
  { angle: 2.5, rayon: 0.44 },
  { angle: 3.7, rayon: 0.38 },
  { angle: 5.0, rayon: 0.4 },
]

export function Mangrove() {
  const objet = useRotationLente(0.2)
  const vague = useRef<Mesh>(null)
  const matiereDeLaVague = useRef<MeshBasicMaterial>(null)

  useFrame(({ clock }) => {
    const avancee = (clock.getElapsedTime() * 0.4) % 1
    if (vague.current) {
      vague.current.scale.set(1 + avancee, 1 + avancee, 1)
    }
    if (matiereDeLaVague.current) {
      matiereDeLaVague.current.opacity = 0.7 * (1 - avancee)
    }
  })

  return (
    <group ref={objet}>
      <mesh position={[0, NIVEAU_DE_L_EAU - 0.025, 0]}>
        <cylinderGeometry args={[0.62, 0.62, 0.05, 32]} />
        <meshStandardMaterial color="#4fa8c9" transparent opacity={0.75} roughness={0.1} />
      </mesh>
      <mesh ref={vague} position={[0, NIVEAU_DE_L_EAU + 0.005, 0]} rotation-x={-Math.PI / 2}>
        <torusGeometry args={[0.3, 0.012, 6, 32]} />
        <meshBasicMaterial ref={matiereDeLaVague} color="#ffffff" transparent depthWrite={false} />
      </mesh>

      {RACINES.map(({ angle, rayon }) => (
        <group key={angle} rotation-y={angle}>
          <mesh position={[0, NIVEAU_DE_L_EAU, 0]}>
            <torusGeometry args={[rayon, 0.022, 6, 16, Math.PI / 2]} />
            <meshStandardMaterial color="#7a5638" roughness={0.9} />
          </mesh>
        </group>
      ))}

      <mesh position={[0, -0.02, 0]} castShadow>
        <cylinderGeometry args={[0.05, 0.08, 0.45, 8]} />
        <meshStandardMaterial color="#6b4a2f" roughness={0.9} />
      </mesh>

      <mesh position={[0, 0.35, 0]}>
        <icosahedronGeometry args={[0.32, 1]} />
        <meshStandardMaterial color="#3d8a55" roughness={0.8} flatShading />
      </mesh>
      <mesh position={[0.25, 0.25, 0.1]}>
        <icosahedronGeometry args={[0.22, 1]} />
        <meshStandardMaterial color="#57a868" roughness={0.8} flatShading />
      </mesh>
      <mesh position={[-0.22, 0.27, -0.08]}>
        <icosahedronGeometry args={[0.24, 1]} />
        <meshStandardMaterial color="#4a9a5e" roughness={0.8} flatShading />
      </mesh>
    </group>
  )
}

const ETAGES_DU_CRYOSTAT = [
  { hauteur: 0.55, rayon: 0.5 },
  { hauteur: 0.22, rayon: 0.41 },
  { hauteur: -0.1, rayon: 0.32 },
  { hauteur: -0.38, rayon: 0.23 },
]

function creerTiges() {
  const tiges = []
  for (let i = 0; i < ETAGES_DU_CRYOSTAT.length - 1; i++) {
    const dessus = ETAGES_DU_CRYOSTAT[i]
    const dessous = ETAGES_DU_CRYOSTAT[i + 1]
    for (let j = 0; j < 3; j++) {
      const angle = (j * Math.PI * 2) / 3 + i * 0.5
      const distance = dessous.rayon * 0.75
      tiges.push({
        x: Math.cos(angle) * distance,
        z: Math.sin(angle) * distance,
        y: (dessus.hauteur + dessous.hauteur) / 2,
        longueur: dessus.hauteur - dessous.hauteur,
      })
    }
  }
  return tiges
}

const TIGES_DU_CRYOSTAT = creerTiges()

export function Quantique() {
  const objet = useRotationLente(0.3)
  const puce = useRef<Mesh>(null)

  useFrame(({ clock }) => {
    if (puce.current) {
      puce.current.scale.setScalar(1 + Math.sin(clock.getElapsedTime() * 2.5) * 0.15)
    }
  })

  return (
    <group ref={objet}>
      {ETAGES_DU_CRYOSTAT.map(({ hauteur, rayon }, index) => (
        <mesh key={hauteur} position={[0, hauteur, 0]} castShadow={index === 0}>
          <cylinderGeometry args={[rayon, rayon, 0.05, 32]} />
          <meshStandardMaterial color="#d8aa45" metalness={0.85} roughness={0.28} />
        </mesh>
      ))}

      {TIGES_DU_CRYOSTAT.map(({ x, y, z, longueur }, index) => (
        <mesh key={index} position={[x, y, z]}>
          <cylinderGeometry args={[0.014, 0.014, longueur, 6]} />
          <meshStandardMaterial color="#e0c27a" metalness={0.8} roughness={0.3} />
        </mesh>
      ))}

      <mesh position={[0, 0.05, 0]}>
        <cylinderGeometry args={[0.035, 0.035, 1, 12]} />
        <meshStandardMaterial color="#c8794a" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[0, -0.45, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 0.1, 16]} />
        <meshStandardMaterial color="#c8794a" metalness={0.8} roughness={0.3} />
      </mesh>

      <mesh position={[0, -0.52, 0]}>
        <boxGeometry args={[0.14, 0.03, 0.14]} />
        <meshBasicMaterial color="#c4a4ff" toneMapped={false} />
      </mesh>
      <mesh ref={puce} position={[0, -0.52, 0]}>
        <sphereGeometry args={[0.12, 16, 12]} />
        <meshBasicMaterial color="#9b7bff" transparent opacity={0.25} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  )
}

export function Goutte() {
  const objet = useRotationLente(0.25)
  return (
    <group ref={objet}>
      <mesh position={[0, -0.1, 0]}>
        <sphereGeometry args={[0.45, 32, 32]} />
        <meshStandardMaterial color="#7fd6e8" transparent opacity={0.55} roughness={0.05} metalness={0.2} />
      </mesh>
      <mesh position={[0, 0.42, 0]}>
        <coneGeometry args={[0.32, 0.6, 32, 1, true]} />
        <meshStandardMaterial color="#7fd6e8" transparent opacity={0.55} roughness={0.05} metalness={0.2} />
      </mesh>
      <mesh position={[0, -0.1, 0]}>
        <sphereGeometry args={[0.1, 16, 16]} />
        <meshBasicMaterial color="#e8fbff" toneMapped={false} />
      </mesh>
    </group>
  )
}

type Graine = {
  position: Vecteur
  echelle: Vecteur
  couleur: string
  forme: 'ronde' | 'pointue' | 'facettes'
}

const GRAINES: Graine[] = [
  { position: [-0.18, 0.18, 0.1], echelle: [0.06, 0.1, 0.06], couleur: '#a8743f', forme: 'ronde' },
  { position: [0.17, 0.25, -0.08], echelle: [0.07, 0.07, 0.07], couleur: '#d9b65c', forme: 'ronde' },
  { position: [0.06, -0.14, 0.18], echelle: [0.045, 0.06, 0.045], couleur: '#6e4a2e', forme: 'pointue' },
  { position: [-0.16, -0.18, -0.15], echelle: [0.07, 0.07, 0.07], couleur: '#3e3a36', forme: 'facettes' },
  { position: [0.2, -0.02, 0.14], echelle: [0.04, 0.04, 0.09], couleur: '#c9a26b', forme: 'ronde' },
  { position: [-0.05, 0.32, -0.18], echelle: [0.05, 0.05, 0.05], couleur: '#8b5a3c', forme: 'facettes' },
  { position: [-0.22, 0.02, -0.02], echelle: [0.035, 0.05, 0.035], couleur: '#e3c98f', forme: 'pointue' },
  { position: [0.12, -0.3, -0.12], echelle: [0.08, 0.05, 0.06], couleur: '#5c7a3a', forme: 'ronde' },
]

const COINS_DE_LA_VITRINE: Vecteur[] = [
  [0.38, 0.03, 0.38],
  [-0.38, 0.03, 0.38],
  [0.38, 0.03, -0.38],
  [-0.38, 0.03, -0.38],
]

export function Graines() {
  const objet = useRotationLente(0.15)
  const graines = useRef<Group>(null)

  useFrame(({ clock }, delta) => {
    if (!graines.current) {
      return
    }
    const temps = clock.getElapsedTime()
    const enfants = graines.current.children
    for (let i = 0; i < enfants.length; i++) {
      enfants[i].position.y = GRAINES[i].position[1] + Math.sin(temps * 0.8 + i) * 0.04
      enfants[i].rotation.y += delta * 0.5
      enfants[i].rotation.x += delta * 0.2
    }
  })

  return (
    <group ref={objet}>
      <mesh position={[0, -0.5, 0]} castShadow>
        <boxGeometry args={[0.85, 0.1, 0.85]} />
        <meshStandardMaterial color="#7d8790" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.55, 0]}>
        <boxGeometry args={[0.85, 0.08, 0.85]} />
        <meshStandardMaterial color="#7d8790" metalness={0.6} roughness={0.4} />
      </mesh>
      {COINS_DE_LA_VITRINE.map((coin, index) => (
        <mesh key={index} position={coin}>
          <boxGeometry args={[0.04, 0.96, 0.04]} />
          <meshStandardMaterial color="#9aa3ab" metalness={0.6} roughness={0.35} />
        </mesh>
      ))}

      <group ref={graines}>
        {GRAINES.map(({ position, echelle, couleur, forme }, index) => (
          <mesh key={index} position={position} scale={echelle}>
            {forme === 'ronde' && <sphereGeometry args={[1, 12, 10]} />}
            {forme === 'pointue' && <coneGeometry args={[1, 2, 10]} />}
            {forme === 'facettes' && <icosahedronGeometry args={[1, 0]} />}
            <meshStandardMaterial color={couleur} roughness={0.6} flatShading={forme === 'facettes'} />
          </mesh>
        ))}
      </group>

      <mesh>
        <sphereGeometry args={[0.07, 16, 12]} />
        <meshBasicMaterial color="#b8f28a" toneMapped={false} />
      </mesh>

      <mesh position={[0, 0.03, 0]}>
        <boxGeometry args={[0.76, 0.96, 0.76]} />
        <meshStandardMaterial color="#cfeaf5" transparent opacity={0.18} roughness={0.05} metalness={0.1} depthWrite={false} />
      </mesh>
    </group>
  )
}

const RAYON_DE_LA_PLANETE = 1.2
const SOMMET_DU_SOL = -0.3
const ANGLE_DE_LA_CALOTTE = 0.55
const CENTRE_DE_LA_PLANETE = SOMMET_DU_SOL - RAYON_DE_LA_PLANETE
const RAYON_DU_BORD = RAYON_DE_LA_PLANETE * Math.sin(ANGLE_DE_LA_CALOTTE)
const HAUTEUR_DU_BORD = CENTRE_DE_LA_PLANETE + RAYON_DE_LA_PLANETE * Math.cos(ANGLE_DE_LA_CALOTTE)

function hauteurDuSol(x: number, z: number) {
  return CENTRE_DE_LA_PLANETE + Math.sqrt(RAYON_DE_LA_PLANETE ** 2 - x * x - z * z)
}

const SOL_DU_GRAND_DOME = hauteurDuSol(-0.12, -0.05)
const SOL_DU_PETIT_DOME = hauteurDuSol(0.24, -0.05)
const SOL_DU_DRAPEAU = hauteurDuSol(0.3, 0.25)
const SOL_DE_L_ASTRONAUTE = hauteurDuSol(0.1, 0.32)

export function Mars() {
  const objet = useRotationLente(0.15)

  return (
    <group ref={objet}>
      <mesh position={[0, CENTRE_DE_LA_PLANETE, 0]} castShadow>
        <sphereGeometry args={[RAYON_DE_LA_PLANETE, 32, 8, 0, Math.PI * 2, 0, ANGLE_DE_LA_CALOTTE]} />
        <meshStandardMaterial color="#c1532f" roughness={0.95} flatShading />
      </mesh>
      <mesh position={[0, HAUTEUR_DU_BORD, 0]} rotation-x={Math.PI / 2}>
        <circleGeometry args={[RAYON_DU_BORD, 32]} />
        <meshStandardMaterial color="#7a2f1c" roughness={1} />
      </mesh>

      <mesh position={[0.36, hauteurDuSol(0.36, -0.22), -0.22]}>
        <dodecahedronGeometry args={[0.06, 0]} />
        <meshStandardMaterial color="#8e3b22" roughness={1} flatShading />
      </mesh>
      <mesh position={[-0.4, hauteurDuSol(-0.4, 0.2), 0.2]}>
        <dodecahedronGeometry args={[0.04, 0]} />
        <meshStandardMaterial color="#8e3b22" roughness={1} flatShading />
      </mesh>

      <mesh position={[-0.12, SOL_DU_GRAND_DOME - 0.02, -0.05]}>
        <sphereGeometry args={[0.24, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#f4f2ee" roughness={0.4} />
      </mesh>
      <mesh position={[0.24, SOL_DU_PETIT_DOME - 0.02, -0.05]}>
        <sphereGeometry args={[0.13, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#f4f2ee" roughness={0.4} />
      </mesh>
      <mesh position={[0.06, SOL_DU_PETIT_DOME + 0.03, -0.05]} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.05, 0.05, 0.36, 12]} />
        <meshStandardMaterial color="#e2dfd8" roughness={0.5} />
      </mesh>
      <mesh position={[-0.12, SOL_DU_GRAND_DOME + 0.04, 0.18]}>
        <boxGeometry args={[0.08, 0.1, 0.02]} />
        <meshBasicMaterial color="#ffd68a" toneMapped={false} />
      </mesh>

      <group position={[0.3, SOL_DU_DRAPEAU, 0.25]}>
        <mesh position={[0, 0.16, 0]}>
          <cylinderGeometry args={[0.008, 0.008, 0.32, 6]} />
          <meshStandardMaterial color="#d6d8db" metalness={0.6} roughness={0.3} />
        </mesh>
        <mesh position={[0.07, 0.27, 0]}>
          <boxGeometry args={[0.14, 0.09, 0.005]} />
          <meshStandardMaterial color="#3d7bd9" roughness={0.6} />
        </mesh>
      </group>

      <group position={[0.1, SOL_DE_L_ASTRONAUTE, 0.32]} rotation-y={0.6}>
        <mesh position={[0, 0.08, 0]}>
          <capsuleGeometry args={[0.04, 0.07, 4, 8]} />
          <meshStandardMaterial color="#f7f7f5" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.19, 0]}>
          <sphereGeometry args={[0.04, 12, 10]} />
          <meshStandardMaterial color="#f7f7f5" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.19, 0.018]}>
          <sphereGeometry args={[0.03, 12, 10]} />
          <meshStandardMaterial color="#e0a83a" metalness={0.8} roughness={0.2} />
        </mesh>
      </group>

      <mesh position={[-0.35, 0.5, -0.25]}>
        <sphereGeometry args={[0.07, 16, 12]} />
        <meshBasicMaterial color="#7fb8ff" toneMapped={false} />
      </mesh>
    </group>
  )
}

function surLeGlobe(x: number, y: number, z: number): Vecteur {
  const longueur = Math.hypot(x, y, z)
  return [(x / longueur) * 0.3, (y / longueur) * 0.3, (z / longueur) * 0.3]
}

const CONTINENTS = [
  { position: surLeGlobe(0.7, 0.4, 0.6), rayon: 0.17, couleur: '#5ea25a' },
  { position: surLeGlobe(-0.8, 0.1, 0.4), rayon: 0.15, couleur: '#6fae5c' },
  { position: surLeGlobe(0.1, -0.3, -0.9), rayon: 0.16, couleur: '#d4bb78' },
  { position: surLeGlobe(-0.4, 0.5, -0.7), rayon: 0.14, couleur: '#5ea25a' },
]

export function Globe() {
  const terre = useRotationLente(0.25)
  const jumeau = useRef<Mesh>(null)
  const eau = useRef<Mesh>(null)

  useFrame(({ clock }, delta) => {
    if (jumeau.current) {
      jumeau.current.rotation.y -= delta * 0.12
    }
    if (eau.current) {
      eau.current.position.y = -0.05 + Math.sin(clock.getElapsedTime() * 0.5) * 0.12
    }
  })

  return (
    <group>
      <group ref={terre}>
        <mesh castShadow>
          <sphereGeometry args={[0.42, 32, 24]} />
          <meshStandardMaterial color="#2f6fb5" roughness={0.45} />
        </mesh>
        {CONTINENTS.map(({ position, rayon, couleur }, index) => (
          <mesh key={index} position={position}>
            <sphereGeometry args={[rayon, 16, 12]} />
            <meshStandardMaterial color={couleur} roughness={0.8} />
          </mesh>
        ))}
        <mesh position={[0, 0.32, 0]}>
          <sphereGeometry args={[0.13, 16, 12]} />
          <meshStandardMaterial color="#f4f7fa" roughness={0.6} />
        </mesh>
        <mesh position={[0, -0.32, 0]}>
          <sphereGeometry args={[0.12, 16, 12]} />
          <meshStandardMaterial color="#f4f7fa" roughness={0.6} />
        </mesh>
      </group>

      <mesh ref={jumeau}>
        <icosahedronGeometry args={[0.58, 2]} />
        <meshBasicMaterial color="#7fe0ff" wireframe transparent opacity={0.55} toneMapped={false} />
      </mesh>

      <mesh ref={eau}>
        <cylinderGeometry args={[0.52, 0.52, 0.1, 32, 1, true]} />
        <meshBasicMaterial
          color="#3aa0ff"
          transparent
          opacity={0.3}
          side={DoubleSide}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </group>
  )
}

const PANNEAUX_SOLAIRES = [-0.5, -0.24, 0.24, 0.5]

export function SatelliteSolaire() {
  const objet = useRotationLente(0.2)
  const satellite = useRef<Group>(null)
  const matiereDuRayon = useRef<MeshBasicMaterial>(null)

  useFrame(({ clock }) => {
    const temps = clock.getElapsedTime()
    if (satellite.current) {
      satellite.current.rotation.z = Math.sin(temps * 0.7) * 0.04
    }
    if (matiereDuRayon.current) {
      matiereDuRayon.current.opacity = 0.22 + Math.sin(temps * 3) * 0.08
    }
  })

  return (
    <group ref={objet}>
      <group ref={satellite} position={[0, 0.45, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.2, 0.16, 0.2]} />
          <meshStandardMaterial color="#d9a441" metalness={0.7} roughness={0.35} />
        </mesh>
        <mesh rotation-z={Math.PI / 2}>
          <cylinderGeometry args={[0.012, 0.012, 1.2, 6]} />
          <meshStandardMaterial color="#c9ced4" metalness={0.7} roughness={0.3} />
        </mesh>
        {PANNEAUX_SOLAIRES.map((x) => (
          <mesh key={x} position={[x, 0, 0]}>
            <boxGeometry args={[0.24, 0.012, 0.3]} />
            <meshStandardMaterial color="#1f3f7a" metalness={0.6} roughness={0.3} emissive="#10306a" emissiveIntensity={0.3} />
          </mesh>
        ))}
        <mesh position={[0, -0.12, 0]}>
          <cylinderGeometry args={[0.04, 0.08, 0.08, 16]} />
          <meshStandardMaterial color="#c9ced4" metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[0, -0.165, 0]}>
          <cylinderGeometry args={[0.07, 0.07, 0.01, 16]} />
          <meshBasicMaterial color="#ffe39a" toneMapped={false} />
        </mesh>
      </group>

      <mesh position={[0, -0.085, 0]}>
        <cylinderGeometry args={[0.05, 0.15, 0.73, 16, 1, true]} />
        <meshBasicMaterial
          ref={matiereDuRayon}
          color="#ffd36e"
          transparent
          opacity={0.25}
          side={DoubleSide}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      <mesh position={[0, -0.28, 0]}>
        <sphereGeometry args={[0.22, 20, 8, 0, Math.PI * 2, Math.PI - 0.9, 0.9]} />
        <meshStandardMaterial color="#e8eaec" metalness={0.4} roughness={0.35} side={DoubleSide} />
      </mesh>
      <mesh position={[0, -0.43, 0]}>
        <sphereGeometry args={[0.035, 12, 10]} />
        <meshBasicMaterial color="#fff1c2" toneMapped={false} />
      </mesh>
      <mesh position={[0, -0.56, 0]}>
        <cylinderGeometry args={[0.025, 0.035, 0.12, 8]} />
        <meshStandardMaterial color="#9aa1a8" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0, -0.64, 0]}>
        <cylinderGeometry args={[0.16, 0.18, 0.04, 24]} />
        <meshStandardMaterial color="#8f969c" metalness={0.5} roughness={0.5} />
      </mesh>
    </group>
  )
}
