import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { PointLight } from 'three'
import { type Position, PLANS_DES_SALLES, centreDe } from '../agencement'
import { heureActuelle } from './heures'

const COULEUR_DES_LAMPES = '#ffcf94'
const HAUTEUR_DANS_LES_SALLES = 5.6

type Lampe = {
  position: Position
  intensite: number
  portee: number
}

const LAMPES_DU_HALL: Lampe[] = [
  { position: [-7, 7, 10], intensite: 70, portee: 26 },
  { position: [-7, 7, -10], intensite: 70, portee: 26 },
  { position: [0, 9, 0], intensite: 90, portee: 30 },
  { position: [8.5, 6, -2], intensite: 55, portee: 22 },
]

const LAMPES_DES_SALLES: Lampe[] = PLANS_DES_SALLES.map((plan) => {
  const [x, z] = centreDe(plan.zone)
  return { position: [x, HAUTEUR_DANS_LES_SALLES, z], intensite: 45, portee: 16 }
})

const LAMPES = [...LAMPES_DU_HALL, ...LAMPES_DES_SALLES]

// Le soir, le musée s'éclaire de l'intérieur. Ces lampes n'existent pas le jour : elles ne coûtent rien.
export function LampesDuSoir({ allumees }: { allumees: boolean }) {
  if (!allumees) {
    return null
  }
  return (
    <group>
      {LAMPES.map((lampe, index) => (
        <LampeDuSoir key={index} lampe={lampe} />
      ))}
    </group>
  )
}

function LampeDuSoir({ lampe }: { lampe: Lampe }) {
  const lumiere = useRef<PointLight>(null)

  useFrame(() => {
    if (lumiere.current) {
      lumiere.current.intensity = lampe.intensite * heureActuelle.lampes
    }
  })

  return (
    <pointLight
      ref={lumiere}
      position={lampe.position}
      color={COULEUR_DES_LAMPES}
      intensity={0}
      distance={lampe.portee}
      decay={2}
    />
  )
}
