import { Text } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import {
  BoxGeometry,
  type BufferGeometry,
  CircleGeometry,
  Color,
  CylinderGeometry,
  type InstancedMesh,
  Matrix4,
  type Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RingGeometry,
  SphereGeometry,
  Vector3,
} from 'three'
import type { IdentifiantDeJeu } from '../../../../shared/jeux'
import { POLICE_DES_TITRES, POLICE_DU_TEXTE_MOYENNE } from '../../polices'
import { mouvementsReduits } from '../../reglages'
import {
  ENSEIGNE_DU_CASINO,
  HAUTEUR_DU_HALL,
  type Position,
  POSITIONS_DES_JEUX,
  RAYON_DES_TABLES_RONDES,
  TAILLE_DE_LA_TABLE_DE_DES,
  TAPIS_DU_CASINO,
} from '../agencement'
import { BOIS_SOMBRE, LAITON } from '../materiaux'
import { fusionner, materiauDeLueur, type Piece, useApproche } from './outils'
import { creerTextureDeFaisceau, creerTextureDeHalo, creerTextureDuTapis } from './textures'

const VERS_L_OUEST = -Math.PI / 2
const ZONE = TAPIS_DU_CASINO
const LARGEUR_DU_TAPIS = ZONE.x[1] - ZONE.x[0]
const PROFONDEUR_DU_TAPIS = ZONE.z[1] - ZONE.z[0]
const CENTRE_DU_TAPIS: Position = [(ZONE.x[0] + ZONE.x[1]) / 2, 0, (ZONE.z[0] + ZONE.z[1]) / 2]
const DESSUS_DU_TAPIS = 0.016
const RETRAIT_DU_LISERE = 0.3

function bande(de: [number, number], a: [number, number], largeur: number): Piece {
  const longueur = Math.hypot(a[0] - de[0], a[1] - de[1])
  return {
    geometrie: new BoxGeometry(longueur, 0.002, largeur),
    position: [(de[0] + a[0]) / 2, DESSUS_DU_TAPIS + 0.001, (de[1] + a[1]) / 2],
    rotation: [0, -Math.atan2(a[1] - de[1], a[0] - de[0]), 0],
  }
}

function rectangle(centre: [number, number], largeur: number, profondeur: number, epaisseur: number): Piece[] {
  const [x, z] = centre
  const gauche = x - largeur / 2
  const droite = x + largeur / 2
  const haut = z - profondeur / 2
  const bas = z + profondeur / 2
  return [
    bande([gauche - epaisseur / 2, haut], [droite + epaisseur / 2, haut], epaisseur),
    bande([gauche - epaisseur / 2, bas], [droite + epaisseur / 2, bas], epaisseur),
    bande([gauche, haut], [gauche, bas], epaisseur),
    bande([droite, haut], [droite, bas], epaisseur),
  ]
}

function anneauAuSol(id: IdentifiantDeJeu, rayon: number): Piece {
  const [x, , z] = POSITIONS_DES_JEUX[id]
  return {
    geometrie: new RingGeometry(rayon, rayon + 0.03, 96),
    position: [x, DESSUS_DU_TAPIS + 0.0015, z],
    rotation: [-Math.PI / 2, 0, 0],
  }
}

function centreDe(id: IdentifiantDeJeu): [number, number] {
  return [POSITIONS_DES_JEUX[id][0], POSITIONS_DES_JEUX[id][2]]
}

const GEOMETRIE_DES_INCRUSTATIONS = fusionner([
  ...rectangle(
    [CENTRE_DU_TAPIS[0], CENTRE_DU_TAPIS[2]],
    LARGEUR_DU_TAPIS - RETRAIT_DU_LISERE * 2,
    PROFONDEUR_DU_TAPIS - RETRAIT_DU_LISERE * 2,
    0.025,
  ),
  anneauAuSol('roulette', RAYON_DES_TABLES_RONDES + 0.38),
  anneauAuSol('roulette', RAYON_DES_TABLES_RONDES + 0.46),
  anneauAuSol('vingtAns', RAYON_DES_TABLES_RONDES + 0.38),
  anneauAuSol('vingtAns', RAYON_DES_TABLES_RONDES + 0.46),
  ...rectangle(centreDe('archive'), TAILLE_DE_LA_TABLE_DE_DES[0] + 0.76, TAILLE_DE_LA_TABLE_DE_DES[2] + 0.76, 0.03),
  ...rectangle(centreDe('archive'), TAILLE_DE_LA_TABLE_DE_DES[0] + 0.92, TAILLE_DE_LA_TABLE_DE_DES[2] + 0.92, 0.012),
])

export function Tapis() {
  const materiau = useMemo(() => {
    const texture = creerTextureDuTapis()
    texture.repeat.set(LARGEUR_DU_TAPIS / 1.2, PROFONDEUR_DU_TAPIS / 1.2)
    return new MeshStandardMaterial({ map: texture, roughness: 1 })
  }, [])
  const bordure = 0.06

  return (
    <group>
      <group position={CENTRE_DU_TAPIS}>
        <mesh position={[0, 0.006, 0]} material={LAITON} receiveShadow>
          <boxGeometry args={[LARGEUR_DU_TAPIS + bordure * 2, 0.012, PROFONDEUR_DU_TAPIS + bordure * 2]} />
        </mesh>
        <mesh position={[0, DESSUS_DU_TAPIS / 2, 0]} material={materiau} receiveShadow>
          <boxGeometry args={[LARGEUR_DU_TAPIS, DESSUS_DU_TAPIS, PROFONDEUR_DU_TAPIS]} />
        </mesh>
      </group>
      <mesh geometry={GEOMETRIE_DES_INCRUSTATIONS} material={LAITON} receiveShadow />
    </group>
  )
}

const GEOMETRIES_DES_CONTOURS: Record<IdentifiantDeJeu, BufferGeometry> = {
  roulette: fusionner([anneauAuSol('roulette', RAYON_DES_TABLES_RONDES + 0.415)]),
  vingtAns: fusionner([anneauAuSol('vingtAns', RAYON_DES_TABLES_RONDES + 0.415)]),
  archive: fusionner(
    rectangle(centreDe('archive'), TAILLE_DE_LA_TABLE_DE_DES[0] + 0.84, TAILLE_DE_LA_TABLE_DE_DES[2] + 0.84, 0.03),
  ),
  avenir: fusionner(rectangle(centreDe('avenir'), 1.3, 2.4, 0.03)),
}

// Le liseré du poste visé s'allume au sol, entre ses deux filets de laiton.
export function ContourDApproche({ id }: { id: IdentifiantDeJeu }) {
  const contour = useRef<Mesh>(null)
  const approche = useApproche(id)
  const materiau = useMemo(
    () => new MeshBasicMaterial({ color: '#ffd38f', transparent: true, opacity: 0, depthWrite: false, toneMapped: false }),
    [],
  )

  useFrame(() => {
    materiau.opacity = approche.current
    if (contour.current) {
      contour.current.visible = approche.current > 0.01
    }
  })

  return <mesh ref={contour} geometry={GEOMETRIES_DES_CONTOURS[id]} material={materiau} visible={false} />
}

const HAUTEUR_DES_SUSPENSIONS = 3.3
const LONGUEUR_DU_CABLE = HAUTEUR_DU_HALL - HAUTEUR_DES_SUSPENSIONS
const LONGUEUR_DU_FAISCEAU = 2.1

const GEOMETRIE_DE_LA_SUSPENSION = fusionner([
  { geometrie: new CylinderGeometry(0.006, 0.006, LONGUEUR_DU_CABLE, 6), position: [0, LONGUEUR_DU_CABLE / 2, 0] },
  { geometrie: new CylinderGeometry(0.08, 0.38, 0.3, 48, 1, true), position: [0, 0.15, 0] },
  { geometrie: new CylinderGeometry(0.03, 0.03, 0.06, 16), position: [0, 0.32, 0] },
  { geometrie: new SphereGeometry(0.025, 12, 8), position: [0, 0.37, 0] },
])
const GEOMETRIE_DU_DIFFUSEUR = new CircleGeometry(0.36, 48).rotateX(Math.PI / 2).translate(0, 0.02, 0)
const GEOMETRIE_DU_FAISCEAU = new CylinderGeometry(0.36, 1.15, LONGUEUR_DU_FAISCEAU, 48, 1, true).translate(
  0,
  -LONGUEUR_DU_FAISCEAU / 2,
  0,
)
const GEOMETRIE_DE_LA_FLAQUE = new CircleGeometry(1, 64).rotateX(-Math.PI / 2)

type ProprietesDeSuspension = {
  id: IdentifiantDeJeu
  hauteurDuPlateau: number
  flaque: [number, number]
}

// Chaque suspension pose une flaque de lumière chaude sur sa table, plus vive quand on s'approche.
export function Suspension({ id, hauteurDuPlateau, flaque }: ProprietesDeSuspension) {
  const [x, , z] = POSITIONS_DES_JEUX[id]
  const approche = useApproche(id)

  const materiaux = useMemo(
    () => ({
      diffuseur: new MeshBasicMaterial({ color: '#fff2d6', toneMapped: false }),
      faisceau: materiauDeLueur(creerTextureDeFaisceau(), '#ffe2b0', 0.05),
      flaque: materiauDeLueur(creerTextureDeHalo(), '#ffdca6', 0.2),
    }),
    [],
  )

  useFrame(() => {
    const proche = approche.current
    materiaux.diffuseur.color.setRGB(1, 0.95, 0.84).multiplyScalar(0.85 + proche * 0.3)
    materiaux.faisceau.opacity = 0.035 + proche * 0.06
    materiaux.flaque.opacity = 0.38 + proche * 0.42
  })

  return (
    <group>
      <group position={[x, HAUTEUR_DES_SUSPENSIONS, z]}>
        <mesh geometry={GEOMETRIE_DE_LA_SUSPENSION} material={LAITON} castShadow />
        <mesh geometry={GEOMETRIE_DU_DIFFUSEUR} material={materiaux.diffuseur} />
        <mesh geometry={GEOMETRIE_DU_FAISCEAU} material={materiaux.faisceau} />
      </group>
      <mesh
        geometry={GEOMETRIE_DE_LA_FLAQUE}
        material={materiaux.flaque}
        position={[x, hauteurDuPlateau + 0.006, z]}
        scale={[flaque[0], 1, flaque[1]]}
      />
    </group>
  )
}

const LARGEUR_DE_L_ENSEIGNE = 5.4
const HAUTEUR_DE_L_ENSEIGNE = 1.05
const AMPOULES_PAR_RANG = 19

const GEOMETRIE_DU_PANNEAU = new BoxGeometry(LARGEUR_DE_L_ENSEIGNE, HAUTEUR_DE_L_ENSEIGNE, 0.08)

function geometrieDuLaitonDeLEnseigne() {
  const demiLargeur = LARGEUR_DE_L_ENSEIGNE / 2
  const demiHauteur = HAUTEUR_DE_L_ENSEIGNE / 2
  const hauteurDesCables = HAUTEUR_DU_HALL - ENSEIGNE_DU_CASINO[1] - demiHauteur
  const filet = (largeur: number, hauteur: number, x: number, y: number): Piece => ({
    geometrie: new BoxGeometry(largeur, hauteur, 0.02),
    position: [x, y, 0.045],
  })

  return fusionner([
    filet(LARGEUR_DE_L_ENSEIGNE + 0.04, 0.035, 0, demiHauteur),
    filet(LARGEUR_DE_L_ENSEIGNE + 0.04, 0.035, 0, -demiHauteur),
    filet(0.035, HAUTEUR_DE_L_ENSEIGNE, -demiLargeur, 0),
    filet(0.035, HAUTEUR_DE_L_ENSEIGNE, demiLargeur, 0),
    filet(LARGEUR_DE_L_ENSEIGNE - 0.3, 0.006, 0, demiHauteur - 0.2),
    filet(LARGEUR_DE_L_ENSEIGNE - 0.3, 0.006, 0, -demiHauteur + 0.2),
    filet(0.8, 0.004, 0, -0.17),
    ...[-1, 1].map((cote) => ({
      geometrie: new CylinderGeometry(0.006, 0.006, hauteurDesCables, 6),
      position: [cote * (demiLargeur - 0.4), demiHauteur + hauteurDesCables / 2, 0] as Position,
    })),
  ])
}

const GEOMETRIE_DU_LAITON_DE_L_ENSEIGNE = geometrieDuLaitonDeLEnseigne()
const GEOMETRIE_DU_FILET_LUMINEUX = new BoxGeometry(LARGEUR_DE_L_ENSEIGNE - 0.4, 0.014, 0.014)

export function Enseigne() {
  const filetLumineux = useMemo(() => new MeshBasicMaterial({ color: '#ffe3b0', toneMapped: false }), [])

  return (
    <group position={ENSEIGNE_DU_CASINO} rotation-y={VERS_L_OUEST}>
      <mesh geometry={GEOMETRIE_DU_PANNEAU} material={BOIS_SOMBRE} />
      <mesh geometry={GEOMETRIE_DU_LAITON_DE_L_ENSEIGNE} material={LAITON} />
      <mesh
        geometry={GEOMETRIE_DU_FILET_LUMINEUX}
        material={filetLumineux}
        position={[0, -HAUTEUR_DE_L_ENSEIGNE / 2 - 0.03, 0.02]}
      />
      <Text
        font={POLICE_DES_TITRES}
        fontSize={0.46}
        position={[0, 0.06, 0.046]}
        color="#e2c891"
        anchorY="middle"
      >
        Jouer avec l'avenir
      </Text>
      <Text
        font={POLICE_DU_TEXTE_MOYENNE}
        fontSize={0.09}
        letterSpacing={0.32}
        position={[0, -0.27, 0.046]}
        color="#bda57a"
        anchorY="middle"
      >
        LE SALON DE JEU DU MUSÉE · 2026 — 2046
      </Text>
    </group>
  )
}

type Ampoule = { position: Vector3; taille: number; phase: number }

// Des petites lumières encastrées au bord du tapis et une rangée d'ampoules autour de l'enseigne.
function creerLesAmpoules(): Ampoule[] {
  const ampoules: Ampoule[] = []

  const gauche = ZONE.x[0] + RETRAIT_DU_LISERE
  const droite = ZONE.x[1] - RETRAIT_DU_LISERE
  const haut = ZONE.z[0] + RETRAIT_DU_LISERE
  const bas = ZONE.z[1] - RETRAIT_DU_LISERE
  const coins: [number, number][] = [
    [gauche, bas],
    [gauche, haut],
    [droite, haut],
    [droite, bas],
  ]
  const perimetre = 2 * (droite - gauche + bas - haut)
  const nombre = Math.round(perimetre / 1.2)

  for (let i = 0; i < nombre; i++) {
    let reste = (i / nombre) * perimetre
    for (let cote = 0; cote < 4; cote++) {
      const de = coins[cote]
      const a = coins[(cote + 1) % 4]
      const longueur = Math.hypot(a[0] - de[0], a[1] - de[1])
      if (reste <= longueur) {
        const part = reste / longueur
        ampoules.push({
          position: new Vector3(de[0] + (a[0] - de[0]) * part, DESSUS_DU_TAPIS, de[1] + (a[1] - de[1]) * part),
          taille: 1,
          phase: (i / nombre) * 6,
        })
        break
      }
      reste -= longueur
    }
  }

  const [x, y, z] = ENSEIGNE_DU_CASINO
  for (const rang of [-1, 1]) {
    for (let i = 0; i < AMPOULES_PAR_RANG; i++) {
      const lateral = (i / (AMPOULES_PAR_RANG - 1) - 0.5) * (LARGEUR_DE_L_ENSEIGNE - 0.2)
      ampoules.push({
        position: new Vector3(x - 0.06, y + rang * (HAUTEUR_DE_L_ENSEIGNE / 2 - 0.1), z + lateral),
        taille: 1.1,
        phase: (i / AMPOULES_PAR_RANG) * 2 + (rang > 0 ? 0 : 1),
      })
    }
  }

  return ampoules
}

const GEOMETRIE_DE_L_AMPOULE = new SphereGeometry(0.026, 12, 8)
const COULEUR_DES_AMPOULES = new Color('#ffd59a')

export function Ampoules() {
  const maillage = useRef<InstancedMesh>(null)
  const ampoules = useMemo(creerLesAmpoules, [])
  const materiau = useMemo(() => new MeshBasicMaterial({ toneMapped: false }), [])
  const couleur = useMemo(() => new Color(), [])

  useLayoutEffect(() => {
    const instances = maillage.current
    if (!instances) {
      return
    }
    const matrice = new Matrix4()
    ampoules.forEach((ampoule, index) => {
      matrice.makeScale(ampoule.taille, ampoule.taille, ampoule.taille).setPosition(ampoule.position)
      instances.setMatrixAt(index, matrice)
      instances.setColorAt(index, COULEUR_DES_AMPOULES)
    })
    instances.computeBoundingSphere()
  }, [ampoules])

  useFrame(({ clock }) => {
    const instances = maillage.current
    if (!instances) {
      return
    }
    const fige = mouvementsReduits()
    const temps = clock.getElapsedTime()

    ampoules.forEach((ampoule, index) => {
      const vague = fige ? 0.7 : 0.5 + 0.5 * Math.sin(temps * 1.3 - ampoule.phase * Math.PI)
      instances.setColorAt(index, couleur.copy(COULEUR_DES_AMPOULES).multiplyScalar(0.45 + vague * 0.55))
    })
    if (instances.instanceColor) {
      instances.instanceColor.needsUpdate = true
    }
  })

  return <instancedMesh ref={maillage} args={[GEOMETRIE_DE_L_AMPOULE, materiau, ampoules.length]} />
}
