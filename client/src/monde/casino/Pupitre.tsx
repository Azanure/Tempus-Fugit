import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  type Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PointsMaterial,
  TorusGeometry,
} from 'three'
import { mouvementsReduits } from '../../reglages'
import { POSITIONS_DES_JEUX, TAILLE_DU_PUPITRE } from '../agencement'
import { BOIS_SOMBRE, LAITON, PIERRE_BLANCHE } from '../materiaux'
import { fusionner, hasard, materiauDeLueur, useApproche } from './outils'
import { creerTextureDeHalo, creerTextureDuPupitre } from './textures'

const [LARGEUR, HAUTEUR, PROFONDEUR] = TAILLE_DU_PUPITRE
const INCLINAISON = 0.25
const LARGEUR_DU_VERRE = 0.5
const LONGUEUR_DU_VERRE = 1.2

const GEOMETRIE_DU_PIED = new BoxGeometry(LARGEUR * 0.6, HAUTEUR, PROFONDEUR * 0.8).translate(0, HAUTEUR / 2, 0)

const GEOMETRIE_DU_LAITON_DU_PIED = fusionner([
  { geometrie: new BoxGeometry(LARGEUR * 0.6 + 0.03, 0.03, PROFONDEUR * 0.8 + 0.03), position: [0, 0.015, 0] },
  { geometrie: new BoxGeometry(LARGEUR * 0.6 + 0.02, 0.012, PROFONDEUR * 0.8 + 0.02), position: [0, HAUTEUR - 0.06, 0] },
])

const GEOMETRIE_DU_LAITON_DU_DESSUS = fusionner([
  { geometrie: new BoxGeometry(LARGEUR, 0.012, 0.014), position: [0, 0.031, PROFONDEUR / 2 - 0.007] },
  { geometrie: new BoxGeometry(LARGEUR, 0.012, 0.014), position: [0, 0.031, -PROFONDEUR / 2 + 0.007] },
  { geometrie: new BoxGeometry(0.014, 0.012, PROFONDEUR), position: [LARGEUR / 2 - 0.007, 0.031, 0] },
  { geometrie: new BoxGeometry(0.014, 0.012, PROFONDEUR), position: [-LARGEUR / 2 + 0.007, 0.031, 0] },
  { geometrie: new BoxGeometry(LARGEUR_DU_VERRE + 0.03, 0.006, LONGUEUR_DU_VERRE + 0.03), position: [0, 0.031, 0] },
])

// Le verre est dessiné pour un visiteur tourné vers l'est : la largeur de l'image court le long de z.
const GEOMETRIE_DU_VERRE = new PlaneGeometry(LONGUEUR_DU_VERRE, LARGEUR_DU_VERRE)
  .rotateX(-Math.PI / 2)
  .rotateY(-Math.PI / 2)
  .translate(0, 0.0345, 0)

const GEOMETRIE_DES_ANNEAUX = [new TorusGeometry(0.34, 0.004, 6, 96), new TorusGeometry(0.25, 0.004, 6, 96)]
const HAUTEUR_DES_ANNEAUX = HAUTEUR + 0.55

const NOMBRE_DE_LUCIOLES = 40
const BAS_DES_LUCIOLES = HAUTEUR + 0.15
const HAUT_DES_LUCIOLES = HAUTEUR + 1.05

// Le pupitre fait face aux baies : on y joue avec l'avenir en regardant la campagne.
export function PupitreDeLAvenir() {
  const approche = useApproche('avenir')
  const anneaux = useRef<(Mesh | null)[]>([])

  const materiaux = useMemo(() => {
    const halo = creerTextureDeHalo()
    return {
      verre: new MeshBasicMaterial({ map: creerTextureDuPupitre(LONGUEUR_DU_VERRE, LARGEUR_DU_VERRE), toneMapped: false }),
      anneau: new MeshBasicMaterial({ color: '#e9c98c', transparent: true, depthWrite: false, toneMapped: false }),
      lueur: materiauDeLueur(halo, '#ffcf8a', 0.25),
      lucioles: new PointsMaterial({
        map: halo,
        size: 0.05,
        vertexColors: true,
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    }
  }, [])

  const lucioles = useMemo(creerLesLucioles, [])

  useFrame(({ clock }, delta) => {
    const temps = clock.getElapsedTime()
    const proche = approche.current
    const fige = mouvementsReduits()
    const pulsation = fige ? 0.5 : 0.5 + 0.5 * Math.sin(temps * 1.4)

    materiaux.verre.color.setScalar(0.8 + pulsation * 0.12 + proche * 0.3)
    materiaux.anneau.opacity = 0.45 + proche * 0.45
    materiaux.lueur.opacity = 0.15 + pulsation * 0.06 + proche * 0.25
    materiaux.lucioles.opacity = 0.6 + proche * 0.4

    if (fige) {
      return
    }

    anneaux.current.forEach((anneau, index) => {
      if (anneau) {
        anneau.rotation.x += delta * (0.35 + index * 0.2)
        anneau.rotation.y += delta * (0.25 - index * 0.1)
      }
    })
    animerLesLucioles(lucioles, delta * (1 + proche * 1.5))
  })

  return (
    <group position={POSITIONS_DES_JEUX.avenir}>
      <mesh geometry={GEOMETRIE_DU_PIED} material={PIERRE_BLANCHE} castShadow receiveShadow />
      <mesh geometry={GEOMETRIE_DU_LAITON_DU_PIED} material={LAITON} />

      <group position={[0, HAUTEUR + 0.04, 0]} rotation-z={INCLINAISON}>
        <mesh material={BOIS_SOMBRE} castShadow>
          <boxGeometry args={[LARGEUR, 0.06, PROFONDEUR]} />
        </mesh>
        <mesh geometry={GEOMETRIE_DU_LAITON_DU_DESSUS} material={LAITON} />
        <mesh geometry={GEOMETRIE_DU_VERRE} material={materiaux.verre} />
        <mesh position={[0, 0.04, 0]} rotation-x={-Math.PI / 2} material={materiaux.lueur}>
          <planeGeometry args={[1.4, 1.9]} />
        </mesh>
      </group>

      {GEOMETRIE_DES_ANNEAUX.map((geometrie, index) => (
        <mesh
          key={index}
          ref={(anneau) => {
            anneaux.current[index] = anneau
          }}
          geometry={geometrie}
          material={materiaux.anneau}
          position={[0.05, HAUTEUR_DES_ANNEAUX, 0]}
          rotation={[index * 1.1, index * 0.6, 0]}
        />
      ))}

      <points geometry={lucioles} material={materiaux.lucioles} frustumCulled={false} />
    </group>
  )
}

function creerLesLucioles() {
  const positions = new Float32Array(NOMBRE_DE_LUCIOLES * 3)
  const couleurs = new Float32Array(NOMBRE_DE_LUCIOLES * 3)
  const vitesses = new Float32Array(NOMBRE_DE_LUCIOLES)

  for (let i = 0; i < NOMBRE_DE_LUCIOLES; i++) {
    const angle = hasard(i + 0.1) * Math.PI * 2
    const distance = Math.sqrt(hasard(i + 0.2)) * 0.38
    positions[i * 3] = Math.cos(angle) * distance
    positions[i * 3 + 1] = BAS_DES_LUCIOLES + hasard(i + 0.3) * (HAUT_DES_LUCIOLES - BAS_DES_LUCIOLES)
    positions[i * 3 + 2] = Math.sin(angle) * distance
    vitesses[i] = 0.06 + hasard(i + 0.4) * 0.1
  }

  const geometrie = new BufferGeometry()
  geometrie.setAttribute('position', new BufferAttribute(positions, 3))
  geometrie.setAttribute('color', new BufferAttribute(couleurs, 3))
  geometrie.userData.vitesses = vitesses
  animerLesLucioles(geometrie, 0)
  return geometrie
}

// Avec un mélange additif, une luciole plus sombre est plus transparente : elles naissent et s'éteignent en douceur.
function animerLesLucioles(geometrie: BufferGeometry, delta: number) {
  const positions = geometrie.attributes.position as BufferAttribute
  const couleurs = geometrie.attributes.color as BufferAttribute
  const vitesses = geometrie.userData.vitesses as Float32Array
  const etendue = HAUT_DES_LUCIOLES - BAS_DES_LUCIOLES

  for (let i = 0; i < positions.count; i++) {
    let y = positions.getY(i) + vitesses[i] * delta
    if (y > HAUT_DES_LUCIOLES) {
      y -= etendue
    }
    positions.setY(i, y)

    const hauteur = (y - BAS_DES_LUCIOLES) / etendue
    const eclat = Math.sin(Math.PI * hauteur)
    couleurs.setXYZ(i, eclat, eclat * 0.82, eclat * 0.55)
  }

  positions.needsUpdate = true
  couleurs.needsUpdate = true
}
