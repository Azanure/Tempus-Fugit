import {
  GRILLE,
  MINI_JEU_BALAYAGE,
  caseDeLaGrille,
  ecrire,
  type DonneesBalayage,
  type Selection,
} from '../../shared/miniJeux/balayage'
import { ErreurDeVisite } from '../visiteurs'
import { exigerUneDureeMinimale, lireChamp, lireListe, melanger, pluriel } from './outils'
import type { ModuleDeMiniJeu, PartieEnCours } from './types'

type Secret = {
  mot: string
}

const SELECTIONS_MAXIMUM = 120

function lireSelections(reponse: unknown): Selection[] {
  const selections = lireListe(reponse, 'selections', SELECTIONS_MAXIMUM).map((selection) => ({
    ligne: lireChamp(selection, 'ligne'),
    colonne: lireChamp(selection, 'colonne'),
  }))
  const valides = selections.every(
    (selection) =>
      Number.isInteger(selection.ligne) &&
      Number.isInteger(selection.colonne) &&
      caseDeLaGrille(GRILLE, selection as Selection) !== undefined,
  )
  if (!valides) {
    throw new ErreurDeVisite("Cette case n'existe pas sur le clavier.")
  }
  return selections as Selection[]
}

// Pour atteindre une case, le balayage passe au moins par toutes les lignes et les lettres qui la précèdent.
function dureeMinimale(selections: Selection[]): number {
  const pas = MINI_JEU_BALAYAGE.secondesParVitesse.rapide
  return selections.reduce((total, selection) => total + (selection.ligne + selection.colonne) * pas, 0)
}

function verifier(partie: PartieEnCours<Secret>, reponse: unknown) {
  const { mot } = partie.secret
  const selections = lireSelections(reponse)
  exigerUneDureeMinimale(partie, dureeMinimale(selections) * 1000)

  const texte = ecrire(GRILLE, selections)
  const reussi = texte === mot
  return {
    reussi,
    score: reussi ? 1 : 0,
    scoreMaximum: 1,
    bilan: reussi
      ? `« ${mot} » écrit en ${pluriel(selections.length, 'sélection')}.`
      : `« ${texte || '…'} » au lieu de « ${mot} ».`,
  }
}

export const miniJeuBalayage: ModuleDeMiniJeu<DonneesBalayage, Secret> = {
  textes: MINI_JEU_BALAYAGE,

  commencer() {
    const { titre, consigne, explication, mots, ...reglages } = MINI_JEU_BALAYAGE
    const mot = melanger(mots)[0]
    return { donnees: { ...reglages, mot, grille: GRILLE }, secret: { mot } }
  },

  verifier,
}
