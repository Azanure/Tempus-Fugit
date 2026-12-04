import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Group } from 'three'

export function useRotationLente(vitesse = 0.3) {
  const objet = useRef<Group>(null)
  useFrame((_, delta) => {
    if (objet.current) {
      objet.current.rotation.y += delta * vitesse
    }
  })
  return objet
}
