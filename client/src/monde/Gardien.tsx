import { useAnimations, useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import {
  AnimationMixer,
  LoopOnce,
  Mesh,
  Quaternion,
  Vector3,
  type AnimationAction,
  type Group,
  type Object3D,
} from 'three'
import { useEtat } from '../etat'
import { POSITION_DU_GARDIEN } from './agencement'

// Modèle « Business Man » de Quaternius (licence CC0), récupéré sur poly.pizza.
const MODELE_DU_GARDIEN = '/modeles/gardien.glb'

const ANIMATION_DE_REPOS = 'CharacterArmature|Idle'
const ANIMATION_DE_SALUT = 'CharacterArmature|Wave'

// Le gardien regarde vers +z : hocher la tête, c'est tourner autour de l'axe x.
const VERTICALE = new Vector3(0, 1, 0)
const AXE_DE_COTE = new Vector3(1, 0, 0)

const rotationDansLeMonde = new Quaternion()
const orientationDuParent = new Quaternion()

// Tourne un os autour d'un axe exprimé dans le repère du monde,
// par-dessus la pose que l'animation vient de lui donner.
function tournerDansLeMonde(os: Object3D, axe: Vector3, angle: number) {
  os.parent!.getWorldQuaternion(orientationDuParent)
  rotationDansLeMonde.setFromAxisAngle(axe, angle)

  const rotationLocale = orientationDuParent
    .clone()
    .invert()
    .multiply(rotationDansLeMonde)
    .multiply(orientationDuParent)

  os.quaternion.premultiply(rotationLocale)
}

export function Gardien() {
  const racine = useRef<Group>(null)
  const { scene, animations } = useGLTF(MODELE_DU_GARDIEN)
  const { actions, mixer } = useAnimations(animations, racine)
  const dialogueOuvert = useEtat((etat) => etat.panneau?.type === 'gardien')

  const os = useMemo(
    () => ({
      tete: scene.getObjectByName('Head')!,
      // Le chargeur glTF retire les points des noms : « LowerArm.R » devient « LowerArmR ».
      avantBras: scene.getObjectByName('LowerArmR')!,
    }),
    [scene],
  )

  const orientationDeLaTete = useRef(0)
  const envieDeParler = useRef(0)

  useEffect(() => {
    scene.traverse((objet) => {
      if (!(objet instanceof Mesh)) {
        return
      }
      objet.castShadow = true
    })
  }, [scene])

  useEffect(() => {
    actions[ANIMATION_DE_REPOS]?.play()
  }, [actions])

  useEffect(() => {
    const repos = actions[ANIMATION_DE_REPOS]
    const salut = actions[ANIMATION_DE_SALUT]
    if (!dialogueOuvert || !repos || !salut) {
      return
    }

    saluer(mixer, repos, salut)
  }, [dialogueOuvert, actions, mixer])

  useFrame(({ camera, clock }, delta) => {
    const temps = clock.getElapsedTime()

    const parle = useEtat.getState().gardienParle ? 1 : 0
    envieDeParler.current += (parle - envieDeParler.current) * Math.min(1, delta * 6)
    const parole = envieDeParler.current

    const versLeVisiteur = Math.atan2(
      camera.position.x - POSITION_DU_GARDIEN[0],
      camera.position.z - POSITION_DU_GARDIEN[2],
    )
    const angleVise = Math.max(-1, Math.min(1, versLeVisiteur))
    orientationDeLaTete.current += (angleVise - orientationDeLaTete.current) * Math.min(1, delta * 2)

    const hochement = parole * (0.04 + Math.sin(temps * 9) * 0.05)
    const geste = -parole * (0.75 + Math.sin(temps * 3.2) * 0.25)

    tournerDansLeMonde(os.tete, VERTICALE, orientationDeLaTete.current)
    tournerDansLeMonde(os.tete, AXE_DE_COTE, hochement)
    tournerDansLeMonde(os.avantBras, AXE_DE_COTE, geste)
  })

  return (
    <group ref={racine} position={POSITION_DU_GARDIEN}>
      <primitive object={scene} />
    </group>
  )
}

// Le gardien fait un signe de la main, puis revient tranquillement à sa pose de repos.
function saluer(mixer: AnimationMixer, repos: AnimationAction, salut: AnimationAction) {
  salut.reset()
  salut.setLoop(LoopOnce, 1)
  salut.clampWhenFinished = true
  salut.play()
  repos.crossFadeTo(salut, 0.3, false)

  function finDuSalut(evenement: { action: AnimationAction }) {
    if (evenement.action !== salut) {
      return
    }
    mixer.removeEventListener('finished', finDuSalut)
    repos.reset().play()
    salut.crossFadeTo(repos, 0.5, false)
  }

  mixer.addEventListener('finished', finDuSalut)
}

useGLTF.preload(MODELE_DU_GARDIEN)
