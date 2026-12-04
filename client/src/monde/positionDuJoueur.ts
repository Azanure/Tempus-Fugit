import { type Camera, Vector3 } from 'three'
import { POINT_REGARDE_AU_DEPART, POSITION_DE_DEPART } from './agencement'

// Où se tient le visiteur et vers où il regarde, vus de haut : le plan du musée les lit.
export const positionDuJoueur = {
  x: POSITION_DE_DEPART[0],
  z: POSITION_DE_DEPART[2],
  regardX: POINT_REGARDE_AU_DEPART[0] - POSITION_DE_DEPART[0],
  regardZ: POINT_REGARDE_AU_DEPART[2] - POSITION_DE_DEPART[2],
}

const direction = new Vector3()

export function retenirLaPositionDuJoueur(camera: Camera) {
  camera.getWorldDirection(direction)
  positionDuJoueur.x = camera.position.x
  positionDuJoueur.z = camera.position.z
  if (Math.hypot(direction.x, direction.z) > 0.01) {
    positionDuJoueur.regardX = direction.x
    positionDuJoueur.regardZ = direction.z
  }
}
