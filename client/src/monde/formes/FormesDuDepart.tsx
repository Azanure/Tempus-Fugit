import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { Color } from 'three'
import type { Group, Mesh, MeshBasicMaterial, MeshStandardMaterial } from 'three'
import { useRotationLente } from './outils'

const FOND_DE_L_EAU = -0.6

export function MaisonAmphibie() {
  const eau = useRef<Mesh>(null)
  const maison = useRef<Group>(null)

  useFrame(({ clock }) => {
    const niveau = 0.3 + (Math.sin(clock.getElapsedTime() * 0.6) + 1) * 0.12
    if (eau.current) {
      eau.current.scale.y = niveau
      eau.current.position.y = FOND_DE_L_EAU + niveau / 2
    }
    if (maison.current) {
      maison.current.position.y = FOND_DE_L_EAU + niveau
    }
  })

  const poteaux = [
    [-0.46, -0.46],
    [0.46, 0.46],
  ]

  return (
    <group rotation-y={-0.5}>
      <mesh position={[0, FOND_DE_L_EAU - 0.04, 0]}>
        <boxGeometry args={[1.25, 0.08, 1.25]} />
        <meshStandardMaterial color="#cbbf9f" roughness={0.9} />
      </mesh>

      <mesh ref={eau}>
        <boxGeometry args={[1.2, 1, 1.2]} />
        <meshStandardMaterial color="#4fa3d1" transparent opacity={0.4} roughness={0.1} depthWrite={false} />
      </mesh>

      {poteaux.map(([x, z], index) => (
        <mesh key={index} position={[x, -0.05, z]}>
          <cylinderGeometry args={[0.025, 0.025, 1.1, 8]} />
          <meshStandardMaterial color="#6d6a64" metalness={0.6} roughness={0.4} />
        </mesh>
      ))}

      <group ref={maison}>
        <mesh position={[0, 0.02, 0]}>
          <boxGeometry args={[0.8, 0.12, 0.8]} />
          <meshStandardMaterial color="#9c7a54" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.28, 0]} castShadow>
          <boxGeometry args={[0.5, 0.4, 0.45]} />
          <meshStandardMaterial color="#f4f1ea" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.63, 0]} rotation-y={Math.PI / 4}>
          <coneGeometry args={[0.42, 0.3, 4]} />
          <meshStandardMaterial color="#3c4a5a" roughness={0.5} />
        </mesh>
        <mesh position={[0.12, 0.18, 0.226]}>
          <boxGeometry args={[0.1, 0.2, 0.01]} />
          <meshStandardMaterial color="#7a5a3c" />
        </mesh>
        <mesh position={[-0.12, 0.32, 0.226]}>
          <boxGeometry args={[0.12, 0.1, 0.01]} />
          <meshBasicMaterial color="#ffd27a" toneMapped={false} />
        </mesh>
        <mesh position={[0.251, 0.32, 0]}>
          <boxGeometry args={[0.01, 0.1, 0.12]} />
          <meshBasicMaterial color="#ffd27a" toneMapped={false} />
        </mesh>
      </group>
    </group>
  )
}

const ORIENTATIONS_DES_ANNEAUX: [number, number, number][] = [
  [Math.PI / 2, 0, 0],
  [Math.PI / 6, 0, Math.PI / 3],
  [-Math.PI / 6, 0, -Math.PI / 3],
]

const LIGNES_DE_TEXTE = [-0.15, 0, 0.15]

export function Traite() {
  const anneaux = useRef<Group>(null)
  const coeur = useRef<Mesh>(null)

  useFrame(({ clock }, delta) => {
    if (anneaux.current) {
      anneaux.current.rotation.y += delta * 0.4
      anneaux.current.rotation.x += delta * 0.25
    }
    if (coeur.current) {
      coeur.current.scale.setScalar(1 + Math.sin(clock.getElapsedTime() * 2) * 0.06)
    }
  })

  return (
    <group>
      <group position={[0, -0.5, 0]} rotation-x={0.5}>
        <mesh>
          <boxGeometry args={[0.95, 0.025, 0.62]} />
          <meshStandardMaterial color="#2c3e63" roughness={0.6} />
        </mesh>
        {[-1, 1].map((cote) => (
          <mesh key={cote} position={[cote * 0.225, 0.025, 0]} rotation-z={cote * 0.08}>
            <boxGeometry args={[0.44, 0.03, 0.58]} />
            <meshStandardMaterial color="#f3ecdc" roughness={0.9} />
            {LIGNES_DE_TEXTE.map((z) => (
              <mesh key={z} position={[0, 0.016, z]}>
                <boxGeometry args={[0.3, 0.005, 0.015]} />
                <meshStandardMaterial color="#9a9284" />
              </mesh>
            ))}
          </mesh>
        ))}
      </group>

      <mesh position={[0, -0.15, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 0.55, 12]} />
        <meshBasicMaterial color="#8fd8ff" transparent opacity={0.25} toneMapped={false} depthWrite={false} />
      </mesh>

      <mesh ref={coeur} position={[0, 0.15, 0]}>
        <sphereGeometry args={[0.16, 32, 32]} />
        <meshBasicMaterial color="#8fd8ff" toneMapped={false} />
      </mesh>

      <group ref={anneaux} position={[0, 0.15, 0]}>
        {ORIENTATIONS_DES_ANNEAUX.map((rotation, index) => (
          <mesh key={index} rotation={rotation}>
            <torusGeometry args={[0.34 + index * 0.04, 0.012, 8, 32]} />
            <meshStandardMaterial color="#d8b36a" metalness={0.8} roughness={0.3} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

const MITOCHONDRIES: { position: [number, number, number]; rotation: [number, number, number] }[] = [
  { position: [0.32, 0.18, 0.1], rotation: [0, 0.4, 0.6] },
  { position: [-0.3, 0.12, 0.2], rotation: [0.3, 0, -0.5] },
  { position: [-0.15, -0.3, -0.2], rotation: [0, 1.2, 0.2] },
  { position: [0.2, -0.28, 0.18], rotation: [0.6, 0.3, 0] },
  { position: [-0.05, 0.3, -0.3], rotation: [0, -0.8, 0.4] },
  { position: [0.1, -0.05, -0.38], rotation: [0.2, 0.5, 1] },
]

export function Cellule() {
  const objet = useRotationLente(0.2)
  const noyau = useRef<MeshStandardMaterial>(null)
  const membrane = useRef<MeshStandardMaterial>(null)
  const couleurs = useMemo(
    () => ({
      terne: new Color('#8d8678'),
      vive: new Color('#ff6fa8'),
    }),
    [],
  )

  useFrame(({ clock }) => {
    const eclat = (Math.sin(clock.getElapsedTime() * 0.8) + 1) / 2
    if (noyau.current) {
      noyau.current.color.lerpColors(couleurs.terne, couleurs.vive, eclat)
      noyau.current.emissive.lerpColors(couleurs.terne, couleurs.vive, eclat)
      noyau.current.emissiveIntensity = 0.2 + eclat * 0.8
    }
    if (membrane.current) {
      membrane.current.emissiveIntensity = 0.05 + eclat * 0.35
    }
  })

  return (
    <group ref={objet}>
      <mesh>
        <sphereGeometry args={[0.55, 32, 24]} />
        <meshStandardMaterial
          ref={membrane}
          color="#ffd6e4"
          emissive="#ff9cc2"
          transparent
          opacity={0.28}
          roughness={0.2}
          depthWrite={false}
        />
      </mesh>

      <mesh position={[0.06, 0.04, 0]} castShadow>
        <sphereGeometry args={[0.2, 24, 24]} />
        <meshStandardMaterial ref={noyau} roughness={0.4} />
      </mesh>

      {MITOCHONDRIES.map(({ position, rotation }, index) => (
        <mesh key={index} position={position} rotation={rotation} scale={[1.8, 0.8, 0.8]}>
          <sphereGeometry args={[0.06, 12, 12]} />
          <meshStandardMaterial color="#f2a65a" emissive="#c0612b" emissiveIntensity={0.3} />
        </mesh>
      ))}
    </group>
  )
}

const DESSUS_DU_PAS_DE_TIR = -0.62
const COURSE_DE_LA_FUSEE = 0.75

export function Fusee() {
  const objet = useRotationLente(0.15)
  const fusee = useRef<Group>(null)
  const flamme = useRef<Group>(null)
  const trainee = useRef<Mesh>(null)

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    const montee = (1 - Math.cos(t * 0.5)) / 2
    const distance = montee * COURSE_DE_LA_FUSEE

    if (fusee.current) {
      fusee.current.position.y = DESSUS_DU_PAS_DE_TIR + 0.22 + distance
    }
    if (flamme.current) {
      flamme.current.scale.y = 0.2 + montee + Math.sin(t * 25) * 0.08
    }
    if (trainee.current) {
      trainee.current.scale.y = Math.max(distance, 0.001)
      trainee.current.position.y = DESSUS_DU_PAS_DE_TIR + distance / 2
    }
  })

  return (
    <group ref={objet}>
      <mesh position={[0, DESSUS_DU_PAS_DE_TIR - 0.04, 0]}>
        <cylinderGeometry args={[0.45, 0.5, 0.08, 32]} />
        <meshStandardMaterial color="#b9b6ae" roughness={0.7} />
      </mesh>
      <mesh position={[0.25, DESSUS_DU_PAS_DE_TIR + 0.375, 0]}>
        <boxGeometry args={[0.05, 0.75, 0.05]} />
        <meshStandardMaterial color="#8f8a80" metalness={0.5} roughness={0.5} />
      </mesh>
      {[-0.3, 0.3].map((x) => (
        <mesh key={x} position={[x, DESSUS_DU_PAS_DE_TIR + 0.02, 0.3]}>
          <sphereGeometry args={[0.025, 8, 8]} />
          <meshBasicMaterial color="#ffd27a" toneMapped={false} />
        </mesh>
      ))}

      <mesh ref={trainee}>
        <cylinderGeometry args={[0.04, 0.1, 1, 12]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.25} depthWrite={false} />
      </mesh>

      <group ref={fusee}>
        <mesh castShadow>
          <cylinderGeometry args={[0.08, 0.09, 0.44, 24]} />
          <meshStandardMaterial color="#f2f2ee" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.3, 0]}>
          <coneGeometry args={[0.08, 0.16, 24]} />
          <meshStandardMaterial color="#d64545" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.08, 0.08]}>
          <sphereGeometry args={[0.03, 12, 12]} />
          <meshBasicMaterial color="#8fd8ff" toneMapped={false} />
        </mesh>
        {[0, 1, 2].map((index) => (
          <group key={index} rotation-y={(index * Math.PI * 2) / 3}>
            <mesh position={[0.11, -0.16, 0]}>
              <boxGeometry args={[0.08, 0.12, 0.012]} />
              <meshStandardMaterial color="#d64545" roughness={0.4} />
            </mesh>
          </group>
        ))}
        <group ref={flamme} position={[0, -0.22, 0]}>
          <mesh position={[0, -0.11, 0]} rotation-x={Math.PI}>
            <coneGeometry args={[0.07, 0.22, 16]} />
            <meshBasicMaterial color="#ff8a3d" toneMapped={false} />
          </mesh>
          <mesh position={[0, -0.07, 0]} rotation-x={Math.PI}>
            <coneGeometry args={[0.04, 0.14, 12]} />
            <meshBasicMaterial color="#fff1b8" toneMapped={false} />
          </mesh>
        </group>
      </group>
    </group>
  )
}

const COULEURS_DU_SPECTRE = ['#7a4cff', '#3d6fff', '#2fc6e8', '#3fd27a', '#f2e14e', '#ff9a3d', '#ff4d4d']
const RAIES_D_ABSORPTION = [-0.2, 0.17]

export function Exoplanete() {
  const orbite = useRef<Group>(null)

  useFrame((_, delta) => {
    if (orbite.current) {
      orbite.current.rotation.y += delta * 0.5
    }
  })

  return (
    <group>
      <group position={[0, 0.1, 0]}>
        <mesh>
          <sphereGeometry args={[0.32, 32, 32]} />
          <meshBasicMaterial color="#ffd27a" toneMapped={false} />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.4, 32, 32]} />
          <meshBasicMaterial color="#ffb347" transparent opacity={0.18} toneMapped={false} depthWrite={false} />
        </mesh>

        <group rotation-z={0.2}>
          <mesh rotation-x={Math.PI / 2}>
            <torusGeometry args={[0.58, 0.004, 6, 32]} />
            <meshBasicMaterial color="#c9c4b8" />
          </mesh>
          <group ref={orbite}>
            <mesh position={[0.58, 0, 0]}>
              <sphereGeometry args={[0.1, 24, 24]} />
              <meshStandardMaterial color="#3d7fd9" emissive="#1d4f99" emissiveIntensity={0.3} roughness={0.5} />
            </mesh>
            <mesh position={[0.58, 0, 0]}>
              <sphereGeometry args={[0.135, 24, 24]} />
              <meshBasicMaterial color="#9fe8ff" transparent opacity={0.3} toneMapped={false} depthWrite={false} />
            </mesh>
          </group>
        </group>
      </group>

      <group position={[0, -0.62, 0]}>
        {COULEURS_DU_SPECTRE.map((couleur, index) => (
          <mesh key={couleur} position={[(index - 3) * 0.13, 0, 0]}>
            <boxGeometry args={[0.13, 0.06, 0.02]} />
            <meshBasicMaterial color={couleur} toneMapped={false} />
          </mesh>
        ))}
        {RAIES_D_ABSORPTION.map((x) => (
          <mesh key={x} position={[x, 0, 0]}>
            <boxGeometry args={[0.012, 0.075, 0.025]} />
            <meshStandardMaterial color="#14161c" />
          </mesh>
        ))}
      </group>
    </group>
  )
}

export function CiteFlottante() {
  const objet = useRotationLente(0.2)
  const batiments = [
    { x: -0.3, z: -0.15, hauteur: 0.5 },
    { x: 0.05, z: -0.3, hauteur: 0.8 },
    { x: 0.32, z: 0.05, hauteur: 0.4 },
    { x: -0.1, z: 0.25, hauteur: 0.6 },
  ]

  return (
    <group ref={objet} position={[0, -0.3, 0]}>
      <mesh>
        <cylinderGeometry args={[0.75, 0.6, 0.12, 32]} />
        <meshStandardMaterial color="#d8d2c2" roughness={0.7} />
      </mesh>
      {batiments.map((batiment, index) => (
        <mesh key={index} position={[batiment.x, 0.06 + batiment.hauteur / 2, batiment.z]}>
          <boxGeometry args={[0.18, batiment.hauteur, 0.18]} />
          <meshStandardMaterial color="#f1ece0" emissive="#ffcf8a" emissiveIntensity={0.25} />
        </mesh>
      ))}
      <mesh position={[0.35, 0.15, -0.35]}>
        <sphereGeometry args={[0.1, 12, 12]} />
        <meshStandardMaterial color="#5f9b5a" />
      </mesh>
    </group>
  )
}

type ProprietesDuRuban = {
  x: number
  z: number
  angle: number
  longueur: number
  phase: number
  couleur: string
}

const RUBANS: ProprietesDuRuban[] = [
  { x: 0, z: 0, angle: 0, longueur: 0.4, phase: 0, couleur: '#4f8a3c' },
  { x: -0.25, z: 0.12, angle: 0.6, longueur: 0.34, phase: 1.3, couleur: '#6ea845' },
  { x: 0.24, z: 0.1, angle: -0.5, longueur: 0.36, phase: 2.1, couleur: '#3f7a52' },
  { x: -0.1, z: -0.25, angle: 1.2, longueur: 0.3, phase: 3.4, couleur: '#5c9a48' },
  { x: 0.15, z: -0.22, angle: -1, longueur: 0.32, phase: 4.2, couleur: '#7bb35a' },
]

const BAS_DES_ALGUES = -0.62

function Ruban({ x, z, angle, longueur, phase, couleur }: ProprietesDuRuban) {
  const bas = useRef<Group>(null)
  const milieu = useRef<Group>(null)
  const haut = useRef<Group>(null)

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime() * 0.9 + phase
    if (bas.current) {
      bas.current.rotation.x = Math.sin(t) * 0.08
      bas.current.rotation.z = Math.sin(t * 0.7) * 0.04
    }
    if (milieu.current) {
      milieu.current.rotation.x = Math.sin(t - 0.6) * 0.16
    }
    if (haut.current) {
      haut.current.rotation.x = Math.sin(t - 1.2) * 0.24
    }
  })

  return (
    <group position={[x, BAS_DES_ALGUES, z]} rotation-y={angle}>
      <group ref={bas}>
        <mesh position={[0, longueur / 2, 0]}>
          <boxGeometry args={[0.11, longueur, 0.012]} />
          <meshStandardMaterial color={couleur} roughness={0.6} />
        </mesh>
        <group ref={milieu} position={[0, longueur, 0]}>
          <mesh position={[0, longueur / 2, 0]}>
            <boxGeometry args={[0.09, longueur, 0.012]} />
            <meshStandardMaterial color={couleur} roughness={0.6} />
          </mesh>
          <group ref={haut} position={[0, longueur, 0]}>
            <mesh position={[0, longueur / 2, 0]}>
              <boxGeometry args={[0.06, longueur, 0.012]} />
              <meshStandardMaterial color={couleur} emissive="#2fae86" emissiveIntensity={0.6} roughness={0.6} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  )
}

export function Algues() {
  const objet = useRotationLente(0.1)

  return (
    <group ref={objet}>
      <mesh position={[0, BAS_DES_ALGUES - 0.04, 0]} castShadow>
        <cylinderGeometry args={[0.48, 0.52, 0.08, 32]} />
        <meshStandardMaterial color="#3b4a52" roughness={0.9} />
      </mesh>
      <mesh position={[0.3, BAS_DES_ALGUES + 0.02, 0.25]} scale={[1, 0.6, 1]}>
        <sphereGeometry args={[0.08, 12, 12]} />
        <meshStandardMaterial color="#5d6a70" roughness={0.9} />
      </mesh>
      <mesh position={[-0.32, BAS_DES_ALGUES + 0.02, -0.12]} scale={[1, 0.5, 0.8]}>
        <sphereGeometry args={[0.1, 12, 12]} />
        <meshStandardMaterial color="#5d6a70" roughness={0.9} />
      </mesh>
      {RUBANS.map((ruban, index) => (
        <Ruban key={index} {...ruban} />
      ))}
    </group>
  )
}

const COULEURS_DES_DRAPEAUX = ['#d64545', '#3d6fd9', '#f2c14e', '#2f9e6b', '#8a5cc7', '#f28c3a']
const RAYON_DU_GLOBE = 0.17

export function Pacte() {
  const objet = useRotationLente(0.15)
  const maree = useRef<Group>(null)

  useFrame(({ clock }) => {
    if (maree.current) {
      const hauteur = Math.sin(clock.getElapsedTime() * 0.8) * 0.12
      const resserrement = Math.sqrt(RAYON_DU_GLOBE ** 2 - hauteur ** 2) / RAYON_DU_GLOBE
      maree.current.position.y = hauteur
      maree.current.scale.set(resserrement, 1, resserrement)
    }
  })

  return (
    <group ref={objet}>
      <mesh position={[0, -0.345, 0]} castShadow>
        <cylinderGeometry args={[0.5, 0.5, 0.05, 32]} />
        <meshStandardMaterial color="#e9e3d6" roughness={0.5} />
      </mesh>
      <mesh position={[0, -0.51, 0]}>
        <cylinderGeometry args={[0.05, 0.07, 0.28, 12]} />
        <meshStandardMaterial color="#a39c8e" roughness={0.5} />
      </mesh>
      <mesh position={[0, -0.665, 0]}>
        <cylinderGeometry args={[0.22, 0.24, 0.03, 24]} />
        <meshStandardMaterial color="#a39c8e" roughness={0.5} />
      </mesh>

      {COULEURS_DES_DRAPEAUX.map((couleur, index) => (
        <group key={couleur} rotation-y={(index * Math.PI * 2) / COULEURS_DES_DRAPEAUX.length}>
          <mesh position={[0.42, -0.095, 0]}>
            <cylinderGeometry args={[0.008, 0.008, 0.45, 6]} />
            <meshStandardMaterial color="#6d6a64" metalness={0.6} roughness={0.4} />
          </mesh>
          <mesh position={[0.42, 0.08, 0.072]}>
            <boxGeometry args={[0.006, 0.08, 0.13]} />
            <meshStandardMaterial color={couleur} roughness={0.7} />
          </mesh>
        </group>
      ))}

      <group position={[0, -0.13, 0]}>
        <mesh>
          <sphereGeometry args={[RAYON_DU_GLOBE, 32, 24]} />
          <meshStandardMaterial
            color="#3f8fd0"
            emissive="#1d5f99"
            emissiveIntensity={0.4}
            transparent
            opacity={0.75}
            roughness={0.1}
          />
        </mesh>
        <group ref={maree}>
          <mesh rotation-x={Math.PI / 2}>
            <torusGeometry args={[RAYON_DU_GLOBE + 0.02, 0.012, 8, 32]} />
            <meshBasicMaterial color="#bff2ff" toneMapped={false} />
          </mesh>
        </group>
      </group>

      <mesh position={[0, -0.317, 0.27]} rotation-y={0.2}>
        <boxGeometry args={[0.2, 0.006, 0.14]} />
        <meshStandardMaterial color="#f3ecdc" roughness={0.9} />
        <mesh position={[0.05, 0.008, 0.02]}>
          <cylinderGeometry args={[0.035, 0.035, 0.015, 16]} />
          <meshStandardMaterial color="#b3262e" roughness={0.5} />
        </mesh>
      </mesh>
    </group>
  )
}

const FRAGMENTS_DE_MEMOIRE: { position: [number, number, number]; rotation: [number, number, number] }[] = [
  { position: [0.5, -0.3, 0], rotation: [0.4, 0.2, 0.7] },
  { position: [-0.3, 0.1, 0.4], rotation: [0.9, 0.5, 0] },
  { position: [-0.2, 0.45, -0.45], rotation: [0.2, 1.1, 0.4] },
]

export function Archive() {
  const oeil = useRef<Mesh>(null)
  const anneau = useRef<Mesh>(null)
  const lueur = useRef<MeshBasicMaterial>(null)
  const fragments = useRef<Group>(null)

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime()
    if (anneau.current) {
      anneau.current.position.y = Math.sin(t * 0.35) * 0.5
    }
    if (lueur.current) {
      lueur.current.opacity = 0.35 + (Math.sin(t * 1.5) + 1) * 0.3
    }
    if (oeil.current) {
      const cycle = t % 7
      oeil.current.scale.y = cycle < 0.2 ? Math.abs(Math.cos((cycle / 0.2) * Math.PI)) : 1
      oeil.current.position.x = Math.sin(t * 0.3) * 0.03
    }
    if (fragments.current) {
      fragments.current.rotation.y += delta * 0.12
    }
  })

  return (
    <group>
      <mesh position={[0, -0.625, 0]}>
        <boxGeometry args={[0.5, 0.05, 0.22]} />
        <meshStandardMaterial color="#1a1b20" roughness={0.3} />
      </mesh>
      <mesh castShadow>
        <boxGeometry args={[0.36, 1.2, 0.12]} />
        <meshStandardMaterial color="#101116" metalness={0.7} roughness={0.12} />
      </mesh>

      <group position={[0, 0.28, 0.061]}>
        <mesh ref={oeil}>
          <sphereGeometry args={[0.04, 16, 16]} />
          <meshBasicMaterial color="#e8f7ff" toneMapped={false} />
        </mesh>
        <mesh>
          <torusGeometry args={[0.07, 0.006, 8, 32]} />
          <meshBasicMaterial color="#4fb8d8" toneMapped={false} />
        </mesh>
      </group>
      <mesh position={[0, -0.18, 0.061]}>
        <boxGeometry args={[0.006, 0.7, 0.004]} />
        <meshBasicMaterial color="#1e3a44" />
      </mesh>

      <mesh ref={anneau} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.3, 0.006, 6, 32]} />
        <meshBasicMaterial ref={lueur} color="#9fe8ff" transparent toneMapped={false} depthWrite={false} />
      </mesh>

      <group ref={fragments}>
        {FRAGMENTS_DE_MEMOIRE.map(({ position, rotation }, index) => (
          <mesh key={index} position={position} rotation={rotation}>
            <boxGeometry args={[0.05, 0.05, 0.05]} />
            <meshStandardMaterial color="#16171c" emissive="#4fb8d8" emissiveIntensity={0.25} />
          </mesh>
        ))}
      </group>
    </group>
  )
}
