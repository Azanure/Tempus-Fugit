import { useFrame, useThree } from '@react-three/fiber'
import { useRef } from 'react'
import { Quaternion, Vector3 } from 'three'
import { mouvementsReduits } from '../reglages'
import { CONSTRUCTIONS } from './constructions'
import { CONSTRUCTIONS_SUR_LA_CARTE } from './relief'
import { altitudeDeLaFusee, type EtapeDeLaFin, useFin } from './temps'

const DUREE_DE_L_APPROCHE = 2
const RECUL_DEVANT_LE_PAS_DE_TIR = 95
const HAUTEUR_DU_PREMIER_POINT_DE_VUE = 22
const ALTITUDE_MAXIMALE = 200
const DEPASSEMENT_DU_PAS_DE_TIR = 70
const ALTITUDE_DU_DERNIER_REGARD = 140
const DUREE_DU_REGARD_VERS_LE_SOL = 6
const VITESSE_DE_LA_CAMERA = 1.6

const emplacementDuDepart = CONSTRUCTIONS_SUR_LA_CARTE.find((emplacement) => emplacement.id === 'grand-depart')
const PAS_DE_TIR = new Vector3(...(emplacementDuDepart?.position ?? [215, -6, -8]))
const HAUTEUR_DE_LA_FUSEE = CONSTRUCTIONS['grand-depart']?.taille ?? 40

// On regarde la fusée depuis le côté du musée : la Lune, à l'est, reste derrière elle.
const VERS_LE_MUSEE = new Vector3(-PAS_DE_TIR.x, 0, -PAS_DE_TIR.z).normalize()
const PREMIER_POINT_DE_VUE = PAS_DE_TIR.clone()
  .addScaledVector(VERS_LE_MUSEE, RECUL_DEVANT_LE_PAS_DE_TIR)
  .add(new Vector3(0, HAUTEUR_DU_PREMIER_POINT_DE_VUE, 0))
// La fusée partie, la caméra passe au-dessus du pas de tir et se retourne vers le musée :
// les collines disparaissent sous la mer, le musée reste seul.
const POINT_DE_VUE_DU_CIEL = PAS_DE_TIR.clone()
  .addScaledVector(VERS_LE_MUSEE, -DEPASSEMENT_DU_PAS_DE_TIR)
  .add(new Vector3(0, ALTITUDE_DU_DERNIER_REGARD, 0))
// On vise sous le musée et à côté : il reste au-dessus de la légende et à droite du texte final.
const VUE_SUR_LE_MONDE = new Vector3(0, -45, 100)

function adoucir(t: number): number {
  const borne = Math.min(Math.max(t, 0), 1)
  return borne * borne * (3 - 2 * borne)
}

function positionDeLaFusee(): Vector3 {
  return PAS_DE_TIR.clone().add(new Vector3(0, altitudeDeLaFusee() + HAUTEUR_DE_LA_FUSEE * 0.5, 0))
}

type Cadrage = {
  position: Vector3
  regard: Vector3
}

function cadrageVoulu(etape: EtapeDeLaFin, depuisLeDecollage: number, depuisLEngloutissement: number): Cadrage {
  if (etape === 'decollage') {
    const fusee = positionDeLaFusee()
    const montee = Math.min(Math.max(fusee.y - PREMIER_POINT_DE_VUE.y - 30, 0), ALTITUDE_MAXIMALE)
    const enApproche = depuisLeDecollage < DUREE_DE_L_APPROCHE
    return {
      position: PREMIER_POINT_DE_VUE.clone().add(new Vector3(0, enApproche ? 0 : montee, 0)),
      regard: fusee,
    }
  }

  const versLeSol = adoucir(depuisLEngloutissement / DUREE_DU_REGARD_VERS_LE_SOL)
  const regard = etape === 'engloutissement' ? positionDeLaFusee().lerp(VUE_SUR_LE_MONDE, versLeSol) : VUE_SUR_LE_MONDE
  return { position: POINT_DE_VUE_DU_CIEL.clone(), regard }
}

// Avec les mouvements réduits, pas de vol : deux plans fixes, le pas de tir puis le monde vu du ciel.
function cadrageSansMouvement(etape: EtapeDeLaFin): Cadrage {
  if (etape === 'decollage') {
    return { position: PREMIER_POINT_DE_VUE.clone(), regard: PAS_DE_TIR.clone().add(new Vector3(0, 60, 0)) }
  }
  return { position: POINT_DE_VUE_DU_CIEL.clone(), regard: VUE_SUR_LE_MONDE.clone() }
}

type PoseDuVisiteur = {
  position: Vector3
  orientation: Quaternion
}

export function CameraDeLaFin() {
  const { camera } = useThree()
  const poseDuVisiteur = useRef<PoseDuVisiteur | null>(null)
  const regardActuel = useRef(new Vector3())
  const debuts = useRef({ decollage: 0, engloutissement: 0 })
  const etapePrecedente = useRef<EtapeDeLaFin>('aucune')

  useFrame((etat, delta) => {
    const etape = useFin.getState().etape
    const maintenant = etat.clock.elapsedTime

    if (etape === 'aucune') {
      if (poseDuVisiteur.current) {
        camera.position.copy(poseDuVisiteur.current.position)
        camera.quaternion.copy(poseDuVisiteur.current.orientation)
        poseDuVisiteur.current = null
      }
      etapePrecedente.current = etape
      return
    }

    if (!poseDuVisiteur.current) {
      poseDuVisiteur.current = { position: camera.position.clone(), orientation: camera.quaternion.clone() }
      camera.getWorldDirection(regardActuel.current).multiplyScalar(10).add(camera.position)
      debuts.current = { decollage: maintenant, engloutissement: maintenant }
    }
    if (etape !== etapePrecedente.current && etape === 'engloutissement') {
      debuts.current.engloutissement = maintenant
    }
    etapePrecedente.current = etape

    if (mouvementsReduits()) {
      const plan = cadrageSansMouvement(etape)
      camera.position.copy(plan.position)
      camera.lookAt(plan.regard)
      return
    }

    const voulu = cadrageVoulu(
      etape,
      maintenant - debuts.current.decollage,
      maintenant - debuts.current.engloutissement,
    )
    const facteur = 1 - Math.exp(-Math.min(delta, 0.1) * VITESSE_DE_LA_CAMERA)
    camera.position.lerp(voulu.position, facteur)
    regardActuel.current.lerp(voulu.regard, Math.min(facteur * 2, 1))
    camera.lookAt(regardActuel.current)
  })

  return null
}
