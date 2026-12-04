import {
  MINI_JEU_FLOTTAISON,
  coupleDeLaMaison,
  deNiveau,
  type DonneesFlottaison,
  type Maison,
} from '../../shared/miniJeux/flottaison'
import type { LigneDeBilan } from '../../shared/miniJeux/types'
import { ErreurDeVisite } from '../visiteurs'
import { exigerUneDureeMinimale, lireListe, melanger, pluriel } from './outils'
import type { ModuleDeMiniJeu, PartieEnCours } from './types'

const DUREE_MINIMALE_PAR_MAISON = 2500

type Secret = {
  maisons: Maison[]
}

function placesLibres(maison: Maison): number[] {
  const { demiLargeur } = MINI_JEU_FLOTTAISON
  const places: number[] = []
  for (let place = -demiLargeur; place <= demiLargeur; place++) {
    if (place !== maison.fixe.place) {
      places.push(place)
    }
  }
  return places
}

function peutEtreEquilibree(maison: Maison, posees: number[] = []): boolean {
  if (posees.length === maison.meubles.length) {
    return deNiveau(maison, posees, MINI_JEU_FLOTTAISON.tolerance)
  }
  return placesLibres(maison)
    .filter((place) => !posees.includes(place))
    .some((place) => peutEtreEquilibree(maison, [...posees, place]))
}

function tirerUneMaison(): Maison {
  const { catalogue, chargesFixes, demiLargeur, meublesParMaison } = MINI_JEU_FLOTTAISON
  const charge = melanger(chargesFixes)[0]
  const place = melanger([-demiLargeur, -demiLargeur + 1, demiLargeur - 1, demiLargeur])[0]
  return {
    fixe: { ...charge, place },
    meubles: melanger(catalogue).slice(0, meublesParMaison),
  }
}

function tirerUneMaisonEquilibrable(): Maison {
  let maison = tirerUneMaison()
  while (!peutEtreEquilibree(maison)) {
    maison = tirerUneMaison()
  }
  return maison
}

function lirePlaces(valeur: unknown, maison: Maison): number[] {
  const libres = placesLibres(maison)
  const valide =
    Array.isArray(valeur) &&
    valeur.length <= maison.meubles.length &&
    valeur.every((place, rang) => libres.includes(place) && valeur.indexOf(place) === rang)
  if (!valide) {
    throw new ErreurDeVisite('Cette partie a envoyé des places impossibles.')
  }
  return valeur as number[]
}

function penche(couple: number): string {
  if (couple === 0) {
    return 'parfaitement de niveau'
  }
  if (Math.abs(couple) <= MINI_JEU_FLOTTAISON.tolerance) {
    return 'de niveau'
  }
  return `penche à ${couple > 0 ? 'droite' : 'gauche'} (${Math.abs(couple)})`
}

function ligneDeLaMaison(maison: Maison, places: number[] | undefined, rang: number): LigneDeBilan {
  const titre = `Maison ${rang + 1}`
  if (!places || places.length < maison.meubles.length) {
    return { texte: `${titre} : meubles pas tous posés quand l'eau est arrivée`, juste: false }
  }
  const couple = coupleDeLaMaison(maison, places)
  return {
    texte: `${titre} : ${penche(couple)}`,
    juste: deNiveau(maison, places, MINI_JEU_FLOTTAISON.tolerance),
  }
}

function verifier(partie: PartieEnCours<Secret>, reponse: unknown) {
  const { maisons } = partie.secret
  const envoyees = lireListe(reponse, 'places', maisons.length)
  const places = envoyees.map((valeur, rang) => lirePlaces(valeur, maisons[rang]))
  exigerUneDureeMinimale(partie, places.length * DUREE_MINIMALE_PAR_MAISON)

  const lignes = maisons.map((maison, rang) => ligneDeLaMaison(maison, places[rang], rang))
  const droites = lignes.filter((ligne) => ligne.juste).length

  return {
    reussi: droites >= MINI_JEU_FLOTTAISON.maisonsAReussir,
    score: droites,
    scoreMaximum: maisons.length,
    bilan: `${pluriel(droites, 'maison')} de niveau sur ${maisons.length}.`,
    lignes,
  }
}

export const miniJeuFlottaison: ModuleDeMiniJeu<DonneesFlottaison, Secret> = {
  textes: MINI_JEU_FLOTTAISON,

  commencer() {
    const { demiLargeur, tolerance, maisonsAReussir, secondesParMaison } = MINI_JEU_FLOTTAISON
    const maisons = Array.from({ length: MINI_JEU_FLOTTAISON.maisons }, tirerUneMaisonEquilibrable)
    return {
      donnees: { maisons, demiLargeur, tolerance, maisonsAReussir, secondesParMaison },
      secret: { maisons },
    }
  },

  verifier,
}
