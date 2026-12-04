import { useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { type RefObject, Suspense, useMemo, useRef, useState } from 'react'
import {
  Box3,
  BoxGeometry,
  Group,
  InstancedMesh,
  type Mesh,
  type MeshStandardMaterial,
  Object3D,
  Vector3,
} from 'three'
import { useEtat } from '../etat'
import { mouvementsReduits } from '../reglages'
import { DUREE_DE_LA_SORTIE } from './Cinematique'
import { creerTextureDeLaLune } from './textures'
import { NIVEAU_DE_L_EAU } from './agencement'
import { type Construction, CONSTRUCTIONS } from './constructions'
import {
  CONSTRUCTIONS_SUR_LA_CARTE,
  type ConstructionSurLaCarte,
  NIVEAU_AVANT_LE_DEPART,
  POSITION_DE_LA_LUNE,
  RAYON_DE_LA_LUNE,
  RAYON_DE_L_ORBITE,
  transition,
} from './relief'
import { altitudeDeLaFusee, cameraEnRoute, tempsDuMonde, useCinematique, useFin } from './temps'

const PROFONDEUR_DE_L_ENGLOUTISSEMENT = 40
const EMPRISE_MAXIMALE_AU_SOL = 18
const VITESSE_DE_L_ORBITE = 0.03

export function ConstructionsSurLaCarte() {
  const groupe = useRef<Group>(null)
  const inventionsApparues = useEtat((etat) => etat.visiteur?.inventionsSurLaCarte)

  // Une fois le monde revenu au présent, tout dort sous l'eau : inutile de le dessiner.
  useFrame(() => {
    if (groupe.current) {
      const dansLePasse = useEtat.getState().visiteur?.dansLePasse ?? false
      groupe.current.visible = dansLePasse || tempsDuMonde.niveauDeLEau < NIVEAU_DE_L_EAU - 0.3
    }
  })

  const apparues = CONSTRUCTIONS_SUR_LA_CARTE.filter((emplacement) => inventionsApparues?.includes(emplacement.id))

  return (
    <>
      <Lune />
      <group ref={groupe}>
        {apparues.map((emplacement) => (
          <Suspense key={emplacement.id} fallback={null}>
            <ConstructionPlacee emplacement={emplacement} construction={CONSTRUCTIONS[emplacement.id]} />
          </Suspense>
        ))}
      </group>
    </>
  )
}

function Lune() {
  const texture = useMemo(creerTextureDeLaLune, [])

  return (
    <mesh position={POSITION_DE_LA_LUNE} rotation-y={-Math.PI / 2}>
      <sphereGeometry args={[RAYON_DE_LA_LUNE, 48, 24]} />
      <meshStandardMaterial
        map={texture}
        emissiveMap={texture}
        emissive="#6b6862"
        roughness={1}
        fog={false}
      />
    </mesh>
  )
}

// 0 tant que le visiteur est dans le passé, puis 1 quand la mer a tout recouvert.
function partEngloutie(): number {
  const dansLePasse = useEtat.getState().visiteur?.dansLePasse ?? false
  if (dansLePasse) {
    return 0
  }
  return transition(NIVEAU_AVANT_LE_DEPART, NIVEAU_DE_L_EAU, tempsDuMonde.niveauDeLEau)
}

// Le modèle est posé au sol, centré, et mis à la taille voulue.
function mettreALEchelle(scene: Object3D, construction: Construction): Group {
  const copie = scene.clone(true)
  const boite = new Box3().setFromObject(copie)
  const dimensions = boite.getSize(new Vector3())
  const centre = boite.getCenter(new Vector3())

  let echelle = construction.taille / Math.max(dimensions.x, dimensions.y, dimensions.z)
  if (construction.lieu !== 'ciel') {
    const emprise = Math.max(dimensions.x, dimensions.z) * echelle
    if (emprise > EMPRISE_MAXIMALE_AU_SOL) {
      echelle *= EMPRISE_MAXIMALE_AU_SOL / emprise
    }
  }

  copie.traverse((objet) => {
    const maillage = objet as Mesh
    if (!maillage.isMesh) {
      return
    }
    const materiau = (maillage.material as MeshStandardMaterial).clone()
    // Certains packs déclarent tout en métal : sans reflets à refléter, ils paraissent noirs.
    materiau.metalness = 0
    // Vus de très loin, les objets du ciel ne doivent pas disparaître dans la brume.
    materiau.fog = construction.lieu !== 'ciel'
    maillage.material = materiau
  })

  // Les objets du ciel tournent autour de leur centre, ceux du sol sont posés par leur base.
  const bas = construction.lieu === 'ciel' ? centre.y : boite.min.y
  copie.position.set(-centre.x, -bas, -centre.z)
  const enveloppe = new Group()
  enveloppe.add(copie)
  enveloppe.scale.setScalar(echelle)
  return enveloppe
}

// Les copies se serrent autour de l'emplacement, en spirale.
function positionDesCopies(construction: Construction): [number, number][] {
  const nombre = construction.nombre ?? 1
  if (nombre === 1) {
    return [[0, 0]]
  }

  const rayon = Math.min(construction.taille * Math.sqrt(nombre) * 0.6, 14)
  return Array.from({ length: nombre }, (_, rang) => {
    const angle = rang * 2.4
    const distance = rayon * Math.sqrt((rang + 0.5) / nombre)
    return [Math.cos(angle) * distance, Math.sin(angle) * distance]
  })
}

type ProprietesDeLaConstruction = {
  emplacement: ConstructionSurLaCarte
  construction: Construction
}

function ConstructionPlacee({ emplacement, construction }: ProprietesDeLaConstruction) {
  const { scene } = useGLTF(construction.modele)

  const copies = useMemo(() => {
    return positionDesCopies(construction).map((decalage) => ({
      decalage,
      modele: mettreALEchelle(scene, construction),
    }))
  }, [scene, construction])

  const dimensions = useMemo(() => new Box3().setFromObject(copies[0].modele).getSize(new Vector3()), [copies])
  // Une fusée tient debout : on la couche le long de son orbite pour qu'elle avance le nez devant.
  const couchee = dimensions.y > Math.max(dimensions.x, dimensions.z) ? Math.PI / 2 : 0

  // Seule l'invention qu'on vient d'acheter sort de terre : les autres sont déjà là.
  const [sortDeTerre] = useState(() => useCinematique.getState().invention === emplacement.id)

  const support = useRef<Group>(null)
  const contenu = useRef<Group>(null)
  const age = useRef(0)

  useFrame((etat, delta) => {
    if (!cameraEnRoute(emplacement.id)) {
      age.current += delta
    }
    const avancee = sortDeTerre ? Math.min(age.current / DUREE_DE_LA_SORTIE, 1) : 1
    const sortie = 1 - Math.pow(1 - avancee, 3)

    if (contenu.current) {
      if (construction.lieu === 'ciel') {
        contenu.current.scale.setScalar(Math.max(sortie, 0.001))
      } else {
        contenu.current.position.y = -dimensions.y * 1.05 * (1 - sortie)
        const tremblement = avancee < 1 && !mouvementsReduits() ? 0.3 * (1 - avancee) : 0
        contenu.current.position.x = (Math.random() - 0.5) * tremblement
        contenu.current.position.z = (Math.random() - 0.5) * tremblement
      }

      // Pendant et après le décollage, la fusée n'est plus sur son pas de tir.
      if (emplacement.id === 'grand-depart') {
        contenu.current.visible = useFin.getState().etape === 'aucune'
      }
    }

    if (!support.current) {
      return
    }

    const enfoncement = partEngloutie() * PROFONDEUR_DE_L_ENGLOUTISSEMENT

    if (construction.lieu === 'colline') {
      support.current.position.y = emplacement.position[1] - enfoncement
    }
    if (construction.lieu === 'mer') {
      support.current.position.y = tempsDuMonde.niveauDeLEau - 0.4 - enfoncement
    }
    if (construction.lieu === 'ciel') {
      const angle = emplacement.rotation + etat.clock.elapsedTime * VITESSE_DE_L_ORBITE
      support.current.position.set(
        emplacement.position[0],
        POSITION_DE_LA_LUNE[1] + Math.cos(angle) * RAYON_DE_L_ORBITE,
        POSITION_DE_LA_LUNE[2] + Math.sin(angle) * RAYON_DE_L_ORBITE,
      )
      support.current.rotation.set(angle + couchee, 0, 0)
    }
  })

  return (
    <group ref={support} position={emplacement.position} rotation-y={emplacement.rotation}>
      <group ref={contenu}>
        {copies.map((copie, rang) => (
          <group key={rang} position={[copie.decalage[0], 0, copie.decalage[1]]} rotation-y={rang * 1.3}>
            <primitive object={copie.modele} />
          </group>
        ))}
      </group>

      {sortDeTerre && construction.lieu !== 'ciel' && (
        <TerreProjetee
          age={age}
          rayon={Math.min(construction.taille * 0.5, 9)}
          couleur={construction.lieu === 'mer' ? '#e6f1f3' : '#7a5c3a'}
        />
      )}

      {emplacement.id === 'grand-depart' && <Decollage hauteur={construction.taille} />}
    </group>
  )
}

const NOMBRE_DE_MOTTES = 70
const DUREE_DE_VOL_D_UNE_MOTTE = 1.7
const GRAVITE = 22

type ProprietesDeLaTerre = {
  age: RefObject<number>
  rayon: number
  couleur: string
}

// Des mottes de terre (ou des gerbes d'eau) projetées tout autour pendant la sortie.
function TerreProjetee({ age, rayon, couleur }: ProprietesDeLaTerre) {
  const mottes = useMemo(() => {
    const maillage = new InstancedMesh(new BoxGeometry(1, 1, 1), undefined, NOMBRE_DE_MOTTES)
    maillage.frustumCulled = false
    return maillage
  }, [])

  const trajectoires = useMemo(() => {
    return Array.from({ length: NOMBRE_DE_MOTTES }, () => {
      const angle = Math.random() * Math.PI * 2
      const distance = rayon * (0.6 + Math.random() * 0.6)
      const elan = 3 + Math.random() * 7
      return {
        depart: [Math.cos(angle) * distance, Math.sin(angle) * distance],
        vitesse: [Math.cos(angle) * elan, 7 + Math.random() * 10, Math.sin(angle) * elan],
        retard: Math.random() * DUREE_DE_LA_SORTIE * 0.7,
        taille: 0.4 + Math.random() * 0.9,
      }
    })
  }, [rayon])

  const repere = useMemo(() => new Object3D(), [])

  useFrame(() => {
    const maintenant = age.current
    mottes.visible = maintenant < DUREE_DE_LA_SORTIE + DUREE_DE_VOL_D_UNE_MOTTE

    trajectoires.forEach((motte, index) => {
      const t = maintenant - motte.retard
      if (t <= 0 || t >= DUREE_DE_VOL_D_UNE_MOTTE) {
        repere.scale.setScalar(0)
      } else {
        repere.position.set(
          motte.depart[0] + motte.vitesse[0] * t,
          motte.vitesse[1] * t - 0.5 * GRAVITE * t * t,
          motte.depart[1] + motte.vitesse[2] * t,
        )
        repere.rotation.set(t * 4, t * 3, 0)
        repere.scale.setScalar(motte.taille * (1 - t / DUREE_DE_VOL_D_UNE_MOTTE))
      }
      repere.updateMatrix()
      mottes.setMatrixAt(index, repere.matrix)
    })
    mottes.instanceMatrix.needsUpdate = true
  })

  return (
    <primitive object={mottes}>
      <meshStandardMaterial attach="material" color={couleur} roughness={1} flatShading />
    </primitive>
  )
}

// La dernière fusée part du pas de tir du grand départ : on fait monter une copie du modèle.
function Decollage({ hauteur }: { hauteur: number }) {
  const etape = useFin((fin) => fin.etape)
  const fusee = useRef<Group>(null)
  const { scene } = useGLTF(CONSTRUCTIONS['grand-depart'].modele)

  const modele = useMemo(() => mettreALEchelle(scene, CONSTRUCTIONS['grand-depart']), [scene])
  const enVol = etape === 'decollage' || etape === 'engloutissement'

  useFrame(() => {
    if (fusee.current && enVol) {
      fusee.current.position.y = altitudeDeLaFusee()
    }
  })

  if (!enVol) {
    return null
  }

  return (
    <group ref={fusee}>
      <primitive object={modele} />
      <mesh position={[0, -3, 0]} rotation-x={Math.PI}>
        <coneGeometry args={[hauteur * 0.08, hauteur * 0.25, 12]} />
        <meshBasicMaterial color="#ffb45c" toneMapped={false} />
      </mesh>
      <mesh position={[0, -hauteur * 0.6, 0]}>
        <cylinderGeometry args={[hauteur * 0.03, hauteur * 0.15, hauteur, 12, 1, true]} />
        <meshBasicMaterial color="#f4f1ea" transparent opacity={0.5} depthWrite={false} />
      </mesh>
    </group>
  )
}
