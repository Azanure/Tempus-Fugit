import { useFrame } from '@react-three/fiber'
import { type Ref, useEffect, useMemo, useRef } from 'react'
import { Color, type Mesh, PlaneGeometry, ShaderMaterial, Vector4 } from 'three'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import {
  NIVEAU_DE_L_EAU,
  SOCLE_DU_BATIMENT,
  TERRASSE,
  type Rectangle,
} from './agencement'
import { creerShaderDeLEau } from './shaderDeLEau'
import { heureActuelle } from './style/heures'
import { tempsDuMonde } from './temps'
import { creerTextureDeVagues } from './textures'

const Z_OU_L_EAU_DEVIENT_VISIBLE = -20
const IMAGES_ENTRE_DEUX_REFLETS = 10

// Le fond sombre qu'on devine à travers l'eau : assez bas pour laisser voir les marches.
const PROFONDEUR_DU_FOND = 2.5

// Les marches de la terrasse descendent dans l'eau : celle-ci les recouvre à partir d'ici.
const MARCHES_HORS_DE_L_EAU: Rectangle = { x: TERRASSE.x, z: [-48.7, TERRASSE.z[1]] }

const COULEUR_PROFONDE = new Color('#0c2f36')
const COULEUR_CLAIRE = new Color('#2f7a76')
const COULEUR_DE_L_ECUME = new Color('#eef1ec')

function rectangleEnVecteur(zone: Rectangle): Vector4 {
  return new Vector4(zone.x[0], zone.z[0], zone.x[1], zone.z[1])
}

export function Eau() {
  const fond = useRef<Mesh>(null)

  const eau = useMemo(() => {
    const surface = new Reflector(new PlaneGeometry(3000, 3000), {
      textureWidth: 512,
      textureHeight: 512,
      multisample: 0,
      clipBias: 0.003,
      shader: creerShaderDeLEau(),
    })
    surface.rotation.x = -Math.PI / 2
    surface.position.y = NIVEAU_DE_L_EAU

    const materiau = surface.material as ShaderMaterial
    materiau.transparent = true
    materiau.fog = true

    const uniformes = materiau.uniforms
    uniformes.carteDesVagues.value = creerTextureDeVagues()
    uniformes.zonesHorsDeLEau.value = [
      rectangleEnVecteur(SOCLE_DU_BATIMENT),
      rectangleEnVecteur(MARCHES_HORS_DE_L_EAU),
    ]

    return surface
  }, [])

  useEffect(() => {
    const dessinerLeReflet = eau.onBeforeRender
    let compteurDImages = 0

    eau.onBeforeRender = (renderer, scene, camera, geometrie, materiau, groupe) => {
      compteurDImages++
      const eauBienVisible = camera.position.z < Z_OU_L_EAU_DEVIENT_VISIBLE
      const refletUtile = eauBienVisible || compteurDImages % IMAGES_ENTRE_DEUX_REFLETS === 0
      if (!refletUtile) {
        return
      }

      dessinerLeReflet.call(eau, renderer, scene, camera, geometrie, materiau, groupe)
    }

    return () => {
      eau.onBeforeRender = dessinerLeReflet
    }
  }, [eau])

  useFrame((_, delta) => {
    const materiau = eau.material as ShaderMaterial
    materiau.uniforms.temps.value += delta
    suivreLHeure(materiau)

    const niveau = tempsDuMonde.niveauDeLEau
    eau.position.y = niveau
    if (fond.current) {
      fond.current.position.y = niveau - PROFONDEUR_DU_FOND
    }
  })

  return (
    <>
      <primitive object={eau} />
      <FondDeLEau ref={fond} />
    </>
  )
}

function suivreLHeure(materiau: ShaderMaterial) {
  const uniformes = materiau.uniforms
  const clarte = heureActuelle.clarteDeLEau
  uniformes.directionDuSoleil.value.copy(heureActuelle.directionDeLaLumiere)
  uniformes.couleurDuSoleil.value.copy(heureActuelle.couleurDeLaLumiere)
  uniformes.couleurProfonde.value.copy(COULEUR_PROFONDE).multiplyScalar(clarte)
  uniformes.couleurClaire.value.copy(COULEUR_CLAIRE).multiplyScalar(clarte)
  uniformes.couleurDeLEcume.value.copy(COULEUR_DE_L_ECUME).multiplyScalar(0.3 + clarte * 0.7)
}

// Ce qu'on aperçoit à travers l'eau quand on regarde vers le bas.
function FondDeLEau({ ref }: { ref: Ref<Mesh> }) {
  return (
    <mesh ref={ref} position-y={NIVEAU_DE_L_EAU - PROFONDEUR_DU_FOND} rotation-x={-Math.PI / 2}>
      {/* Découpé finement : en deux seuls triangles, sa diagonale dessinait une ligne sombre sur l'eau. */}
      <planeGeometry args={[3000, 3000, 64, 64]} />
      <meshBasicMaterial color="#0d2b30" />
    </mesh>
  )
}
