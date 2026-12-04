import { useThree } from '@react-three/fiber'
import { type RefObject, useEffect, useLayoutEffect } from 'react'
import { Euler, type InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three'
import { type Obstacles, obstaclesDuDecor } from '../collisions'

// Tant que l'objet est là, le visiteur ne peut pas le traverser.
export function useObstacles(obstacles: Obstacles) {
  useEffect(() => {
    obstaclesDuDecor.rectangles.push(...obstacles.rectangles)
    obstaclesDuDecor.cercles.push(...obstacles.cercles)

    return () => {
      obstaclesDuDecor.rectangles = obstaclesDuDecor.rectangles.filter((zone) => !obstacles.rectangles.includes(zone))
      obstaclesDuDecor.cercles = obstaclesDuDecor.cercles.filter((cercle) => !obstacles.cercles.includes(cercle))
    }
  }, [obstacles])
}

// Les ombres du musée sont calculées une fois pour toutes : il faut les refaire quand le décor change.
export function useOmbresAJour() {
  const gl = useThree((etat) => etat.gl)

  useEffect(() => {
    gl.shadowMap.needsUpdate = true
    return () => {
      gl.shadowMap.needsUpdate = true
    }
  }, [gl])
}

export type Placement = {
  position: [number, number, number]
  rotation?: number
  echelle?: number
}

export function usePlacements(maillage: RefObject<InstancedMesh | null>, placements: Placement[]) {
  useLayoutEffect(() => {
    const instances = maillage.current
    if (!instances) {
      return
    }

    const matrice = new Matrix4()
    const rotation = new Quaternion()
    const echelle = new Vector3()
    const position = new Vector3()

    placements.forEach((placement, index) => {
      rotation.setFromEuler(new Euler(0, placement.rotation ?? 0, 0))
      echelle.setScalar(placement.echelle ?? 1)
      position.set(...placement.position)
      instances.setMatrixAt(index, matrice.compose(position, rotation, echelle))
    })
    instances.instanceMatrix.needsUpdate = true
    instances.computeBoundingSphere()
  }, [maillage, placements])
}
