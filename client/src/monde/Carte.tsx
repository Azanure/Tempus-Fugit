import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { BufferAttribute, Color, ConeGeometry, InstancedMesh, Object3D, PlaneGeometry } from 'three'
import { INVENTIONS_DANS_L_ORDRE } from '../../../shared/avenir'
import { useEtat } from '../etat'
import { NIVEAU_DE_L_EAU } from './agencement'
import { ConstructionsSurLaCarte } from './ConstructionsSurLaCarte'
import {
  bruit,
  CONSTRUCTIONS_SUR_LA_CARTE,
  hauteurDuTerrain,
  NIVEAU_EN_2026,
  niveauDeLaMer,
  transition,
} from './relief'
import { cameraEnRoute, tempsDuMonde, useCinematique, useFin } from './temps'

const TAILLE_DU_TERRAIN = 1800
const DECOUPAGE_DU_TERRAIN = 300
const CENTRE_DU_TERRAIN: [number, number] = [-7, -12]

export function Carte() {
  return (
    <group>
      <PiloteDuTemps />
      <Terrain />
      <Arbres />
      <Glaciers />
      <ConstructionsSurLaCarte />
    </group>
  )
}

// Fait glisser le niveau de la mer et la fonte des glaciers vers ce que demande l'état du visiteur.
function PiloteDuTemps() {
  useFrame((_, delta) => {
    const { visiteur } = useEtat.getState()
    const { etape, definirEtape } = useFin.getState()

    const dansLePasse = visiteur?.dansLePasse ?? false
    // La mer attend que la caméra soit arrivée au-dessus de la nouvelle invention.
    const enAttente = cameraEnRoute() ? 1 : 0
    const nombreDInventions = (visiteur?.inventionsSurLaCarte.length ?? 0) - enAttente

    const niveauVise = niveauDeLaMer(dansLePasse, nombreDInventions)
    const fonteVisee = dansLePasse ? nombreDInventions / INVENTIONS_DANS_L_ORDRE.length : 1

    let vitesse = 1.2
    if (useCinematique.getState().invention) {
      vitesse = 0.6
    }
    if (etape === 'engloutissement') {
      vitesse = 0.3
    }
    const facteur = 1 - Math.exp(-Math.min(delta, 0.1) * vitesse)

    tempsDuMonde.niveauDeLEau += (niveauVise - tempsDuMonde.niveauDeLEau) * facteur
    tempsDuMonde.fonteDesGlaciers += (fonteVisee - tempsDuMonde.fonteDesGlaciers) * facteur

    if (etape === 'engloutissement' && Math.abs(niveauVise - tempsDuMonde.niveauDeLEau) < 0.3) {
      definirEtape('terminee')
    }
  })

  return null
}

const SABLE = new Color('#b9ae90')
const HERBE = new Color('#8d9b70')
const HERBE_SOMBRE = new Color('#6f7f58')
const ROCHE = new Color('#a8a596')
const FOND_MARIN = new Color('#6b6a5f')

function couleurDuSol(x: number, z: number, hauteur: number, couleur: Color) {
  const verdure = transition(NIVEAU_EN_2026 - 1, NIVEAU_EN_2026 + 5, hauteur)
  couleur.lerpColors(SABLE, HERBE, verdure)
  couleur.lerp(HERBE_SOMBRE, (bruit(x / 35, z / 35) * 0.5 + 0.5) * 0.6 * verdure)
  couleur.lerp(ROCHE, transition(-8, -4, hauteur) * 0.7)
  couleur.lerp(FOND_MARIN, transition(NIVEAU_EN_2026 - 3, -55, hauteur))
}

function Terrain() {
  const geometrie = useMemo(() => {
    const plan = new PlaneGeometry(TAILLE_DU_TERRAIN, TAILLE_DU_TERRAIN, DECOUPAGE_DU_TERRAIN, DECOUPAGE_DU_TERRAIN)
    plan.rotateX(-Math.PI / 2)
    plan.translate(CENTRE_DU_TERRAIN[0], 0, CENTRE_DU_TERRAIN[1])

    const positions = plan.attributes.position
    const couleurs = new Float32Array(positions.count * 3)
    const couleur = new Color()

    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i)
      const z = positions.getZ(i)
      const hauteur = hauteurDuTerrain(x, z)
      positions.setY(i, hauteur)
      couleurDuSol(x, z, hauteur, couleur)
      couleur.toArray(couleurs, i * 3)
    }

    plan.setAttribute('color', new BufferAttribute(couleurs, 3))
    plan.computeVertexNormals()
    return plan
  }, [])

  useEffect(() => () => geometrie.dispose(), [geometrie])

  return (
    <mesh geometry={geometrie}>
      <meshStandardMaterial vertexColors roughness={1} flatShading />
    </mesh>
  )
}

function hasard(graine: number): number {
  const x = Math.sin(graine * 78.233) * 43758.5453
  return x - Math.floor(x)
}

const NOMBRE_D_ARBRES = 500
const HAUTEUR_D_UN_ARBRE = 4.5

function Arbres() {
  const arbres = useMemo(() => {
    const geometrie = new ConeGeometry(1.4, HAUTEUR_D_UN_ARBRE, 6)
    geometrie.translate(0, HAUTEUR_D_UN_ARBRE / 2, 0)

    const foret = new InstancedMesh(geometrie, undefined, NOMBRE_D_ARBRES)
    const repere = new Object3D()
    let nombre = 0

    for (let i = 0; nombre < NOMBRE_D_ARBRES && i < NOMBRE_D_ARBRES * 4; i++) {
      const angle = hasard(i) * Math.PI * 2
      const distance = 45 + hasard(i + 1000) * 230
      const x = CENTRE_DU_TERRAIN[0] + Math.cos(angle) * distance
      const z = CENTRE_DU_TERRAIN[1] + Math.sin(angle) * distance
      const sol = hauteurDuTerrain(x, z)

      const procheDUneConstruction = CONSTRUCTIONS_SUR_LA_CARTE.some(
        (construction) => Math.hypot(construction.position[0] - x, construction.position[2] - z) < 14,
      )
      if (sol < NIVEAU_EN_2026 + 1 || procheDUneConstruction) {
        continue
      }

      const taille = 0.7 + hasard(i + 2000) * 0.8
      const etirement = taille * (0.9 + hasard(i + 3000) * 0.5)

      // Dans le présent, aucun arbre ne doit dépasser de la mer.
      const cime = sol - 0.3 + HAUTEUR_D_UN_ARBRE * etirement
      if (cime > NIVEAU_DE_L_EAU - 1.5) {
        continue
      }

      repere.position.set(x, sol - 0.3, z)
      repere.scale.set(taille, etirement, taille)
      repere.updateMatrix()
      foret.setMatrixAt(nombre, repere.matrix)
      nombre++
    }

    foret.count = nombre
    foret.computeBoundingSphere()
    return foret
  }, [])

  return (
    <primitive object={arbres}>
      <meshStandardMaterial attach="material" color="#566a4b" roughness={1} flatShading />
    </primitive>
  )
}

// Des chaînes de sommets enneigés tout autour, au loin. Chaque chaîne compte trois pics.
// Chaque glacier a son moment : certains fondent dès les premières inventions, les derniers
// disparaissent au grand départ.
const NOMBRE_DE_CHAINES = 26
const DUREE_DE_LA_FONTE = 0.35

const GLACIERS = Array.from({ length: NOMBRE_DE_CHAINES }, (_, chaine) => {
  const angle = (chaine / NOMBRE_DE_CHAINES) * Math.PI * 2 + hasard(chaine + 40) * 0.2
  const distance = 340 + hasard(chaine + 50) * 260

  return [-1, 0, 1].map((rang) => {
    const graine = chaine * 3 + rang
    const decalage = rang * (35 + hasard(graine + 80) * 15)
    return {
      x: CENTRE_DU_TERRAIN[0] + Math.cos(angle) * distance - Math.sin(angle) * decalage,
      z: CENTRE_DU_TERRAIN[1] + Math.sin(angle) * distance + Math.cos(angle) * decalage,
      largeur: 30 + hasard(graine + 60) * 30,
      hauteur: (rang === 0 ? 70 : 45) + hasard(graine + 70) * 30,
      fonduA: DUREE_DE_LA_FONTE + hasard(graine + 90) * (1 - DUREE_DE_LA_FONTE),
    }
  })
}).flat()

const PIED_DES_GLACIERS = -58

function Glaciers() {
  const glaciers = useMemo(() => {
    const cone = new ConeGeometry(1, 1, 9)
    cone.translate(0, 0.5, 0)

    const maillage = new InstancedMesh(cone, undefined, GLACIERS.length)
    maillage.frustumCulled = false
    return maillage
  }, [])

  const repere = useMemo(() => new Object3D(), [])

  useFrame(() => {
    GLACIERS.forEach((glacier, index) => {
      const debutDeLaFonte = glacier.fonduA - DUREE_DE_LA_FONTE
      const reste = 1 - Math.min(Math.max((tempsDuMonde.fonteDesGlaciers - debutDeLaFonte) / DUREE_DE_LA_FONTE, 0), 1)
      const largeur = glacier.largeur * (0.4 + 0.6 * reste)

      repere.position.set(glacier.x, PIED_DES_GLACIERS, glacier.z)
      repere.scale.set(largeur, Math.max(glacier.hauteur * reste, 0.001), largeur)
      repere.updateMatrix()
      glaciers.setMatrixAt(index, repere.matrix)
    })
    glaciers.instanceMatrix.needsUpdate = true
  })

  return (
    <primitive object={glaciers}>
      <meshStandardMaterial attach="material" color="#edf2f4" roughness={0.6} flatShading />
    </primitive>
  )
}
