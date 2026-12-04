import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { CatmullRomCurve3, DoubleSide, Path, Shape, Vector2, Vector3 } from 'three'
import type { Group, Mesh } from 'three'
import { useRotationLente } from './outils'

type Point = [number, number, number]

type Trajet = {
  depart: Point
  arrivee: Point
  decalage: number
}

function MoleculeDeCO2() {
  return (
    <>
      <mesh>
        <sphereGeometry args={[0.05, 16, 16]} />
        <meshStandardMaterial color="#2b2b2e" roughness={0.4} />
      </mesh>
      <mesh position={[0.085, 0, 0]}>
        <sphereGeometry args={[0.04, 16, 16]} />
        <meshStandardMaterial color="#e2483b" emissive="#7a1a12" emissiveIntensity={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[-0.085, 0, 0]}>
        <sphereGeometry args={[0.04, 16, 16]} />
        <meshStandardMaterial color="#e2483b" emissive="#7a1a12" emissiveIntensity={0.5} roughness={0.4} />
      </mesh>
    </>
  )
}

function useMoleculesAspirees(trajets: Trajet[], vitesse: number) {
  const molecules = useRef<(Group | null)[]>([])

  useFrame(({ clock }) => {
    const temps = clock.getElapsedTime()
    for (let i = 0; i < trajets.length; i++) {
      const molecule = molecules.current[i]
      if (!molecule) continue

      const { depart, arrivee, decalage } = trajets[i]
      const avancee = (temps * vitesse + decalage) % 1
      molecule.position.set(
        depart[0] + (arrivee[0] - depart[0]) * avancee,
        depart[1] + (arrivee[1] - depart[1]) * avancee,
        depart[2] + (arrivee[2] - depart[2]) * avancee,
      )
      molecule.scale.setScalar(Math.min(1, avancee / 0.1, (1 - avancee) / 0.25))
      molecule.rotation.set(temps * 0.8 + decalage * 5, temps * 1.3, 0)
    }
  })

  return molecules
}

function surLaSphere(x: number, y: number, z: number, rayon: number): Point {
  const longueur = Math.hypot(x, y, z)
  return [(x / longueur) * rayon, (y / longueur) * rayon, (z / longueur) * rayon]
}

const MERS_LUNAIRES = [
  { position: surLaSphere(0.5, 0.6, 0.6, 0.32), rayon: 0.08 },
  { position: surLaSphere(-0.4, 0.2, 0.9, 0.33), rayon: 0.07 },
  { position: surLaSphere(0.3, -0.5, 0.8, 0.33), rayon: 0.06 },
  { position: surLaSphere(-0.6, -0.3, -0.7, 0.32), rayon: 0.08 },
]

export function CapsuleLunaire() {
  const lune = useRotationLente(0.15)
  const orbite = useRef<Group>(null)

  useFrame((_, delta) => {
    if (orbite.current) {
      orbite.current.rotation.y += delta * 0.7
    }
  })

  return (
    <group rotation-z={0.3}>
      <group ref={lune}>
        <mesh castShadow>
          <sphereGeometry args={[0.38, 32, 32]} />
          <meshStandardMaterial color="#b8b6b0" roughness={0.95} />
        </mesh>
        {MERS_LUNAIRES.map(({ position, rayon }, index) => (
          <mesh key={index} position={position}>
            <sphereGeometry args={[rayon, 16, 16]} />
            <meshStandardMaterial color="#8e8c87" roughness={1} />
          </mesh>
        ))}
      </group>

      <mesh rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.62, 0.004, 4, 32]} />
        <meshBasicMaterial color="#9fd4ff" transparent opacity={0.5} toneMapped={false} />
      </mesh>

      <group ref={orbite}>
        <group position={[0.62, 0, 0]} rotation-x={-Math.PI / 2}>
          <mesh position={[0, 0.12, 0]}>
            <cylinderGeometry args={[0.035, 0.085, 0.1, 16]} />
            <meshStandardMaterial color="#c9ccd1" metalness={0.6} roughness={0.35} />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.07, 0.07, 0.14, 16]} />
            <meshStandardMaterial color="#eceae4" roughness={0.5} />
          </mesh>
          <mesh position={[0, -0.095, 0]}>
            <cylinderGeometry args={[0.022, 0.04, 0.05, 12]} />
            <meshStandardMaterial color="#4a4d52" metalness={0.7} roughness={0.4} />
          </mesh>
          <mesh position={[0, -0.13, 0]}>
            <sphereGeometry args={[0.03, 12, 12]} />
            <meshBasicMaterial color="#ffb45e" toneMapped={false} />
          </mesh>
          <mesh rotation-y={Math.PI / 4}>
            <boxGeometry args={[0.46, 0.06, 0.006]} />
            <meshStandardMaterial color="#25407a" emissive="#2f5fc0" emissiveIntensity={0.4} metalness={0.3} />
          </mesh>
          <mesh rotation-y={-Math.PI / 4}>
            <boxGeometry args={[0.46, 0.06, 0.006]} />
            <meshStandardMaterial color="#25407a" emissive="#2f5fc0" emissiveIntensity={0.4} metalness={0.3} />
          </mesh>
        </group>
      </group>
    </group>
  )
}

const RAYON_DU_BRAS = 0.36

const TUBES = [
  { angle: -0.66, couleur: '#5ff2d0' },
  { angle: -0.22, couleur: '#7fb8ff' },
  { angle: 0.22, couleur: '#ff8fd8' },
  { angle: 0.66, couleur: '#c6ff7a' },
]

export function Laboratoire() {
  const pivot = useRef<Group>(null)
  const bras = useRef<Group>(null)
  const voyant = useRef<Mesh>(null)

  useFrame(({ clock }) => {
    const temps = clock.getElapsedTime()
    if (pivot.current) {
      pivot.current.rotation.y = Math.sin(temps * 0.6) * 0.75
    }
    if (bras.current) {
      bras.current.rotation.x = -0.06 - Math.sin(temps * 1.2) * 0.05
    }
    if (voyant.current) {
      voyant.current.scale.setScalar(1 + Math.sin(temps * 4) * 0.25)
    }
  })

  return (
    <group position={[0, 0.15, 0]}>
      <mesh position={[0, -0.53, -0.05]} castShadow>
        <boxGeometry args={[0.9, 0.06, 0.8]} />
        <meshStandardMaterial color="#e4e2dc" roughness={0.6} />
      </mesh>

      <group position={[0, 0, -0.15]}>
        <mesh position={[0, -0.44, 0]} rotation={[Math.PI / 2, 0, Math.PI / 2 - 0.9]}>
          <torusGeometry args={[RAYON_DU_BRAS, 0.035, 4, 16, 1.8]} />
          <meshStandardMaterial color="#5d636c" metalness={0.5} roughness={0.4} />
        </mesh>

        {TUBES.map(({ angle, couleur }) => {
          const x = Math.sin(angle) * RAYON_DU_BRAS
          const z = Math.cos(angle) * RAYON_DU_BRAS
          return (
            <group key={angle} position={[x, 0, z]}>
              <mesh position={[0, -0.35, 0]}>
                <cylinderGeometry args={[0.045, 0.045, 0.3, 16]} />
                <meshStandardMaterial color="#ffffff" transparent opacity={0.25} roughness={0.1} depthWrite={false} />
              </mesh>
              <mesh position={[0, -0.39, 0]}>
                <cylinderGeometry args={[0.034, 0.034, 0.2, 16]} />
                <meshBasicMaterial color={couleur} toneMapped={false} />
              </mesh>
            </group>
          )
        })}

        <mesh position={[0, -0.46, 0]}>
          <cylinderGeometry args={[0.1, 0.12, 0.08, 24]} />
          <meshStandardMaterial color="#3d4148" metalness={0.6} roughness={0.4} />
        </mesh>

        <group ref={pivot} position={[0, -0.42, 0]}>
          <mesh position={[0, 0.275, 0]}>
            <cylinderGeometry args={[0.035, 0.035, 0.55, 12]} />
            <meshStandardMaterial color="#f2f1ec" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.55, 0]}>
            <sphereGeometry args={[0.06, 16, 16]} />
            <meshStandardMaterial color="#3d4148" metalness={0.6} roughness={0.4} />
          </mesh>

          <group ref={bras} position={[0, 0.55, 0]}>
            <mesh position={[0, 0, RAYON_DU_BRAS / 2]} rotation-x={Math.PI / 2}>
              <cylinderGeometry args={[0.03, 0.03, RAYON_DU_BRAS, 12]} />
              <meshStandardMaterial color="#f2f1ec" roughness={0.4} />
            </mesh>
            <mesh position={[0, 0, RAYON_DU_BRAS]}>
              <sphereGeometry args={[0.05, 16, 16]} />
              <meshStandardMaterial color="#3d4148" metalness={0.6} roughness={0.4} />
            </mesh>
            <mesh position={[0, -0.11, RAYON_DU_BRAS]}>
              <cylinderGeometry args={[0.025, 0.025, 0.22, 12]} />
              <meshStandardMaterial color="#f2f1ec" roughness={0.4} />
            </mesh>
            <mesh position={[0, -0.24, RAYON_DU_BRAS]}>
              <boxGeometry args={[0.08, 0.04, 0.05]} />
              <meshStandardMaterial color="#3d4148" metalness={0.6} roughness={0.4} />
            </mesh>
            <mesh ref={voyant} position={[0, -0.28, RAYON_DU_BRAS]}>
              <sphereGeometry args={[0.025, 12, 12]} />
              <meshBasicMaterial color="#8fe9ff" toneMapped={false} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  )
}

const COUCHES_DE_LA_BATTERIE = [
  { rayon: 0.17, hauteur: 0.94, ouverture: 1.85, couleur: '#2e3138', metal: false },
  { rayon: 0.2, hauteur: 0.92, ouverture: 1.7, couleur: '#f2f0ea', metal: false },
  { rayon: 0.3, hauteur: 0.9, ouverture: 1.55, couleur: '#3f8a9a', metal: false },
  { rayon: 0.34, hauteur: 0.86, ouverture: 1.4, couleur: '#b4bcc6', metal: true },
]

const ANGLE_DES_IONS = 1.93 * Math.PI

const IONS = [
  { hauteur: -0.25, decalage: 0 },
  { hauteur: 0.05, decalage: 2.1 },
  { hauteur: 0.3, decalage: 4.2 },
]

const CRISTAUX_DE_SEL = [
  { position: [0.52, -0.32, 0.12] as Point, taille: 0.1, rotation: [0.4, 0.7, 0.2] as Point },
  { position: [0.45, -0.42, -0.22] as Point, taille: 0.07, rotation: [0.9, 0.2, 0.5] as Point },
  { position: [-0.5, 0.25, 0.15] as Point, taille: 0.08, rotation: [0.3, 1.1, 0.8] as Point },
  { position: [-0.42, -0.38, -0.25] as Point, taille: 0.09, rotation: [0.7, 0.4, 1.2] as Point },
  { position: [0.48, 0.3, -0.15] as Point, taille: 0.06, rotation: [1.2, 0.6, 0.3] as Point },
]

export function Batterie() {
  const objet = useRotationLente(0.35)
  const bandeDeCharge = useRef<Mesh>(null)
  const ions = useRef<(Mesh | null)[]>([])

  useFrame(({ clock }) => {
    const temps = clock.getElapsedTime()
    if (bandeDeCharge.current) {
      bandeDeCharge.current.position.y = -0.38 + ((temps * 0.2) % 1) * 0.76
    }
    for (let i = 0; i < IONS.length; i++) {
      const ion = ions.current[i]
      if (!ion) continue
      const rayon = 0.12 + 0.18 * (0.5 + 0.5 * Math.sin(temps * 1.6 + IONS[i].decalage))
      ion.position.x = Math.sin(ANGLE_DES_IONS) * rayon
      ion.position.z = Math.cos(ANGLE_DES_IONS) * rayon
    }
  })

  return (
    <group ref={objet}>
      <mesh>
        <cylinderGeometry args={[0.08, 0.08, 1, 24]} />
        <meshBasicMaterial color="#8fe3ff" toneMapped={false} />
      </mesh>

      {COUCHES_DE_LA_BATTERIE.map(({ rayon, hauteur, ouverture, couleur, metal }) => (
        <mesh key={rayon} castShadow={metal}>
          <cylinderGeometry args={[rayon, rayon, hauteur, 32, 1, false, 0, ouverture * Math.PI]} />
          <meshStandardMaterial color={couleur} metalness={metal ? 0.8 : 0} roughness={metal ? 0.3 : 0.7} />
        </mesh>
      ))}

      <mesh ref={bandeDeCharge} rotation={[-Math.PI / 2, 0, -Math.PI / 2]}>
        <torusGeometry args={[0.345, 0.012, 6, 32, 1.4 * Math.PI]} />
        <meshBasicMaterial color="#7ef0c4" toneMapped={false} />
      </mesh>

      {IONS.map(({ hauteur }, index) => (
        <mesh
          key={hauteur}
          ref={(ion) => {
            ions.current[index] = ion
          }}
          position={[0, hauteur, 0]}
        >
          <sphereGeometry args={[0.025, 12, 12]} />
          <meshBasicMaterial color="#ffd76a" toneMapped={false} />
        </mesh>
      ))}

      {CRISTAUX_DE_SEL.map(({ position, taille, rotation }, index) => (
        <mesh key={index} position={position} rotation={rotation}>
          <boxGeometry args={[taille, taille, taille]} />
          <meshStandardMaterial color="#ffffff" roughness={0.25} />
        </mesh>
      ))}
    </group>
  )
}

const PATTES = [1, -1].flatMap((cote) => [
  { x: 0.06, cote, ecart: 0.6 },
  { x: 0, cote, ecart: -0.1 },
  { x: -0.06, cote, ecart: -0.7 },
])

export function Moustique() {
  const objet = useRotationLente(0.25)
  const corps = useRef<Group>(null)
  const aileDroite = useRef<Group>(null)
  const aileGauche = useRef<Group>(null)

  useFrame(({ clock }) => {
    const temps = clock.getElapsedTime()
    const battement = 0.35 + Math.sin(temps * 32) * 0.45
    if (aileDroite.current) {
      aileDroite.current.rotation.x = -battement
    }
    if (aileGauche.current) {
      aileGauche.current.rotation.x = battement
    }
    if (corps.current) {
      corps.current.position.y = 0.1 + Math.sin(temps * 2.2) * 0.03
    }
  })

  return (
    <group ref={objet}>
      <group ref={corps} position={[0.05, 0.1, 0]}>
        <mesh scale={[1.25, 1, 0.95]} castShadow>
          <sphereGeometry args={[0.11, 24, 16]} />
          <meshStandardMaterial color="#4a443e" roughness={0.6} />
        </mesh>

        <group position={[-0.32, -0.02, 0]} rotation-z={0.12}>
          <mesh scale={[2.8, 0.7, 0.7]}>
            <sphereGeometry args={[0.1, 24, 16]} />
            <meshStandardMaterial color="#4a443e" roughness={0.6} />
          </mesh>
          <mesh position={[-0.05, 0, 0]} rotation-y={Math.PI / 2}>
            <torusGeometry args={[0.072, 0.008, 6, 24]} />
            <meshBasicMaterial color="#7ef0c4" toneMapped={false} />
          </mesh>
        </group>

        <mesh position={[0.17, 0.02, 0]}>
          <sphereGeometry args={[0.065, 16, 16]} />
          <meshStandardMaterial color="#2a2522" roughness={0.5} />
        </mesh>
        <mesh position={[0.36, -0.046, 0]} rotation-z={Math.PI / 2 - 0.34}>
          <cylinderGeometry args={[0.004, 0.008, 0.28, 5]} />
          <meshStandardMaterial color="#2a2522" />
        </mesh>

        {[1, -1].map((cote) => (
          <group key={cote} position={[0.2, 0.05, 0.02 * cote]} rotation={[cote * 0.35, 0, -0.7]}>
            <mesh position={[0, 0.08, 0]}>
              <cylinderGeometry args={[0.004, 0.004, 0.16, 4]} />
              <meshStandardMaterial color="#2a2522" />
            </mesh>
          </group>
        ))}

        {PATTES.map(({ x, cote, ecart }) => (
          <group key={`${x}-${cote}`} position={[x, -0.06, 0.035 * cote]} rotation={[-cote * 0.75, 0, ecart]}>
            <mesh position={[0, -0.31, 0]}>
              <cylinderGeometry args={[0.007, 0.004, 0.62, 5]} />
              <meshStandardMaterial color="#2f2b27" />
            </mesh>
          </group>
        ))}

        {[1, -1].map((cote) => (
          <group
            key={cote}
            ref={cote === 1 ? aileDroite : aileGauche}
            position={[0, 0.09, 0.03 * cote]}
            rotation-y={-0.3 * cote}
          >
            <mesh position={[0, 0, 0.26 * cote]} scale={[0.9, 0.05, 2.7]}>
              <sphereGeometry args={[0.1, 16, 12]} />
              <meshStandardMaterial
                color="#dff3ff"
                transparent
                opacity={0.35}
                roughness={0.2}
                side={DoubleSide}
                depthWrite={false}
              />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  )
}

const POINTS_DU_RUBAN: Point[] = [
  [0.2, -0.45, 0],
  [0.1, -0.25, 0.02],
  [0, -0.05, 0.035],
  [-0.1, 0.13, 0.02],
  [-0.11, 0.28, 0],
  [0, 0.36, 0],
  [0.11, 0.28, 0],
  [0.1, 0.13, -0.02],
  [0, -0.05, -0.035],
  [-0.1, -0.25, -0.02],
  [-0.2, -0.45, 0],
]

export function Seringue() {
  const objet = useRotationLente(0.4)

  const ruban = useMemo(
    () => new CatmullRomCurve3(POINTS_DU_RUBAN.map(([x, y, z]) => new Vector3(x, y, z))),
    [],
  )

  return (
    <group ref={objet}>
      <mesh position={[-0.3, 0, 0]} scale={[1, 1, 0.45]}>
        <tubeGeometry args={[ruban, 32, 0.028, 6, false]} />
        <meshStandardMaterial color="#d6283b" emissive="#7a0a16" emissiveIntensity={0.5} roughness={0.4} />
      </mesh>

      <group position={[0.22, 0.05, 0]} rotation-z={0.45}>
        <mesh position={[0, -0.475, 0]}>
          <cylinderGeometry args={[0.006, 0.006, 0.25, 6]} />
          <meshStandardMaterial color="#d8dde3" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh position={[0, -0.32, 0]}>
          <cylinderGeometry args={[0.04, 0.015, 0.06, 16]} />
          <meshStandardMaterial color="#e9edf1" roughness={0.4} />
        </mesh>
        <mesh position={[0, -0.04, 0]} castShadow>
          <cylinderGeometry args={[0.09, 0.09, 0.5, 24]} />
          <meshStandardMaterial color="#ffffff" transparent opacity={0.25} roughness={0.1} depthWrite={false} />
        </mesh>
        <mesh position={[0, -0.2, 0]}>
          <cylinderGeometry args={[0.075, 0.075, 0.15, 24]} />
          <meshBasicMaterial color="#8fdcff" toneMapped={false} />
        </mesh>
        <mesh position={[0, -0.03, 0]}>
          <cylinderGeometry args={[0.075, 0.075, 0.15, 24]} />
          <meshBasicMaterial color="#8fdcff" toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.065, 0]}>
          <cylinderGeometry args={[0.078, 0.078, 0.04, 24]} />
          <meshStandardMaterial color="#2f3136" roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.215, 0]}>
          <boxGeometry args={[0.32, 0.025, 0.12]} />
          <meshStandardMaterial color="#e9edf1" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.23, 0]}>
          <cylinderGeometry args={[0.02, 0.02, 0.3, 8]} />
          <meshStandardMaterial color="#e9edf1" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.39, 0]}>
          <cylinderGeometry args={[0.07, 0.07, 0.02, 24]} />
          <meshStandardMaterial color="#e9edf1" roughness={0.4} />
        </mesh>
      </group>
    </group>
  )
}

type Lettre = {
  contour: [number, number][]
  trou?: [number, number][]
}

const LETTRES: Lettre[] = [
  {
    contour: [[0, 0], [0.22, 0], [0.32, 0.28], [0.68, 0.28], [0.78, 0], [1, 0], [0.62, 1], [0.38, 1]],
    trou: [[0.39, 0.45], [0.61, 0.45], [0.5, 0.78]],
  },
  {
    contour: [[0, 0], [1, 0], [1, 0.2], [0.35, 0.2], [0.62, 0.5], [0.35, 0.8], [1, 0.8], [1, 1], [0, 1], [0, 0.85], [0.33, 0.5], [0, 0.15]],
  },
  {
    contour: [[0, 0], [0.2, 0], [0.2, 0.8], [0.8, 0.8], [0.8, 0], [1, 0], [1, 1], [0, 1]],
  },
  {
    contour: [[0, 0], [1, 0], [1, 1], [0.82, 1], [0.82, 0.18], [0.59, 0.18], [0.59, 1], [0.41, 1], [0.41, 0.18], [0.18, 0.18], [0.18, 1], [0, 1]],
  },
]

const COULEURS_DES_LETTRES = ['#9fe8ff', '#ffd27a', '#c3a6ff', '#8ff0c0']
const HAUTEURS_DES_LETTRES = [0.12, 0.34, 0.2, 0.4]

function versPoints(points: [number, number][]) {
  return points.map(([x, y]) => new Vector2(x - 0.5, y - 0.5))
}

function PageDuLivre({ cote }: { cote: 1 | -1 }) {
  return (
    <group position={[0.25 * cote, -0.38, 0]} rotation-z={0.12 * cote}>
      <mesh position={[0.01 * cote, -0.028, 0]}>
        <boxGeometry args={[0.54, 0.025, 0.68]} />
        <meshStandardMaterial color="#2f4a7a" roughness={0.6} />
      </mesh>
      <mesh>
        <boxGeometry args={[0.5, 0.03, 0.62]} />
        <meshStandardMaterial color="#f7f4ec" roughness={0.8} />
      </mesh>
      {[-0.15, 0, 0.15].map((z) => (
        <mesh key={z} position={[0, 0.017, z]}>
          <boxGeometry args={[0.34, 0.004, 0.025]} />
          {z === 0 ? (
            <meshBasicMaterial color="#8fe3ff" toneMapped={false} />
          ) : (
            <meshStandardMaterial color="#9aa3b5" />
          )}
        </mesh>
      ))}
    </group>
  )
}

export function Tuteur() {
  const ronde = useRotationLente(0.5)
  const halo = useRef<Mesh>(null)
  const lettres = useRef<(Mesh | null)[]>([])

  const formes = useMemo(
    () =>
      LETTRES.map(({ contour, trou }) => {
        const forme = new Shape(versPoints(contour))
        if (trou) {
          forme.holes.push(new Path(versPoints(trou)))
        }
        return forme
      }),
    [],
  )

  useFrame(({ clock }) => {
    const temps = clock.getElapsedTime()
    if (halo.current) {
      halo.current.scale.setScalar(1 + Math.sin(temps * 2) * 0.1)
    }
    for (let i = 0; i < formes.length; i++) {
      const lettre = lettres.current[i]
      if (lettre) {
        lettre.position.y = HAUTEURS_DES_LETTRES[i] + Math.sin(temps * 1.5 + i) * 0.04
      }
    }
  })

  return (
    <group>
      <PageDuLivre cote={-1} />
      <PageDuLivre cote={1} />

      <mesh position={[0, -0.08, 0]}>
        <coneGeometry args={[0.22, 0.56, 24, 1, true]} />
        <meshBasicMaterial color="#9fe8ff" transparent opacity={0.1} side={DoubleSide} depthWrite={false} toneMapped={false} />
      </mesh>

      <mesh position={[0, 0.25, 0]}>
        <icosahedronGeometry args={[0.13, 2]} />
        <meshBasicMaterial color="#bff0ff" toneMapped={false} />
      </mesh>
      <mesh ref={halo} position={[0, 0.25, 0]}>
        <sphereGeometry args={[0.2, 24, 24]} />
        <meshBasicMaterial color="#9fe8ff" transparent opacity={0.18} depthWrite={false} toneMapped={false} />
      </mesh>

      <group ref={ronde}>
        {formes.map((forme, index) => {
          const angle = (index * Math.PI) / 2
          return (
            <mesh
              key={index}
              ref={(lettre) => {
                lettres.current[index] = lettre
              }}
              position={[Math.sin(angle) * 0.45, HAUTEURS_DES_LETTRES[index], Math.cos(angle) * 0.45]}
              rotation-y={angle}
              scale={0.14}
            >
              <shapeGeometry args={[forme]} />
              <meshBasicMaterial color={COULEURS_DES_LETTRES[index]} side={DoubleSide} toneMapped={false} />
            </mesh>
          )
        })}
      </group>
    </group>
  )
}

const TRAJETS_VERS_LE_BETON: Trajet[] = [
  { depart: [0.7, 0.35, 0.3], arrivee: [0.3, 0, 0.12], decalage: 0 },
  { depart: [-0.65, 0.4, -0.25], arrivee: [-0.28, 0.02, -0.1], decalage: 0.25 },
  { depart: [0.15, 0.55, -0.7], arrivee: [0.06, 0.05, -0.3], decalage: 0.5 },
  { depart: [-0.25, 0.5, 0.7], arrivee: [-0.1, 0.06, 0.3], decalage: 0.75 },
]

const CARBONATES = [
  { position: [0.12, 0.14, 0.1] as Point, taille: 0.06 },
  { position: [-0.18, 0.14, -0.12] as Point, taille: 0.05 },
  { position: [0.36, -0.2, -0.1] as Point, taille: 0.055 },
  { position: [-0.1, -0.05, 0.36] as Point, taille: 0.05 },
]

export function Beton() {
  const objet = useRotationLente(0.2)
  const molecules = useMoleculesAspirees(TRAJETS_VERS_LE_BETON, 0.18)

  return (
    <group ref={objet}>
      <mesh position={[0, -0.12, 0]} castShadow>
        <boxGeometry args={[0.72, 0.52, 0.72]} />
        <meshStandardMaterial color="#a9a7a1" roughness={1} />
      </mesh>

      {CARBONATES.map(({ position, taille }, index) => (
        <mesh key={index} position={position} rotation={[0.5, index, 0.3]}>
          <boxGeometry args={[taille, taille, taille]} />
          <meshStandardMaterial color="#f4f1e8" emissive="#9fd8b8" emissiveIntensity={0.25} roughness={0.4} />
        </mesh>
      ))}

      {TRAJETS_VERS_LE_BETON.map((_, index) => (
        <group
          key={index}
          ref={(molecule) => {
            molecules.current[index] = molecule
          }}
        >
          <MoleculeDeCO2 />
        </group>
      ))}
    </group>
  )
}

const COUCHES_DU_COEUR = [
  { y: -0.37, morceaux: [{ x: 0, largeur: 0.1 }] },
  { y: -0.29, morceaux: [{ x: 0, largeur: 0.22 }] },
  { y: -0.21, morceaux: [{ x: 0, largeur: 0.33 }] },
  { y: -0.13, morceaux: [{ x: 0, largeur: 0.44 }] },
  { y: -0.05, morceaux: [{ x: 0, largeur: 0.54 }] },
  { y: 0.03, morceaux: [{ x: 0, largeur: 0.62 }] },
  { y: 0.11, morceaux: [{ x: -0.16, largeur: 0.34 }, { x: 0.16, largeur: 0.34 }] },
  { y: 0.19, morceaux: [{ x: -0.16, largeur: 0.3 }, { x: 0.16, largeur: 0.3 }] },
  { y: 0.27, morceaux: [{ x: -0.15, largeur: 0.18 }, { x: 0.15, largeur: 0.18 }] },
]

const MORCEAUX_DU_COEUR = COUCHES_DU_COEUR.flatMap((couche, numero) =>
  couche.morceaux.map((morceau) => ({ ...morceau, y: couche.y, numero })),
)

const EPAISSEUR_D_UNE_COUCHE = 0.072
const DUREE_D_UNE_COUCHE = 0.7
const DUREE_DU_CYCLE = COUCHES_DU_COEUR.length * DUREE_D_UNE_COUCHE + 2.5
const PROFONDEUR_DU_COEUR = 0.65

export function Organe() {
  const objet = useRotationLente(0.25)
  const coeur = useRef<Group>(null)
  const chariot = useRef<Group>(null)
  const buse = useRef<Group>(null)
  const morceaux = useRef<(Mesh | null)[]>([])

  useFrame(({ clock }) => {
    const temps = clock.getElapsedTime() % DUREE_DU_CYCLE
    const avancee = temps / DUREE_D_UNE_COUCHE
    const coucheEnCours = Math.floor(avancee)
    const progression = avancee - coucheEnCours
    const termine = coucheEnCours >= COUCHES_DU_COEUR.length

    for (let i = 0; i < MORCEAUX_DU_COEUR.length; i++) {
      const morceau = morceaux.current[i]
      if (!morceau) continue
      const { numero, largeur } = MORCEAUX_DU_COEUR[i]
      morceau.visible = numero <= coucheEnCours
      const largeurVisible = numero === coucheEnCours ? Math.max(largeur * progression, 0.001) : largeur
      morceau.scale.x = largeurVisible
      morceau.scale.z = largeurVisible * PROFONDEUR_DU_COEUR
    }

    if (chariot.current) {
      const derniere = COUCHES_DU_COEUR[COUCHES_DU_COEUR.length - 1]
      const couche = termine ? derniere : COUCHES_DU_COEUR[coucheEnCours]
      chariot.current.position.y = couche.y + (termine ? 0.25 : 0.14)
    }
    if (buse.current) {
      buse.current.position.x = termine ? 0 : Math.sin(progression * Math.PI * 4) * 0.25
    }
    if (coeur.current) {
      const battement = termine ? Math.pow(Math.max(0, Math.sin(temps * 7)), 4) * 0.06 : 0
      coeur.current.scale.setScalar(1 + battement)
    }
  })

  return (
    <group ref={objet}>
      <mesh position={[0, -0.43, 0]} castShadow>
        <cylinderGeometry args={[0.4, 0.42, 0.04, 32]} />
        <meshStandardMaterial color="#dfe3e8" metalness={0.5} roughness={0.35} />
      </mesh>

      <group ref={coeur}>
        {MORCEAUX_DU_COEUR.map(({ x, y, largeur }, index) => (
          <mesh
            key={index}
            ref={(morceau) => {
              morceaux.current[index] = morceau
            }}
            position={[x, y, 0]}
            scale={[largeur, 1, largeur * PROFONDEUR_DU_COEUR]}
          >
            <cylinderGeometry args={[0.5, 0.5, EPAISSEUR_D_UNE_COUCHE, 24]} />
            <meshStandardMaterial color="#d9485a" emissive="#5a0f1a" emissiveIntensity={0.4} roughness={0.45} />
          </mesh>
        ))}
      </group>

      {[-0.5, 0.5].map((x) => (
        <mesh key={x} position={[x, 0.025, 0]}>
          <cylinderGeometry args={[0.02, 0.02, 0.95, 8]} />
          <meshStandardMaterial color="#5d636c" metalness={0.6} roughness={0.35} />
        </mesh>
      ))}

      <group ref={chariot}>
        <mesh>
          <boxGeometry args={[1.04, 0.04, 0.05]} />
          <meshStandardMaterial color="#5d636c" metalness={0.6} roughness={0.35} />
        </mesh>
        <group ref={buse}>
          <mesh position={[0, -0.07, 0]} rotation-x={Math.PI}>
            <coneGeometry args={[0.04, 0.1, 12]} />
            <meshStandardMaterial color="#c9ccd1" metalness={0.7} roughness={0.3} />
          </mesh>
          <mesh position={[0, -0.125, 0]}>
            <sphereGeometry args={[0.018, 12, 12]} />
            <meshBasicMaterial color="#ff7a8a" toneMapped={false} />
          </mesh>
        </group>
      </group>
    </group>
  )
}

const TRAJETS_VERS_LES_VENTILATEURS: Trajet[] = [
  { depart: [-0.5, 0.35, 0.75], arrivee: [-0.27, -0.05, 0.3], decalage: 0 },
  { depart: [0.5, 0.3, 0.72], arrivee: [0.27, -0.05, 0.3], decalage: 0.33 },
  { depart: [0.05, -0.45, 0.75], arrivee: [-0.27, -0.05, 0.3], decalage: 0.66 },
]

const VENTILATEURS = [-0.27, 0.27]

export function CaptureCarbone() {
  const objet = useRef<Group>(null)
  const helices = useRef<(Group | null)[]>([])
  const molecules = useMoleculesAspirees(TRAJETS_VERS_LES_VENTILATEURS, 0.3)

  useFrame(({ clock }, delta) => {
    if (objet.current) {
      objet.current.rotation.y = Math.sin(clock.getElapsedTime() * 0.35) * 0.45
    }
    for (const helice of helices.current) {
      if (helice) {
        helice.rotation.z -= delta * 4
      }
    }
  })

  return (
    <group ref={objet}>
      <group position={[0, 0, -0.15]}>
        <mesh position={[0, -0.05, 0]} castShadow>
          <boxGeometry args={[1.1, 0.7, 0.5]} />
          <meshStandardMaterial color="#c9ced4" metalness={0.3} roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.27, 0.26]}>
          <boxGeometry args={[1, 0.03, 0.03]} />
          <meshBasicMaterial color="#7ef0c4" toneMapped={false} />
        </mesh>

        {VENTILATEURS.map((x, index) => (
          <group key={x} position={[x, -0.05, 0]}>
            <mesh position={[0, 0, 0.26]} rotation-x={Math.PI / 2}>
              <cylinderGeometry args={[0.23, 0.23, 0.04, 32]} />
              <meshStandardMaterial color="#2f343b" roughness={0.6} />
            </mesh>
            <group
              ref={(helice) => {
                helices.current[index] = helice
              }}
              position={[0, 0, 0.29]}
            >
              <mesh rotation={[0.35, 0, 0]}>
                <boxGeometry args={[0.4, 0.075, 0.012]} />
                <meshStandardMaterial color="#f4f4f2" metalness={0.2} roughness={0.4} />
              </mesh>
              <mesh rotation={[0, 0.35, Math.PI / 2]}>
                <boxGeometry args={[0.4, 0.075, 0.012]} />
                <meshStandardMaterial color="#f4f4f2" metalness={0.2} roughness={0.4} />
              </mesh>
              <mesh position={[0, 0, 0.01]} rotation-x={Math.PI / 2}>
                <cylinderGeometry args={[0.05, 0.05, 0.04, 16]} />
                <meshBasicMaterial color="#7ef0c4" toneMapped={false} />
              </mesh>
            </group>
          </group>
        ))}

        {TRAJETS_VERS_LES_VENTILATEURS.map((_, index) => (
          <group
            key={index}
            ref={(molecule) => {
              molecules.current[index] = molecule
            }}
          >
            <MoleculeDeCO2 />
          </group>
        ))}
      </group>
    </group>
  )
}
