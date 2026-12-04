import { RoundedBox } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import {
  CatmullRomCurve3,
  Color,
  DoubleSide,
  QuadraticBezierCurve3,
  Vector3,
  type Group,
  type Mesh,
  type MeshBasicMaterial,
} from 'three'
import { useRotationLente } from './outils'

export function Fusion() {
  const coeur = useRef<Mesh>(null)
  useFrame(({ clock }) => {
    if (coeur.current) {
      coeur.current.scale.setScalar(1 + Math.sin(clock.getElapsedTime() * 3) * 0.08)
    }
  })

  return (
    <group rotation-x={0.4}>
      <mesh rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.6, 0.18, 20, 48]} />
        <meshStandardMaterial color="#9aa4b0" metalness={0.9} roughness={0.25} />
      </mesh>
      <mesh ref={coeur}>
        <sphereGeometry args={[0.28, 32, 32]} />
        <meshBasicMaterial color="#ffe08a" toneMapped={false} />
      </mesh>
    </group>
  )
}

const COULEUR_DU_CACHALOT = '#5b6778'

export function Cachalot() {
  const queue = useRef<Group>(null)
  const ondes = useRef<Mesh[]>([])

  useFrame(({ clock }) => {
    const temps = clock.getElapsedTime()
    if (queue.current) {
      queue.current.rotation.z = Math.sin(temps * 1.5) * 0.15
    }
    for (let i = 0; i < ondes.current.length; i++) {
      const onde = ondes.current[i]
      const avancee = (temps * 0.5 + i / 3) % 1
      onde.position.x = 0.62 + avancee * 0.35
      onde.scale.setScalar(0.4 + avancee * 0.8)
      const matiere = onde.material as MeshBasicMaterial
      matiere.opacity = 1 - avancee
    }
  })

  return (
    <group position-x={-0.1} rotation={[0.15, 0.35, 0]} scale={0.75}>
      <RoundedBox args={[0.55, 0.4, 0.38]} radius={0.1} smoothness={3} position={[0.32, 0.02, 0]} castShadow>
        <meshStandardMaterial color={COULEUR_DU_CACHALOT} roughness={0.6} />
      </RoundedBox>

      <mesh position={[-0.28, 0, 0]} rotation-z={-Math.PI / 2}>
        <cylinderGeometry args={[0.18, 0.05, 0.7, 16]} />
        <meshStandardMaterial color={COULEUR_DU_CACHALOT} roughness={0.6} />
      </mesh>

      <mesh position={[0.3, -0.2, 0]}>
        <boxGeometry args={[0.4, 0.05, 0.12]} />
        <meshStandardMaterial color="#c9ced6" roughness={0.6} />
      </mesh>

      <mesh position={[0.18, -0.03, 0.19]}>
        <sphereGeometry args={[0.025, 8, 8]} />
        <meshStandardMaterial color="#1c2026" />
      </mesh>
      <mesh position={[0.18, -0.03, -0.19]}>
        <sphereGeometry args={[0.025, 8, 8]} />
        <meshStandardMaterial color="#1c2026" />
      </mesh>

      <group ref={queue} position={[-0.63, 0, 0]}>
        <mesh position={[-0.06, 0, 0.09]} rotation-y={0.5}>
          <boxGeometry args={[0.2, 0.025, 0.12]} />
          <meshStandardMaterial color={COULEUR_DU_CACHALOT} roughness={0.6} />
        </mesh>
        <mesh position={[-0.06, 0, -0.09]} rotation-y={-0.5}>
          <boxGeometry args={[0.2, 0.025, 0.12]} />
          <meshStandardMaterial color={COULEUR_DU_CACHALOT} roughness={0.6} />
        </mesh>
      </group>

      {[0, 1, 2].map((index) => (
        <mesh
          key={index}
          ref={(objet) => {
            if (objet) ondes.current[index] = objet
          }}
          position={[0.62, 0.05, 0]}
          rotation-y={Math.PI / 2}
        >
          <torusGeometry args={[0.18, 0.012, 8, 32]} />
          <meshBasicMaterial color="#7fdcff" transparent depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}

export function Helice() {
  const objet = useRotationLente(0.6)

  const maillons = useMemo(() => {
    const liste = []
    for (let i = 0; i < 22; i++) {
      const hauteur = (i - 11) * 0.09
      const angle = i * 0.55
      liste.push({ hauteur, angle })
    }
    return liste
  }, [])

  return (
    <group ref={objet}>
      {maillons.map(({ hauteur, angle }, index) => (
        <group key={index} position={[0, hauteur, 0]} rotation-y={angle}>
          <mesh position={[0.35, 0, 0]}>
            <sphereGeometry args={[0.06, 12, 12]} />
            <meshStandardMaterial color="#7ef0c4" emissive="#2fae86" emissiveIntensity={0.8} />
          </mesh>
          <mesh position={[-0.35, 0, 0]}>
            <sphereGeometry args={[0.06, 12, 12]} />
            <meshStandardMaterial color="#ff9fd0" emissive="#c2457f" emissiveIntensity={0.8} />
          </mesh>
          {index % 2 === 0 && (
            <mesh rotation-z={Math.PI / 2}>
              <cylinderGeometry args={[0.015, 0.015, 0.7, 6]} />
              <meshStandardMaterial color="#f3e9d2" emissive="#8a7a5a" emissiveIntensity={0.4} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  )
}

const LOBES_DU_CERVEAU = [
  { x: 0.17, y: 0.08, z: 0.1, rayon: 0.24 },
  { x: 0.18, y: 0.12, z: -0.14, rayon: 0.22 },
  { x: 0.15, y: -0.08, z: -0.02, rayon: 0.22 },
]

export function Cerveau() {
  const signaux = useRef<Mesh[]>([])
  const points = useRef<Mesh[]>([])

  const trajet = useMemo(
    () => new QuadraticBezierCurve3(new Vector3(-0.03, 0.17, 0.05), new Vector3(0.08, 0.48, 0.08), new Vector3(0.2, 0.27, 0)),
    [],
  )

  useFrame(({ clock }) => {
    const temps = clock.getElapsedTime()
    for (let i = 0; i < signaux.current.length; i++) {
      const signal = signaux.current[i]
      const avancee = (temps * 0.6 + i / 3) % 1
      trajet.getPoint(avancee, signal.position)
      signal.scale.setScalar(0.5 + Math.sin(avancee * Math.PI) * 0.7)
    }
    for (let i = 0; i < points.current.length; i++) {
      const eclat = Math.max(0, Math.sin(temps * 4 - i * 0.8))
      points.current[i].scale.setScalar(0.7 + eclat * 0.5)
    }
  })

  return (
    <group position-y={-0.1}>
      <group position={[-0.2, -0.15, 0]}>
        {[-1, 1].map((cote) =>
          LOBES_DU_CERVEAU.map((lobe, index) => (
            <mesh
              key={`${cote}-${index}`}
              position={[cote * lobe.x, lobe.y, lobe.z]}
              scale={[0.8, 0.85, 1.1]}
              castShadow={cote === 1 && index === 0}
            >
              <sphereGeometry args={[lobe.rayon, 24, 16]} />
              <meshStandardMaterial color="#efaab8" roughness={0.75} />
            </mesh>
          )),
        )}

        <mesh position={[0, -0.17, -0.22]} scale={[1.4, 0.7, 1]}>
          <sphereGeometry args={[0.13, 16, 12]} />
          <meshStandardMaterial color="#d98a9c" roughness={0.75} />
        </mesh>

        <group position={[0.17, 0.29, 0.05]} rotation-z={-0.3}>
          <mesh>
            <boxGeometry args={[0.1, 0.02, 0.1]} />
            <meshStandardMaterial color="#4a4f57" metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh position-y={0.01}>
            <boxGeometry args={[0.04, 0.012, 0.04]} />
            <meshBasicMaterial color="#4fd1ff" toneMapped={false} />
          </mesh>
        </group>
      </group>

      {[0, 1, 2].map((index) => (
        <mesh
          key={index}
          ref={(objet) => {
            if (objet) signaux.current[index] = objet
          }}
        >
          <sphereGeometry args={[0.03, 12, 12]} />
          <meshBasicMaterial color="#4fd1ff" toneMapped={false} />
        </mesh>
      ))}

      <group position={[0.38, 0.48, 0]}>
        <mesh rotation-x={Math.PI / 2} scale={[1.25, 1, 1]}>
          <cylinderGeometry args={[0.17, 0.17, 0.06, 32]} />
          <meshStandardMaterial color="#f5f7fa" emissive="#bfe8ff" emissiveIntensity={0.3} />
        </mesh>
        <mesh position={[-0.14, -0.15, 0]} rotation-z={2.6} scale-z={0.5}>
          <coneGeometry args={[0.06, 0.14, 12]} />
          <meshStandardMaterial color="#f5f7fa" emissive="#bfe8ff" emissiveIntensity={0.3} />
        </mesh>
        {[-0.1, 0, 0.1].map((x, index) => (
          <mesh
            key={x}
            ref={(objet) => {
              if (objet) points.current[index] = objet
            }}
            position={[x, 0, 0.035]}
          >
            <sphereGeometry args={[0.025, 12, 12]} />
            <meshBasicMaterial color="#4fd1ff" toneMapped={false} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

const OUVERTURE_DES_BRAS = 0.33
const RAYON_DE_LA_PORTE = 0.55

function PorteDuBarrage({ cote }: { cote: number }) {
  const pivot = useRef<Group>(null)

  useFrame(({ clock }) => {
    if (pivot.current) {
      pivot.current.rotation.y = 0.7 * (1 + Math.cos(clock.getElapsedTime() * 0.4))
    }
  })

  return (
    <group position={[cote * 0.6, 0.1, -0.15]} scale-x={cote}>
      <mesh>
        <sphereGeometry args={[0.05, 16, 12]} />
        <meshStandardMaterial color="#9aa4b0" metalness={0.8} roughness={0.3} />
      </mesh>
      <group ref={pivot}>
        {[-OUVERTURE_DES_BRAS, OUVERTURE_DES_BRAS].map((angle) => (
          <group key={angle} rotation-y={angle}>
            <mesh position={[-RAYON_DE_LA_PORTE / 2, 0.06, 0]}>
              <boxGeometry args={[RAYON_DE_LA_PORTE, 0.025, 0.025]} />
              <meshStandardMaterial color="#e0773a" roughness={0.5} />
            </mesh>
          </group>
        ))}
        <mesh position-y={0.02}>
          <cylinderGeometry
            args={[
              RAYON_DE_LA_PORTE,
              RAYON_DE_LA_PORTE,
              0.2,
              12,
              1,
              true,
              -Math.PI / 2 - OUVERTURE_DES_BRAS,
              2 * OUVERTURE_DES_BRAS,
            ]}
          />
          <meshStandardMaterial color="#f2efe8" roughness={0.5} side={DoubleSide} />
        </mesh>
      </group>
    </group>
  )
}

export function Barrage() {
  const mer = useRef<Mesh>(null)

  useFrame(({ clock }) => {
    if (mer.current) {
      mer.current.position.y = 0.01 + Math.sin(clock.getElapsedTime() * 1.2) * 0.015
    }
  })

  return (
    <group position-y={-0.1} rotation-x={0.55}>
      <mesh ref={mer} position={[0, 0.01, -0.3]}>
        <boxGeometry args={[1.1, 0.06, 0.3]} />
        <meshStandardMaterial color="#2f6f9f" roughness={0.3} />
      </mesh>
      <mesh position={[0, -0.005, 0.15]}>
        <boxGeometry args={[1.1, 0.05, 0.6]} />
        <meshStandardMaterial color="#6fb3d9" roughness={0.3} />
      </mesh>

      <mesh position={[-0.65, 0.05, 0]} castShadow>
        <boxGeometry args={[0.2, 0.16, 0.9]} />
        <meshStandardMaterial color="#cfc8bb" roughness={0.8} />
      </mesh>
      <mesh position={[0.65, 0.05, 0]}>
        <boxGeometry args={[0.2, 0.16, 0.9]} />
        <meshStandardMaterial color="#cfc8bb" roughness={0.8} />
      </mesh>

      <PorteDuBarrage cote={1} />
      <PorteDuBarrage cote={-1} />
    </group>
  )
}

const GOUTTES_DE_PLUIE = [
  { x: -0.2, z: 0.05, decalage: 0 },
  { x: -0.08, z: -0.12, decalage: 0.35 },
  { x: 0.05, z: 0.15, decalage: 0.7 },
  { x: 0.15, z: -0.05, decalage: 0.2 },
  { x: 0.24, z: 0.08, decalage: 0.55 },
  { x: -0.14, z: 0.2, decalage: 0.85 },
]

const CONTINENTS = [
  { latitude: 0.5, longitude: 0.3, taille: 0.15 },
  { latitude: -0.3, longitude: 2.2, taille: 0.13 },
  { latitude: 0.2, longitude: 4.1, taille: 0.17 },
]

export function Meteo() {
  const cyclone = useRotationLente(1.2)
  const globe = useRotationLente(0.25)
  const gouttes = useRef<Mesh[]>([])

  const bras = useMemo(
    () =>
      [0, Math.PI].map((depart) => {
        const points = []
        for (let i = 0; i <= 12; i++) {
          const avancee = i / 12
          const angle = depart + avancee * Math.PI * 1.6
          const rayon = 0.07 + avancee * 0.38
          points.push(new Vector3(Math.cos(angle) * rayon, -avancee * 0.05, Math.sin(angle) * rayon))
        }
        return new CatmullRomCurve3(points)
      }),
    [],
  )

  useFrame(({ clock }) => {
    const temps = clock.getElapsedTime()
    for (let i = 0; i < gouttes.current.length; i++) {
      const avancee = (temps * 0.7 + GOUTTES_DE_PLUIE[i].decalage) % 1
      gouttes.current[i].position.y = 0.3 - avancee * 0.28
    }
  })

  return (
    <group>
      <group ref={globe} position-y={-0.32}>
        <mesh castShadow>
          <sphereGeometry args={[0.34, 32, 24]} />
          <meshStandardMaterial color="#3a78b5" roughness={0.6} />
        </mesh>
        {CONTINENTS.map((continent) => (
          <group key={continent.longitude} rotation={[-continent.latitude, continent.longitude, 0]}>
            <mesh position-z={0.33} scale={[1, 1, 0.35]}>
              <sphereGeometry args={[continent.taille, 16, 12]} />
              <meshStandardMaterial color="#6fbf73" roughness={0.8} />
            </mesh>
          </group>
        ))}
      </group>

      {GOUTTES_DE_PLUIE.map((goutte, index) => (
        <mesh
          key={index}
          ref={(objet) => {
            if (objet) gouttes.current[index] = objet
          }}
          position={[goutte.x, 0.3, goutte.z]}
          scale-y={1.8}
        >
          <sphereGeometry args={[0.022, 8, 8]} />
          <meshBasicMaterial color="#7fc8ff" toneMapped={false} />
        </mesh>
      ))}

      <group position-y={0.38} rotation-x={0.35}>
        <group ref={cyclone}>
          {bras.map((courbe, index) => (
            <mesh key={index}>
              <tubeGeometry args={[courbe, 32, 0.03, 6, false]} />
              <meshStandardMaterial color="#f4f8fb" emissive="#9fc9e8" emissiveIntensity={0.3} roughness={0.9} />
            </mesh>
          ))}
          <mesh>
            <sphereGeometry args={[0.05, 16, 12]} />
            <meshBasicMaterial color="#8fd8ff" toneMapped={false} />
          </mesh>
        </group>
      </group>
    </group>
  )
}

const POSITIONS_DES_ARBRES = [-0.5, -0.3, -0.1, 0.1, 0.3, 0.5]

export function Arbres() {
  const arbres = useRef<Group[]>([])

  useFrame(({ clock }) => {
    const temps = clock.getElapsedTime()
    for (let i = 0; i < arbres.current.length; i++) {
      const arbre = arbres.current[i]
      arbre.scale.y = 0.9 + Math.sin(temps * 0.8 - i * 0.6) * 0.1
      arbre.rotation.z = Math.sin(temps * 1.3 + i) * 0.05
    }
  })

  return (
    <group position-y={-0.2} rotation-x={0.45}>
      <mesh position={[0, 0, -0.15]} castShadow>
        <boxGeometry args={[1.3, 0.05, 0.3]} />
        <meshStandardMaterial color="#e3c48e" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0, 0.15]}>
        <boxGeometry args={[1.3, 0.05, 0.3]} />
        <meshStandardMaterial color="#b8c47a" roughness={0.9} />
      </mesh>

      <mesh position={[-0.35, 0.02, -0.22]} scale={[1.6, 0.45, 0.8]}>
        <sphereGeometry args={[0.16, 16, 12]} />
        <meshStandardMaterial color="#d9b57a" roughness={0.9} />
      </mesh>
      <mesh position={[0.3, 0.02, -0.24]} scale={[1.6, 0.45, 0.8]}>
        <sphereGeometry args={[0.16, 16, 12]} />
        <meshStandardMaterial color="#d9b57a" roughness={0.9} />
      </mesh>

      {POSITIONS_DES_ARBRES.map((x, index) => (
        <group
          key={x}
          ref={(objet) => {
            if (objet) arbres.current[index] = objet
          }}
          position={[x, 0.025, 0]}
        >
          <mesh position-y={0.1}>
            <cylinderGeometry args={[0.018, 0.026, 0.2, 6]} />
            <meshStandardMaterial color="#8a6a48" roughness={0.9} />
          </mesh>
          {index % 2 === 0 ? (
            <mesh position-y={0.32}>
              <coneGeometry args={[0.1, 0.28, 10]} />
              <meshStandardMaterial color="#3f8f4a" roughness={0.8} />
            </mesh>
          ) : (
            <mesh position-y={0.28} scale={[1, 1.15, 1]}>
              <sphereGeometry args={[0.1, 16, 12]} />
              <meshStandardMaterial color="#5aa857" roughness={0.8} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  )
}

const HAUTEUR_DE_L_EAU_DU_VERRE = 0.26

export function Dessalement() {
  const gouttes = useRef<Mesh[]>([])
  const eau = useRef<Mesh>(null)

  useFrame(({ clock }) => {
    const temps = clock.getElapsedTime()
    for (let i = 0; i < gouttes.current.length; i++) {
      const avancee = (temps * 0.8 + i / 3) % 1
      gouttes.current[i].position.y = 0.14 - avancee * 0.46
    }
    if (eau.current) {
      const niveau = 0.55 + Math.sin(temps * 0.3) * 0.3
      eau.current.scale.y = niveau
      eau.current.position.y = (niveau * HAUTEUR_DE_L_EAU_DU_VERRE) / 2
    }
  })

  return (
    <group>
      <mesh position={[-0.42, 0.6, 0]}>
        <sphereGeometry args={[0.09, 24, 16]} />
        <meshBasicMaterial color="#ffd36b" toneMapped={false} />
      </mesh>

      <group position={[0.08, 0.27, 0]} rotation-z={-0.3}>
        <mesh castShadow>
          <boxGeometry args={[0.72, 0.03, 0.46]} />
          <meshStandardMaterial color="#c9ccd1" metalness={0.7} roughness={0.35} />
        </mesh>
        <mesh position-y={0.02}>
          <boxGeometry args={[0.68, 0.012, 0.42]} />
          <meshStandardMaterial color="#1d3f8f" emissive="#0d2a6b" emissiveIntensity={0.3} metalness={0.6} roughness={0.25} />
        </mesh>
        {[-0.113, 0.113].map((x) => (
          <mesh key={x} position={[x, 0.024, 0]}>
            <boxGeometry args={[0.006, 0.014, 0.42]} />
            <meshBasicMaterial color="#8fc4ff" toneMapped={false} />
          </mesh>
        ))}
        <mesh position-y={0.024}>
          <boxGeometry args={[0.68, 0.014, 0.006]} />
          <meshBasicMaterial color="#8fc4ff" toneMapped={false} />
        </mesh>
      </group>

      <mesh position={[-0.05, -0.075, 0]}>
        <cylinderGeometry args={[0.015, 0.015, 0.73, 8]} />
        <meshStandardMaterial color="#9aa4b0" metalness={0.8} roughness={0.3} />
      </mesh>

      <mesh position={[-0.12, -0.5, 0]}>
        <cylinderGeometry args={[0.36, 0.32, 0.12, 32]} />
        <meshStandardMaterial color="#d8d2c6" roughness={0.8} />
      </mesh>
      <mesh position={[-0.12, -0.435, 0]}>
        <cylinderGeometry args={[0.33, 0.33, 0.02, 32]} />
        <meshStandardMaterial color="#2f7fb8" emissive="#123f66" emissiveIntensity={0.3} roughness={0.3} />
      </mesh>

      {[0, 1, 2].map((index) => (
        <mesh
          key={index}
          ref={(objet) => {
            if (objet) gouttes.current[index] = objet
          }}
          position={[0.41, 0.14, 0]}
          scale-y={1.4}
        >
          <sphereGeometry args={[0.022, 10, 8]} />
          <meshBasicMaterial color="#bfefff" toneMapped={false} />
        </mesh>
      ))}

      <group position={[0.41, -0.52, 0]}>
        <mesh position-y={0.14}>
          <cylinderGeometry args={[0.1, 0.1, 0.28, 24, 1, true]} />
          <meshStandardMaterial color="#dff4ff" transparent opacity={0.3} depthWrite={false} side={DoubleSide} />
        </mesh>
        <mesh position-y={0.0075}>
          <cylinderGeometry args={[0.1, 0.1, 0.015, 24]} />
          <meshStandardMaterial color="#dff4ff" transparent opacity={0.4} />
        </mesh>
        <mesh ref={eau}>
          <cylinderGeometry args={[0.088, 0.088, HAUTEUR_DE_L_EAU_DU_VERRE, 24]} />
          <meshBasicMaterial color="#9fe3ff" transparent opacity={0.85} toneMapped={false} />
        </mesh>
      </group>
    </group>
  )
}

const COULEUR_DE_GAUCHE = new Color('#ff9a5c')
const COULEUR_DE_DROITE = new Color('#5cb2ff')

const GLYPHES = [
  { forme: 'cube', decalage: 0, sens: 1 },
  { forme: 'pyramide', decalage: 0.33, sens: 1 },
  { forme: 'anneau', decalage: 0.66, sens: 1 },
  { forme: 'losange', decalage: 0.16, sens: -1 },
  { forme: 'cube', decalage: 0.5, sens: -1 },
  { forme: 'anneau', decalage: 0.83, sens: -1 },
]

function GeometrieDuGlyphe({ forme }: { forme: string }) {
  if (forme === 'cube') return <boxGeometry args={[0.06, 0.06, 0.06]} />
  if (forme === 'pyramide') return <tetrahedronGeometry args={[0.05]} />
  if (forme === 'anneau') return <torusGeometry args={[0.035, 0.012, 8, 16]} />
  return <octahedronGeometry args={[0.05]} />
}

export function Traducteur() {
  const glyphes = useRef<Mesh[]>([])

  useFrame(({ clock }) => {
    const temps = clock.getElapsedTime()
    for (let i = 0; i < glyphes.current.length; i++) {
      const glyphe = glyphes.current[i]
      const { decalage, sens } = GLYPHES[i]
      const avancee = (temps * 0.35 + decalage) % 1
      const depuisLaGauche = sens === 1 ? avancee : 1 - avancee
      const arc = Math.sin(avancee * Math.PI)

      glyphe.position.x = -0.3 + depuisLaGauche * 0.6
      glyphe.position.y = 0.18 - depuisLaGauche * 0.24 + (sens === 1 ? arc * 0.22 : -arc * 0.18)
      glyphe.scale.setScalar(0.05 + arc)
      glyphe.rotation.set(temps * 2 + i, temps * 1.5, 0)

      const matiere = glyphe.material as MeshBasicMaterial
      matiere.color.lerpColors(COULEUR_DE_GAUCHE, COULEUR_DE_DROITE, depuisLaGauche)
    }
  })

  return (
    <group>
      <group position={[-0.4, 0.18, 0]} rotation-y={0.5}>
        <mesh scale={[1.2, 0.85, 0.45]} castShadow>
          <sphereGeometry args={[0.2, 32, 16]} />
          <meshStandardMaterial color="#ffcfa8" emissive="#ff8a3d" emissiveIntensity={0.25} roughness={0.5} />
        </mesh>
        <mesh position={[0.12, -0.17, 0]} rotation-z={-2.62} scale-z={0.5}>
          <coneGeometry args={[0.07, 0.16, 12]} />
          <meshStandardMaterial color="#ffcfa8" emissive="#ff8a3d" emissiveIntensity={0.25} roughness={0.5} />
        </mesh>
      </group>

      <group position={[0.4, -0.06, 0]} rotation-y={-0.5}>
        <mesh scale={[1.2, 0.85, 0.45]}>
          <sphereGeometry args={[0.2, 32, 16]} />
          <meshStandardMaterial color="#bfe0ff" emissive="#3d8bff" emissiveIntensity={0.25} roughness={0.5} />
        </mesh>
        <mesh position={[-0.12, -0.17, 0]} rotation-z={2.62} scale-z={0.5}>
          <coneGeometry args={[0.07, 0.16, 12]} />
          <meshStandardMaterial color="#bfe0ff" emissive="#3d8bff" emissiveIntensity={0.25} roughness={0.5} />
        </mesh>
      </group>

      {GLYPHES.map((glyphe, index) => (
        <mesh
          key={index}
          ref={(objet) => {
            if (objet) glyphes.current[index] = objet
          }}
          position-z={0.05}
        >
          <GeometrieDuGlyphe forme={glyphe.forme} />
          <meshBasicMaterial toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}
