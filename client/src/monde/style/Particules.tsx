import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { AdditiveBlending, BufferGeometry, Color, Float32BufferAttribute, ShaderMaterial } from 'three'
import { mouvementsReduits } from '../../reglages'
import { DIRECTION_DU_SOLEIL, HAUTEUR_DU_HALL, PUITS_DE_LUMIERE_DU_HALL } from '../agencement'
import { hasard } from '../casino/outils'
import { heureActuelle } from './heures'

const NOMBRE_DE_GRAINS = 700
const PART_DES_LUCIOLES = 0.16

const OR = new Color('#ffdc9c')
const VERT_LUCIOLE = new Color('#d8ff8a')

// Le jour, les grains flottent dans le rayon qui tombe du puits de lumière.
function positionDansLeRayon(i: number): [number, number, number] {
  const puits = PUITS_DE_LUMIERE_DU_HALL
  const hauteur = 0.3 + hasard(i + 0.21) * (HAUTEUR_DU_HALL - 1)
  const descente = HAUTEUR_DU_HALL - hauteur
  const x = puits.x[0] + hasard(i + 0.33) * (puits.x[1] - puits.x[0])
  const z = puits.z[0] + hasard(i + 0.57) * (puits.z[1] - puits.z[0])
  const glissement = descente / DIRECTION_DU_SOLEIL.y
  return [x - DIRECTION_DU_SOLEIL.x * glissement, hauteur, z - DIRECTION_DU_SOLEIL.z * glissement]
}

// La nuit, les lucioles se promènent à hauteur d'homme dans tout le hall.
function positionDeLuciole(i: number): [number, number, number] {
  return [-14 + hasard(i + 0.71) * 18, 0.4 + hasard(i + 0.83) * 2.6, -22 + hasard(i + 0.97) * 44]
}

function creerLesGrains(): BufferGeometry {
  const positions: number[] = []
  const positionsDeNuit: number[] = []
  const graines: number[] = []

  for (let i = 0; i < NOMBRE_DE_GRAINS; i++) {
    positions.push(...positionDansLeRayon(i))
    positionsDeNuit.push(...positionDeLuciole(i))
    graines.push(hasard(i + 0.05))
  }

  const geometrie = new BufferGeometry()
  geometrie.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometrie.setAttribute('positionDeNuit', new Float32BufferAttribute(positionsDeNuit, 3))
  geometrie.setAttribute('graine', new Float32BufferAttribute(graines, 1))
  return geometrie
}

// Tout le mouvement est calculé par la carte graphique : rien n'est recopié à chaque image.
function creerLeMateriau(): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      temps: { value: 0 },
      nuit: { value: 0 },
      couleurDuJour: { value: OR },
      couleurDeNuit: { value: VERT_LUCIOLE },
      partDesLucioles: { value: PART_DES_LUCIOLES },
    },
    vertexShader: /* glsl */ `
      uniform float temps;
      uniform float nuit;
      uniform float partDesLucioles;
      attribute vec3 positionDeNuit;
      attribute float graine;
      varying float eclat;

      void main() {
        vec3 p = mix(position, positionDeNuit, nuit);
        float t = temps * mix(0.12, 0.35, nuit) + graine * 40.0;
        float amplitude = mix(0.35, 1.4, nuit);
        p.x += sin(t * 1.3) * amplitude;
        p.y += sin(t * 0.9 + graine * 6.0) * amplitude * 0.5;
        p.z += cos(t * 1.1) * amplitude;

        float luciole = step(graine, partDesLucioles);
        float clignote = 0.5 + 0.5 * sin(temps * (1.5 + graine * 2.0) + graine * 30.0);
        eclat = mix(0.4, luciole * clignote * clignote, nuit);

        vec4 positionVue = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = mix(0.026, 0.09, nuit) * 600.0 / -positionVue.z;
        gl_Position = projectionMatrix * positionVue;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float nuit;
      uniform vec3 couleurDuJour;
      uniform vec3 couleurDeNuit;
      varying float eclat;

      void main() {
        float d = length(gl_PointCoord - 0.5);
        float disque = smoothstep(0.5, 0.0, d);
        vec3 couleur = mix(couleurDuJour, couleurDeNuit, nuit);
        gl_FragColor = vec4(couleur * disque * eclat, 1.0);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    toneMapped: false,
  })
}

export function Particules() {
  const geometrie = useMemo(creerLesGrains, [])
  const materiau = useMemo(creerLeMateriau, [])

  useFrame((_, delta) => {
    if (!mouvementsReduits()) {
      materiau.uniforms.temps.value += delta
    }
    materiau.uniforms.nuit.value = Math.min(1, Math.max(0, (heureActuelle.etoiles - 0.4) / 0.6))
  })

  useEffect(() => {
    return () => {
      geometrie.dispose()
      materiau.dispose()
    }
  }, [geometrie, materiau])

  return <points geometry={geometrie} material={materiau} frustumCulled={false} />
}
