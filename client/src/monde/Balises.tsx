import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { MeshBasicMaterial, OctahedronGeometry, type Group } from 'three'
import { BOUSSOLE } from '../../../shared/boutique'
import { estDebloquee, estDecouverte } from '../../../shared/progression'
import { useEtat } from '../etat'
import { EMPLACEMENTS_DES_OEUVRES } from './agencement'

const HAUTEUR_DES_BALISES = 2.4
const AMPLITUDE_DU_FLOTTEMENT = 0.08
const VITESSE_DU_FLOTTEMENT = 1.4
const VITESSE_DE_ROTATION = 0.6

const MOUVEMENTS_REDUITS = window.matchMedia('(prefers-reduced-motion: reduce)')

export function Balises() {
  const visiteur = useEtat((etat) => etat.visiteur)
  const groupe = useRef<Group>(null)

  const forme = useMemo(() => new OctahedronGeometry(0.09), [])
  const matiere = useMemo(() => new MeshBasicMaterial({ color: '#ffd98a', toneMapped: false }), [])

  const boussoleAchetee = visiteur?.ameliorations.includes(BOUSSOLE) ?? false

  const emplacements = EMPLACEMENTS_DES_OEUVRES.filter(
    (emplacement) => !estDecouverte(visiteur, emplacement.id) && estDebloquee(visiteur, emplacement.id),
  )

  useFrame(({ clock }) => {
    if (!groupe.current || MOUVEMENTS_REDUITS.matches) {
      return
    }
    const temps = clock.elapsedTime
    groupe.current.children.forEach((balise, index) => {
      balise.position.y = HAUTEUR_DES_BALISES + Math.sin(temps * VITESSE_DU_FLOTTEMENT + index) * AMPLITUDE_DU_FLOTTEMENT
      balise.rotation.y = temps * VITESSE_DE_ROTATION + index
    })
  })

  if (!boussoleAchetee) {
    return null
  }

  return (
    <group ref={groupe}>
      {emplacements.map((emplacement) => (
        <mesh
          key={emplacement.id}
          geometry={forme}
          material={matiere}
          position={[emplacement.position[0], HAUTEUR_DES_BALISES, emplacement.position[2]]}
          scale={[1, 1.6, 1]}
        />
      ))}
    </group>
  )
}
