import { Environment, Lightformer } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import type { DirectionalLight, Fog, HemisphereLight } from 'three'
import { Sky } from 'three/examples/jsm/objects/Sky.js'
import { useEtat } from '../etat'
import { mouvementsReduits } from '../reglages'
import { Etoiles } from './style/Etoiles'
import { LampesDuSoir } from './style/LampesDuSoir'
import { copierLHeure, heureActuelle, heureDuJour, melangerLesHeures } from './style/heures'
import { useChoixActif } from './style/styleActif'

const ETENDUE_DES_OMBRES = 60
const TAILLE_DU_CIEL = 1000
const DISTANCE_DE_LA_LUMIERE = 100
const DUREE_DU_CHANGEMENT_D_HEURE = 1.6

function adoucir(part: number) {
  return part * part * (3 - 2 * part)
}

export function Ciel() {
  const gl = useThree((etat) => etat.gl)
  const scene = useThree((etat) => etat.scene)
  const idDeLHeure = useChoixActif('lumiere')

  const soleil = useRef<DirectionalLight>(null)
  const hemisphere = useRef<HemisphereLight>(null)
  const brume = useRef<Fog>(null)

  const ciel = useMemo(() => {
    const dome = new Sky()
    dome.scale.setScalar(TAILLE_DU_CIEL)
    return dome
  }, [])

  const depart = useMemo(() => copierLHeure(heureActuelle), [])
  const progression = useRef(0)

  useEffect(() => {
    Object.assign(depart, copierLHeure(heureActuelle))
    progression.current = 0
  }, [idDeLHeure, depart])

  function appliquerLHeure() {
    const heure = heureActuelle
    const uniformes = ciel.material.uniforms
    uniformes.sunPosition.value.copy(heure.soleilDansLeCiel)
    uniformes.turbidity.value = heure.turbidite
    uniformes.rayleigh.value = heure.rayleigh
    uniformes.mieCoefficient.value = heure.diffusion
    uniformes.mieDirectionalG.value = heure.directionDeLaDiffusion

    if (soleil.current) {
      soleil.current.position.copy(heure.directionDeLaLumiere).multiplyScalar(DISTANCE_DE_LA_LUMIERE)
      soleil.current.color.copy(heure.couleurDeLaLumiere)
      soleil.current.intensity = heure.intensiteDeLaLumiere
    }
    if (hemisphere.current) {
      hemisphere.current.color.copy(heure.cielDeLHemisphere)
      hemisphere.current.groundColor.copy(heure.solDeLHemisphere)
      hemisphere.current.intensity = heure.intensiteDeLHemisphere
    }
    if (brume.current) {
      brume.current.color.copy(heure.couleurDeLaBrume)
      brume.current.near = heure.debutDeLaBrume
      brume.current.far = heure.finDeLaBrume
    }

    scene.environmentIntensity = heure.environnement
    gl.toneMappingExposure = heure.exposition
    gl.shadowMap.needsUpdate = true
  }

  useFrame((_, delta) => {
    if (progression.current >= 1) {
      return
    }
    const duree = mouvementsReduits() ? 0 : DUREE_DU_CHANGEMENT_D_HEURE
    progression.current = duree === 0 ? 1 : Math.min(1, progression.current + delta / duree)

    melangerLesHeures(depart, heureDuJour(idDeLHeure), adoucir(progression.current), heureActuelle)
    appliquerLHeure()
  })

  return (
    <>
      <primitive object={ciel} />
      <Etoiles />
      <fog
        ref={brume}
        attach="fog"
        args={[heureActuelle.couleurDeLaBrume, heureActuelle.debutDeLaBrume, heureActuelle.finDeLaBrume]}
      />

      <directionalLight
        ref={soleil}
        position={heureActuelle.directionDeLaLumiere.clone().multiplyScalar(DISTANCE_DE_LA_LUMIERE)}
        intensity={heureActuelle.intensiteDeLaLumiere}
        color={heureActuelle.couleurDeLaLumiere}
        castShadow
        shadow-mapSize={[4096, 4096]}
        shadow-bias={-0.0003}
        shadow-normalBias={0.04}
        shadow-camera-left={-ETENDUE_DES_OMBRES}
        shadow-camera-right={ETENDUE_DES_OMBRES}
        shadow-camera-top={ETENDUE_DES_OMBRES}
        shadow-camera-bottom={-ETENDUE_DES_OMBRES}
        shadow-camera-near={1}
        shadow-camera-far={220}
      />
      <OmbresFigees />
      <hemisphereLight
        ref={hemisphere}
        args={[heureActuelle.cielDeLHemisphere, heureActuelle.solDeLHemisphere, heureActuelle.intensiteDeLHemisphere]}
      />
      <LampesDuSoir allumees={heureDuJour(idDeLHeure).lampes > 0} />

      <Environment resolution={256} environmentIntensity={heureActuelle.environnement}>
        <Lightformer
          form="rect"
          intensity={1.6}
          color="#ffffff"
          position={[0, 12, 0]}
          rotation-x={Math.PI / 2}
          scale={[40, 40, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1}
          color="#fff1dc"
          position={[25, 5, 0]}
          rotation-y={-Math.PI / 2}
          scale={[40, 10, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.6}
          color="#e4edf7"
          position={[-25, 5, 0]}
          rotation-y={Math.PI / 2}
          scale={[40, 10, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.1}
          color="#efe6d6"
          position={[0, -10, 0]}
          rotation-x={-Math.PI / 2}
          scale={[40, 40, 1]}
        />
      </Environment>
    </>
  )
}

function OmbresFigees() {
  const gl = useThree((etat) => etat.gl)
  const oeuvres = useEtat((etat) => etat.oeuvres)

  useEffect(() => {
    gl.shadowMap.autoUpdate = false
    gl.shadowMap.needsUpdate = true
  }, [gl, oeuvres])

  return null
}
