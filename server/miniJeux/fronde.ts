import {
  ECART_MAXIMAL_DE_LA_LUNE,
  MINI_JEU_FRONDE,
  dansLaFenetre,
  ecartSurLeTour,
  largeurDeLaFenetre,
  type DonneesFronde,
} from '../../shared/miniJeux/fronde'
import type { LigneDeBilan } from '../../shared/miniJeux/types'
import { ErreurDeVisite } from '../visiteurs'
import { exigerUneDureeMinimale, lireListe, nombreAuHasard, pluriel } from './outils'
import type { ModuleDeMiniJeu, PartieEnCours } from './types'

// La capsule part à l'opposé de l'arc, puis le site montre la trajectoire avant l'essai suivant.
const DUREE_MINIMALE_PAR_ALLUMAGE = 1500

type Secret = {
  centres: number[]
}

function tirerLesCentres(): number[] {
  const centres: number[] = []
  for (let essai = 0; essai < MINI_JEU_FRONDE.essais; essai++) {
    centres.push(0.5 + nombreAuHasard(-ECART_MAXIMAL_DE_LA_LUNE, ECART_MAXIMAL_DE_LA_LUNE))
  }
  return centres
}

function lireAllumages(reponse: unknown): number[] {
  const allumages = lireListe(reponse, 'allumages', MINI_JEU_FRONDE.essais)
  const valides = allumages.every((position) => typeof position === 'number' && position >= 0 && position < 1)
  if (!valides) {
    throw new ErreurDeVisite('Cette partie a envoyé des positions impossibles.')
  }
  return allumages as number[]
}

function verdict(position: number, centre: number, largeur: number): string {
  if (dansLaFenetre(position, centre, largeur)) {
    return "dans l'arc doré"
  }
  return ecartSurLeTour(position, centre) < 0 ? 'trop tôt' : 'trop tard'
}

function verifier(partie: PartieEnCours<Secret>, reponse: unknown) {
  const { reussitesNecessaires, largeurInitiale, retrecissement } = MINI_JEU_FRONDE
  const allumages = lireAllumages(reponse)
  exigerUneDureeMinimale(partie, allumages.length * DUREE_MINIMALE_PAR_ALLUMAGE)

  let reussites = 0
  const lignes: LigneDeBilan[] = []

  for (const [rang, position] of allumages.entries()) {
    if (reussites >= reussitesNecessaires) {
      break
    }
    const centre = partie.secret.centres[rang]
    const largeur = largeurDeLaFenetre(largeurInitiale, retrecissement, reussites)
    const juste = dansLaFenetre(position, centre, largeur)
    if (juste) {
      reussites++
    }
    lignes.push({ texte: `Allumage ${rang + 1} : ${verdict(position, centre, largeur)}`, juste })
  }

  return {
    reussi: reussites >= reussitesNecessaires,
    score: reussites,
    scoreMaximum: reussitesNecessaires,
    bilan: `${pluriel(reussites, 'allumage')} réussi${reussites > 1 ? 's' : ''} sur ${reussitesNecessaires}, en ${pluriel(lignes.length, 'essai')}.`,
    lignes,
  }
}

export const miniJeuFronde: ModuleDeMiniJeu<DonneesFronde, Secret> = {
  textes: MINI_JEU_FRONDE,

  commencer() {
    const { titre, consigne, explication, ...reglesDuJeu } = MINI_JEU_FRONDE
    const centres = tirerLesCentres()
    return { donnees: { ...reglesDuJeu, centres }, secret: { centres } }
  },

  verifier,
}
