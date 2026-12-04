import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { Euler, PerspectiveCamera, Vector3 } from 'three'
import { PointerLockControls } from 'three/examples/jsm/controls/PointerLockControls.js'
import { estDebloquee } from '../../../shared/progression'
import {
  type Cible,
  commencerLaVisite,
  libererLaSouris,
  memeCible,
  mettreEnPause,
  type Teleportation,
  useEtat,
} from '../etat'
import { useReglages } from '../reglages'
import {
  DISTANCE_D_INTERACTION,
  EMPLACEMENTS_DES_OEUVRES,
  HAUTEUR_DE_LA_ROUE,
  HAUTEUR_DES_YEUX,
  POINT_REGARDE_AU_DEPART,
  POSITION_DE_DEPART,
  POSITION_DU_GARDIEN,
  POSITIONS_DES_JEUX,
} from './agencement'
import { creerObstacles, eloignerDesObstacles } from './collisions'
import { HAUTEUR_DE_L_OEUVRE } from './Oeuvre'
import { retenirLaPositionDuJoueur } from './positionDuJoueur'
import { useCinematique, useFin } from './temps'

const VITESSE_DE_MARCHE = 4.5
const VITESSE_DE_COURSE = 8
const PAS_MAXIMUM = 0.15
const SENSIBILITE_DE_LA_SOURIS = 0.003
const LIMITE_DU_REGARD = Math.PI / 2 - 0.05
const VITESSE_DU_SAUT = 4.6
const GRAVITE = 14

type PointDInteraction = {
  cible: Cible
  x: number
  z: number
  hauteurDuRegard: number
}

const TOUCHES = {
  avancer: ['KeyW', 'ArrowUp'],
  reculer: ['KeyS', 'ArrowDown'],
  gauche: ['KeyA', 'ArrowLeft'],
  droite: ['KeyD', 'ArrowRight'],
  courir: ['ShiftLeft', 'ShiftRight'],
  sauter: ['Space'],
}

function creerPointsDInteraction(): PointDInteraction[] {
  const points: PointDInteraction[] = EMPLACEMENTS_DES_OEUVRES.map((emplacement) => ({
    cible: { type: 'oeuvre', id: emplacement.id },
    x: emplacement.position[0],
    z: emplacement.position[2],
    hauteurDuRegard: HAUTEUR_DE_L_OEUVRE - 0.2,
  }))

  points.push({
    cible: { type: 'gardien' },
    x: POSITION_DU_GARDIEN[0],
    z: POSITION_DU_GARDIEN[2],
    hauteurDuRegard: 1.75,
  })

  points.push(
    {
      cible: { type: 'jeu', id: 'roulette' },
      x: POSITIONS_DES_JEUX.roulette[0],
      z: POSITIONS_DES_JEUX.roulette[2],
      hauteurDuRegard: HAUTEUR_DE_LA_ROUE,
    },
    {
      cible: { type: 'jeu', id: 'vingtAns' },
      x: POSITIONS_DES_JEUX.vingtAns[0],
      z: POSITIONS_DES_JEUX.vingtAns[2],
      hauteurDuRegard: 0.9,
    },
    {
      cible: { type: 'jeu', id: 'archive' },
      x: POSITIONS_DES_JEUX.archive[0],
      z: POSITIONS_DES_JEUX.archive[2],
      hauteurDuRegard: 0.9,
    },
    {
      cible: { type: 'jeu', id: 'avenir' },
      x: POSITIONS_DES_JEUX.avenir[0],
      z: POSITIONS_DES_JEUX.avenir[2],
      hauteurDuRegard: 1.15,
    },
  )
  return points
}

export function Joueur() {
  const { camera, gl } = useThree()
  const touchesEnfoncees = useRef(new Set<string>())

  const definirCible = useEtat((etat) => etat.definirCible)
  const ouvrirPanneau = useEtat((etat) => etat.ouvrirPanneau)
  const panneau = useEtat((etat) => etat.panneau)

  const obstacles = useMemo(creerObstacles, [])
  const pointsDInteraction = useMemo(creerPointsDInteraction, [])
  const directionAvant = useMemo(() => new Vector3(), [])
  const directionDroite = useMemo(() => new Vector3(), [])
  const deplacement = useMemo(() => new Vector3(), [])
  const saut = useRef({ hauteur: 0, vitesse: 0 })

  const champDeVision = useReglages((reglages) => reglages.champDeVision)
  const sensibilite = useReglages((reglages) => reglages.sensibilite)

  const controles = useMemo(() => new PointerLockControls(camera, gl.domElement), [camera, gl])

  function peutBouger(): boolean {
    const { ecran, panneau, visiteSansVerrou } = useEtat.getState()
    if (ecran !== 'visite' || panneau) {
      return false
    }
    return controles.isLocked || visiteSansVerrou
  }

  useEffect(() => {
    camera.position.set(...POSITION_DE_DEPART)
    camera.lookAt(...POINT_REGARDE_AU_DEPART)
  }, [camera])

  useEffect(() => {
    if (camera instanceof PerspectiveCamera) {
      camera.fov = champDeVision
      camera.updateProjectionMatrix()
    }
  }, [camera, champDeVision])

  useEffect(() => {
    controles.pointerSpeed = sensibilite
  }, [controles, sensibilite])

  useEffect(() => {
    const auVerrouillage = () => {
      commencerLaVisite(false)
    }
    const auDeverrouillage = () => {
      touchesEnfoncees.current.clear()
      mettreEnPause()
    }

    controles.connect(gl.domElement)
    controles.addEventListener('lock', auVerrouillage)
    controles.addEventListener('unlock', auDeverrouillage)

    return () => {
      controles.removeEventListener('lock', auVerrouillage)
      controles.removeEventListener('unlock', auDeverrouillage)
      controles.disconnect()
    }
  }, [controles, gl])

  useEffect(() => {
    const appui = (evenement: KeyboardEvent) => {
      touchesEnfoncees.current.add(evenement.code)

      if (TOUCHES.sauter.includes(evenement.code) && peutBouger()) {
        evenement.preventDefault()
      }

      if (evenement.code === 'KeyE' && peutBouger()) {
        const cible = useEtat.getState().cible
        if (cible) {
          ouvrirPanneau(cible)
          libererLaSouris()
        }
      }
    }
    const relache = (evenement: KeyboardEvent) => {
      touchesEnfoncees.current.delete(evenement.code)
    }

    window.addEventListener('keydown', appui)
    window.addEventListener('keyup', relache)
    return () => {
      window.removeEventListener('keydown', appui)
      window.removeEventListener('keyup', relache)
    }
  }, [controles, ouvrirPanneau])

  useEffect(() => {
    const regard = new Euler(0, 0, 0, 'YXZ')
    let boutonEnfonce = false

    const appuyer = () => {
      boutonEnfonce = true
    }
    const relacher = () => {
      boutonEnfonce = false
    }
    const regarderAutour = (evenement: PointerEvent) => {
      if (!boutonEnfonce || controles.isLocked || !peutBouger()) {
        return
      }
      const vitesseDuRegard = SENSIBILITE_DE_LA_SOURIS * useReglages.getState().sensibilite
      regard.setFromQuaternion(camera.quaternion)
      regard.y -= evenement.movementX * vitesseDuRegard
      regard.x -= evenement.movementY * vitesseDuRegard
      regard.x = Math.max(-LIMITE_DU_REGARD, Math.min(LIMITE_DU_REGARD, regard.x))
      camera.quaternion.setFromEuler(regard)
    }

    gl.domElement.addEventListener('pointerdown', appuyer)
    window.addEventListener('pointerup', relacher)
    window.addEventListener('pointermove', regarderAutour)
    return () => {
      gl.domElement.removeEventListener('pointerdown', appuyer)
      window.removeEventListener('pointerup', relacher)
      window.removeEventListener('pointermove', regarderAutour)
    }
  }, [camera, gl, controles])

  useEffect(() => {
    if (!panneau) {
      return
    }
    const point = pointsDInteraction.find((p) => memeCible(p.cible, panneau))
    if (point) {
      camera.lookAt(point.x, point.hauteurDuRegard, point.z)
    }
  }, [panneau, pointsDInteraction, camera])

  useFrame((_, delta) => {
    // Pendant une cinématique, c'est elle qui tient la caméra.
    if (useCinematique.getState().invention || useFin.getState().etape !== 'aucune') {
      return
    }

    const teleportation = useEtat.getState().teleportation
    if (teleportation) {
      teleporter(teleportation)
    }

    if (peutBouger()) {
      deplacer(Math.min(delta, 0.1))
    }
    sauter(Math.min(delta, 0.1))
    chercherCeQuiEstProche()
    retenirLaPositionDuJoueur(camera)
  })

  function teleporter({ position, regard }: Teleportation) {
    const arrivee = { x: position[0], z: position[1] }
    eloignerDesObstacles(arrivee, obstacles)

    saut.current = { hauteur: 0, vitesse: 0 }
    camera.position.set(arrivee.x, HAUTEUR_DES_YEUX, arrivee.z)
    camera.lookAt(regard[0], HAUTEUR_DES_YEUX, regard[1])

    useEtat.getState().demanderTeleportation(null)
  }

  function estEnfoncee(touches: string[]): boolean {
    return touches.some((touche) => touchesEnfoncees.current.has(touche))
  }

  function deplacer(delta: number) {
    const avant = Number(estEnfoncee(TOUCHES.avancer)) - Number(estEnfoncee(TOUCHES.reculer))
    const cote = Number(estEnfoncee(TOUCHES.droite)) - Number(estEnfoncee(TOUCHES.gauche))
    if (avant === 0 && cote === 0) {
      return
    }

    camera.getWorldDirection(directionAvant)
    directionAvant.y = 0
    directionAvant.normalize()
    directionDroite.crossVectors(directionAvant, camera.up)

    const vitesse = estEnfoncee(TOUCHES.courir) ? VITESSE_DE_COURSE : VITESSE_DE_MARCHE
    deplacement
      .set(0, 0, 0)
      .addScaledVector(directionAvant, avant)
      .addScaledVector(directionDroite, cote)
      .normalize()
      .multiplyScalar(vitesse * delta)

    const nombreDePas = Math.ceil(deplacement.length() / PAS_MAXIMUM)
    const position = { x: camera.position.x, z: camera.position.z }

    for (let pas = 0; pas < nombreDePas; pas++) {
      position.x += deplacement.x / nombreDePas
      position.z += deplacement.z / nombreDePas
      eloignerDesObstacles(position, obstacles)
    }

    camera.position.x = position.x
    camera.position.z = position.z
  }

  function sauter(delta: number) {
    const etatDuSaut = saut.current
    const auSol = etatDuSaut.hauteur === 0

    if (auSol && estEnfoncee(TOUCHES.sauter) && peutBouger()) {
      etatDuSaut.vitesse = VITESSE_DU_SAUT
    }

    etatDuSaut.vitesse -= GRAVITE * delta
    etatDuSaut.hauteur = Math.max(0, etatDuSaut.hauteur + etatDuSaut.vitesse * delta)
    if (etatDuSaut.hauteur === 0) {
      etatDuSaut.vitesse = 0
    }

    camera.position.y = HAUTEUR_DES_YEUX + etatDuSaut.hauteur
  }

  function chercherCeQuiEstProche() {
    let plusProche: PointDInteraction | null = null
    let meilleureDistance = Infinity

    const visiteur = useEtat.getState().visiteur
    for (const point of pointsDInteraction) {
      // Une œuvre encore derrière son rideau ne se regarde pas.
      if (point.cible.type === 'oeuvre' && !estDebloquee(visiteur, point.cible.id)) {
        continue
      }
      const distance = Math.hypot(camera.position.x - point.x, camera.position.z - point.z)
      if (distance < DISTANCE_D_INTERACTION && distance < meilleureDistance) {
        plusProche = point
        meilleureDistance = distance
      }
    }
    definirCible(plusProche ? plusProche.cible : null)
  }

  return null
}
