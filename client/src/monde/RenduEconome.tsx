import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { type Cible, useEtat } from '../etat'
import { useCinematique, useFin } from './temps'

// Les panneaux qui recouvrent la scène : derrière eux, inutile de redessiner le musée 60 fois par seconde.
const PANNEAUX_QUI_RECOUVRENT_LA_SCENE: Cible['type'][] = ['oeuvre', 'plans', 'carnet']

// Quand la scène est cachée (pause, fiche, plan, carnet), on ne la redessine que si elle change de taille.
// La carte graphique se repose, et les mini-jeux ouverts dans la fiche ont toute la machine pour eux.
export function RenduEconome() {
  const definirLaBoucle = useThree((etat) => etat.setFrameloop)
  const redessiner = useThree((etat) => etat.invalidate)

  const recouverte = useEtat(
    (etat) =>
      etat.ecran === 'pause' ||
      (etat.panneau !== null && PANNEAUX_QUI_RECOUVRENT_LA_SCENE.includes(etat.panneau.type)),
  )
  const cinematique = useCinematique((etat) => etat.invention !== null)
  const finEnCours = useFin((etat) => etat.etape !== 'aucune')

  const auRepos = recouverte && !cinematique && !finEnCours

  useEffect(() => {
    definirLaBoucle(auRepos ? 'demand' : 'always')
    if (auRepos) {
      // Une dernière image, une fois la caméra tournée vers ce qu'on vient d'ouvrir.
      redessiner()
    }
  }, [auRepos, definirLaBoucle, redessiner])

  return null
}
