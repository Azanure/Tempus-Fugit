import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { ConeGeometry, CylinderGeometry, type Group, MeshBasicMaterial } from 'three'
import { useEtat } from '../etat'
import { etapeDuGuide } from '../guide'
import { mouvementsReduits } from '../reglages'
import { useTutoriel } from '../tutoriel'

// Une flèche dorée flotte au-dessus de l'endroit où le guide envoie le visiteur.
// Elle se voit à travers les murs, pour qu'on la retrouve depuis n'importe quelle salle.

const GEOMETRIE_DE_LA_POINTE = new ConeGeometry(0.22, 0.42, 24).rotateX(Math.PI).translate(0, 0.21, 0)
const GEOMETRIE_DE_LA_TIGE = new CylinderGeometry(0.07, 0.07, 0.4, 12).translate(0, 0.62, 0)

const DOREE = new MeshBasicMaterial({
  color: '#f0b24a',
  toneMapped: false,
  depthTest: false,
  transparent: true,
  opacity: 0.95,
})

const AMPLITUDE = 0.15
const VITESSE = 2.4

export function FlecheDuGuide() {
  const visiteur = useEtat((etat) => etat.visiteur)
  const vus = useTutoriel((tutoriel) => tutoriel.vus)
  const fleche = useRef<Group>(null)

  const etape = etapeDuGuide(visiteur, vus)

  useFrame(({ clock }) => {
    if (!fleche.current || mouvementsReduits()) {
      return
    }
    const temps = clock.elapsedTime
    fleche.current.position.y = Math.sin(temps * VITESSE) * AMPLITUDE
    fleche.current.rotation.y = temps * 0.8
  })

  if (!etape) {
    return null
  }

  return (
    <group position={[etape.x, etape.hauteurDeLaFleche, etape.z]}>
      <group ref={fleche}>
        <mesh geometry={GEOMETRIE_DE_LA_POINTE} material={DOREE} renderOrder={10} />
        <mesh geometry={GEOMETRIE_DE_LA_TIGE} material={DOREE} renderOrder={10} />
      </group>
    </group>
  )
}
