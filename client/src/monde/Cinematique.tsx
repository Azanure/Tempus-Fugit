import { useFrame, useThree } from '@react-three/fiber'
import { useRef } from 'react'
import { Matrix4, Quaternion, Vector3 } from 'three'
import { mouvementsReduits } from '../reglages'
import { CONSTRUCTIONS } from './constructions'
import { CONSTRUCTIONS_SUR_LA_CARTE, POSITION_DE_LA_LUNE } from './relief'
import {
  DUREE_DE_LA_CINEMATIQUE,
  DUREE_DE_L_OBSERVATION,
  DUREE_DU_VOL,
  tempsDeLaCinematique,
  tempsDuMonde,
  useCinematique,
} from './temps'

export const DUREE_DE_LA_SORTIE = 2.8
const FORCE_DU_TREMBLEMENT = 0.35

type PointDeVue = {
  position: Vector3
  orientation: Quaternion
}

function regarder(depuis: Vector3, vers: Vector3): PointDeVue {
  const matrice = new Matrix4().lookAt(depuis, vers, new Vector3(0, 1, 0))
  return { position: depuis, orientation: new Quaternion().setFromRotationMatrix(matrice) }
}

// On se place du côté extérieur de la colline (ou de la baie), en hauteur, pour que les autres
// constructions restent derrière l'invention et qu'on voie aussi le rivage en contrebas.
function pointDeVueSur(invention: string): PointDeVue | null {
  const emplacement = CONSTRUCTIONS_SUR_LA_CARTE.find((candidat) => candidat.id === invention)
  const construction = CONSTRUCTIONS[invention]
  if (!emplacement || !construction) {
    return null
  }

  if (construction.lieu === 'ciel') {
    const lune = new Vector3(...POSITION_DE_LA_LUNE)
    return regarder(lune.clone().add(new Vector3(-380, -60, 20)), lune)
  }

  const [x, sol, z] = emplacement.position
  const pied = construction.lieu === 'mer' ? tempsDuMonde.niveauDeLEau : sol
  const versLExterieur = new Vector3(x - emplacement.centre[0], 0, z - emplacement.centre[1])
  if (versLExterieur.length() < 1) {
    versLExterieur.set(-x, 0, -z)
  }
  versLExterieur.normalize()
  const recul = construction.taille * 1.3 + 24

  const camera = new Vector3(x, pied, z)
    .addScaledVector(versLExterieur, recul)
    .add(new Vector3(0, construction.taille * 0.6 + 14, 0))
  const cible = new Vector3(x, pied + construction.taille * 0.3, z)
  return regarder(camera, cible)
}

function adoucir(t: number): number {
  const borne = Math.min(Math.max(t, 0), 1)
  return borne * borne * (3 - 2 * borne)
}

export function Cinematique() {
  const { camera } = useThree()
  const depart = useRef<PointDeVue | null>(null)
  const arrivee = useRef<PointDeVue | null>(null)

  useFrame(() => {
    const { invention, terminer } = useCinematique.getState()
    if (!invention) {
      depart.current = null
      return
    }

    if (!depart.current) {
      depart.current = { position: camera.position.clone(), orientation: camera.quaternion.clone() }
      arrivee.current = pointDeVueSur(invention)
    }

    const t = tempsDeLaCinematique()
    if (!arrivee.current || t >= DUREE_DE_LA_CINEMATIQUE) {
      camera.position.copy(depart.current.position)
      camera.quaternion.copy(depart.current.orientation)
      terminer()
      return
    }

    // Avec les mouvements réduits, la caméra passe d'un point de vue à l'autre sans voler.
    const sansMouvement = mouvementsReduits()
    const finDeLObservation = DUREE_DU_VOL + DUREE_DE_L_OBSERVATION
    let avancee: number
    if (sansMouvement) {
      avancee = t < finDeLObservation ? 1 : 0
    } else if (t < DUREE_DU_VOL) {
      avancee = adoucir(t / DUREE_DU_VOL)
    } else if (t < finDeLObservation) {
      avancee = 1
    } else {
      avancee = 1 - adoucir((t - finDeLObservation) / DUREE_DU_VOL)
    }

    camera.position.lerpVectors(depart.current.position, arrivee.current.position, avancee)
    camera.quaternion.slerpQuaternions(depart.current.orientation, arrivee.current.orientation, avancee)

    // Le sol tremble pendant que l'invention sort de terre.
    const pendantLaSortie = (t - DUREE_DU_VOL) / DUREE_DE_LA_SORTIE
    const surTerre = CONSTRUCTIONS[invention]?.lieu !== 'ciel'
    if (!sansMouvement && surTerre && pendantLaSortie > 0 && pendantLaSortie < 1) {
      const force = FORCE_DU_TREMBLEMENT * (1 - pendantLaSortie)
      camera.position.x += (Math.random() - 0.5) * force
      camera.position.y += (Math.random() - 0.5) * force
      camera.position.z += (Math.random() - 0.5) * force
    }
  })

  return null
}
