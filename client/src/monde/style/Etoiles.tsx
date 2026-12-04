import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { BufferGeometry, Float32BufferAttribute, type Points, PointsMaterial } from 'three'
import { hasard } from '../casino/outils'
import { heureActuelle } from './heures'

const NOMBRE_D_ETOILES = 1400
const RAYON_DE_LA_VOUTE = 1400

function creerLaVoute(): BufferGeometry {
  const positions: number[] = []
  const couleurs: number[] = []

  for (let i = 0; i < NOMBRE_D_ETOILES; i++) {
    const angle = hasard(i + 0.17) * Math.PI * 2
    const hauteur = 0.02 + hasard(i + 0.43) * 0.98
    const rayonAuSol = Math.sqrt(1 - hauteur * hauteur)
    positions.push(
      Math.cos(angle) * rayonAuSol * RAYON_DE_LA_VOUTE,
      hauteur * RAYON_DE_LA_VOUTE,
      Math.sin(angle) * rayonAuSol * RAYON_DE_LA_VOUTE,
    )

    const eclat = 0.35 + Math.pow(hasard(i + 0.71), 3) * 0.65
    const chaleur = hasard(i + 0.89) * 0.12
    couleurs.push(eclat, eclat * (1 - chaleur * 0.3), eclat * (1 - chaleur))
  }

  const geometrie = new BufferGeometry()
  geometrie.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometrie.setAttribute('color', new Float32BufferAttribute(couleurs, 3))
  return geometrie
}

export function Etoiles() {
  const voute = useRef<Points>(null)
  const geometrie = useMemo(creerLaVoute, [])
  const materiau = useMemo(
    () =>
      new PointsMaterial({
        size: 2,
        sizeAttenuation: false,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        fog: false,
        opacity: 0,
      }),
    [],
  )

  useFrame(({ camera }) => {
    if (!voute.current) {
      return
    }
    materiau.opacity = heureActuelle.etoiles
    voute.current.visible = heureActuelle.etoiles > 0.01
    voute.current.position.copy(camera.position)
  })

  return <points ref={voute} geometry={geometrie} material={materiau} visible={false} frustumCulled={false} />
}
