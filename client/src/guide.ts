import { estDecouverte, nomDeLaSalle, OEUVRES_DANS_L_ORDRE } from '../../shared/progression'
import { ACCUEIL_DU_GARDIEN, aVecu } from '../../shared/recit'
import type { Visiteur } from '../../shared/types'
import type { Cible } from './etat'
import { EMPLACEMENTS_DES_OEUVRES, POSITION_DU_GARDIEN, POSITIONS_DES_JEUX } from './monde/agencement'

// Les premiers pas de la visite : une flèche mène au gardien, à la première œuvre, puis au casino et au Pupitre.
export type EtapeDuGuide = {
  id: 'gardien' | 'premiereOeuvre' | 'casino' | 'pupitre'
  titre: string
  texte: string
  x: number
  z: number
  hauteurDeLaFleche: number
  facultative: boolean
}

const PREMIERE_OEUVRE = OEUVRES_DANS_L_ORDRE[0]
const EMPLACEMENT_DE_LA_PREMIERE_OEUVRE = EMPLACEMENTS_DES_OEUVRES.find(
  (emplacement) => emplacement.id === PREMIERE_OEUVRE.id,
)!

export function etapeDuGuide(visiteur: Visiteur | null, vus: string[]): EtapeDuGuide | null {
  if (!visiteur) {
    return null
  }

  if (!aVecu(visiteur, ACCUEIL_DU_GARDIEN)) {
    return {
      id: 'gardien',
      titre: 'Le gardien vous attend',
      texte: "Suivez la flèche jusqu'à l'accueil et parlez au gardien. Il vous dira où vous êtes, et pourquoi.",
      x: POSITION_DU_GARDIEN[0],
      z: POSITION_DU_GARDIEN[2],
      hauteurDeLaFleche: 2.6,
      facultative: false,
    }
  }

  if (!estDecouverte(visiteur, PREMIERE_OEUVRE.id)) {
    return {
      id: 'premiereOeuvre',
      titre: 'Votre première œuvre',
      texte:
        `Elle date de ${PREMIERE_OEUVRE.annee} et vous attend en ${nomDeLaSalle(PREMIERE_OEUVRE)}. ` +
        "Lisez sa fiche, puis réussissez son mini-jeu : l'œuvre suivante s'ouvrira.",
      x: EMPLACEMENT_DE_LA_PREMIERE_OEUVRE.position[0],
      z: EMPLACEMENT_DE_LA_PREMIERE_OEUVRE.position[2],
      hauteurDeLaFleche: 3.3,
      facultative: false,
    }
  }

  if (!vus.includes('casino')) {
    return {
      id: 'casino',
      titre: 'Le casino',
      texte:
        "Ici, on mise ses billets pour en gagner d'autres : la Roue des Marées, Vingt ans et la table d'ARCHIVE. " +
        'Les billets lèvent les voiles et paient la boutique du gardien.',
      x: POSITIONS_DES_JEUX.roulette[0],
      z: POSITIONS_DES_JEUX.roulette[2],
      hauteurDeLaFleche: 2.7,
      facultative: true,
    }
  }

  if (!vus.includes('pupitre')) {
    return {
      id: 'pupitre',
      titre: "Le Pupitre de l'Avenir",
      texte:
        "Il rembobine le monde jusqu'en 2026, puis le fait avancer avec vos découvertes. " +
        "Rien d'obligatoire : revenez-y quand vous voulez.",
      x: POSITIONS_DES_JEUX.avenir[0],
      z: POSITIONS_DES_JEUX.avenir[2],
      hauteurDeLaFleche: 2.5,
      facultative: true,
    }
  }

  return null
}

// Arriver devant une table du casino, ou devant le Pupitre, suffit à passer à l'étape suivante.
export function etapeAtteinte(etape: EtapeDuGuide, cible: Cible | null): boolean {
  if (cible?.type !== 'jeu') {
    return false
  }
  if (etape.id === 'casino') {
    return cible.id !== 'avenir'
  }
  return etape.id === 'pupitre' && cible.id === 'avenir'
}
