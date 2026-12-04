import {
  MINI_JEU_COFFRAGE,
  kilosDeLaCouche,
  poserUneCouche,
  premiereCouche,
  type Couche,
  type DonneesCoffrage,
} from '../../shared/miniJeux/coffrage'
import type { LigneDeBilan } from '../../shared/miniJeux/types'
import { ErreurDeVisite } from '../visiteurs'
import { exigerUneDureeMinimale, lireListe, pluriel } from './outils'
import type { ModuleDeMiniJeu, PartieEnCours } from './types'

// Chaque couche part du bord de la scène : il lui faut au moins ce temps pour revenir au milieu.
const DUREE_MINIMALE_PAR_COUCHE = 600

function lireLesPositions(reponse: unknown): number[] {
  const { couches, largeurDeLaScene } = MINI_JEU_COFFRAGE
  const positions = lireListe(reponse, 'positions', couches)
  const valides = positions.every(
    (position) => typeof position === 'number' && position >= 0 && position <= largeurDeLaScene,
  )
  if (!valides) {
    throw new ErreurDeVisite('Cette partie a envoyé des positions impossibles.')
  }
  return positions as number[]
}

function verifier(partie: PartieEnCours<unknown>, reponse: unknown) {
  const { couches, largeurDeLaScene, largeurInitiale, tolerance, kilosParPixel } = MINI_JEU_COFFRAGE
  const positions = lireLesPositions(reponse)
  exigerUneDureeMinimale(partie, positions.length * DUREE_MINIMALE_PAR_COUCHE)

  let dessous: Couche = premiereCouche(largeurDeLaScene, largeurInitiale)
  let posees = 0
  let kilos = 0
  const lignes: LigneDeBilan[] = []

  for (const [rang, position] of positions.entries()) {
    const { couche, parfaite } = poserUneCouche(dessous, position, tolerance)
    if (!couche) {
      lignes.push({ texte: `Couche ${rang + 1} : tombée à côté`, juste: false })
      break
    }
    posees++
    kilos += kilosDeLaCouche(couche, kilosParPixel)
    const precision = parfaite ? 'parfaite' : `${Math.round(dessous.largeur - couche.largeur)} px perdus`
    lignes.push({ texte: `Couche ${rang + 1} : ${precision}, ${kilosDeLaCouche(couche, kilosParPixel)} kg de CO₂`, juste: true })
    dessous = couche
  }

  return {
    reussi: posees >= couches,
    score: posees,
    scoreMaximum: couches,
    bilan: `${pluriel(posees, 'couche')} sur ${couches}, ${kilos} kg de CO₂ gardés dans le béton.`,
    lignes,
  }
}

export const miniJeuCoffrage: ModuleDeMiniJeu<DonneesCoffrage, null> = {
  textes: MINI_JEU_COFFRAGE,

  commencer() {
    const { titre, consigne, explication, ...reglesDuJeu } = MINI_JEU_COFFRAGE
    return { donnees: reglesDuJeu, secret: null }
  },

  verifier,
}
