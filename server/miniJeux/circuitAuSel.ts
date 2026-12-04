import { randomInt } from 'node:crypto'
import {
  COTES,
  MINI_JEU_CIRCUIT_AU_SEL,
  casesAlimentees,
  maisonsEclairees,
  oppose,
  tourner,
  voisin,
  type CaseDuCircuit,
  type DonneesCircuitAuSel,
} from '../../shared/miniJeux/circuitAuSel'
import { ErreurDeVisite } from '../visiteurs'
import { lireListe, pluriel } from './outils'
import type { ModuleDeMiniJeu, PartieEnCours } from './types'

const MAISONS_MINIMUM = 4
const MAISONS_MAXIMUM = 7

type Secret = {
  cases: CaseDuCircuit[]
}

type Bord = [position: number, cote: number]

function bordsDe(position: number): Bord[] {
  const { colonnes, lignes } = MINI_JEU_CIRCUIT_AU_SEL
  return COTES.filter((cote) => voisin(position, cote, colonnes, lignes) !== null).map((cote) => [position, cote])
}

// Un arbre qui passe par toutes les cases, tiré au hasard à partir de la batterie.
function tirerUnArbre(racine: number): number[] {
  const { colonnes, lignes } = MINI_JEU_CIRCUIT_AU_SEL
  const connexions: number[] = Array.from({ length: colonnes * lignes }, () => 0)
  const relie = connexions.map(() => false)
  relie[racine] = true
  const bords = bordsDe(racine)

  while (bords.length > 0) {
    const [position, cote] = bords.splice(randomInt(bords.length), 1)[0]
    const suivante = voisin(position, cote, colonnes, lignes) as number
    if (relie[suivante]) {
      continue
    }
    connexions[position] |= cote
    connexions[suivante] |= oppose(cote)
    relie[suivante] = true
    bords.push(...bordsDe(suivante))
  }
  return connexions
}

function genreDe(connexions: number, position: number, racine: number): CaseDuCircuit['genre'] {
  if (position === racine) {
    return 'batterie'
  }
  return COTES.includes(connexions) ? 'maison' : 'fil'
}

function tirerLaSolution(): CaseDuCircuit[] {
  const { colonnes, lignes } = MINI_JEU_CIRCUIT_AU_SEL
  while (true) {
    const racine = randomInt(lignes) * colonnes
    const cases = tirerUnArbre(racine).map((connexions, position) => ({
      genre: genreDe(connexions, position, racine),
      connexions,
    }))
    const maisons = cases.filter((uneCase) => uneCase.genre === 'maison').length
    if (maisons >= MAISONS_MINIMUM && maisons <= MAISONS_MAXIMUM) {
      return cases
    }
  }
}

function toutEstEclaire(cases: CaseDuCircuit[]): boolean {
  const { colonnes, lignes } = MINI_JEU_CIRCUIT_AU_SEL
  const maisons = cases.filter((uneCase) => uneCase.genre === 'maison').length
  return maisonsEclairees(cases, casesAlimentees(cases, colonnes, lignes)) === maisons
}

function melangerLesFils(solution: CaseDuCircuit[]): CaseDuCircuit[] {
  while (true) {
    const cases = solution.map((uneCase) =>
      uneCase.genre === 'fil' ? { ...uneCase, connexions: tourner(uneCase.connexions, randomInt(4)) } : uneCase,
    )
    if (!toutEstEclaire(cases)) {
      return cases
    }
  }
}

function lireLesQuarts(reponse: unknown, cases: CaseDuCircuit[]): number[] {
  const quarts = lireListe(reponse, 'quarts', cases.length)
  const valides =
    quarts.length === cases.length &&
    quarts.every((quart, position) => {
      const permis = cases[position].genre === 'fil' ? [0, 1, 2, 3] : [0]
      return permis.includes(quart as number)
    })
  if (!valides) {
    throw new ErreurDeVisite('Seuls les fils peuvent tourner.')
  }
  return quarts as number[]
}

function verifier(partie: PartieEnCours<Secret>, reponse: unknown) {
  const { colonnes, lignes } = MINI_JEU_CIRCUIT_AU_SEL
  const depart = partie.secret.cases
  const quarts = lireLesQuarts(reponse, depart)

  const cases = depart.map((uneCase, position) => ({
    ...uneCase,
    connexions: tourner(uneCase.connexions, quarts[position]),
  }))
  const maisons = cases.filter((uneCase) => uneCase.genre === 'maison').length
  const eclairees = maisonsEclairees(cases, casesAlimentees(cases, colonnes, lignes))

  return {
    reussi: eclairees === maisons,
    score: eclairees,
    scoreMaximum: maisons,
    bilan: `${pluriel(eclairees, 'maison')} éclairée${eclairees > 1 ? 's' : ''} sur ${maisons}.`,
  }
}

export const miniJeuCircuitAuSel: ModuleDeMiniJeu<DonneesCircuitAuSel, Secret> = {
  textes: MINI_JEU_CIRCUIT_AU_SEL,

  commencer() {
    const { titre, consigne, explication, ...reglesDuJeu } = MINI_JEU_CIRCUIT_AU_SEL
    const cases = melangerLesFils(tirerLaSolution())
    return { donnees: { ...reglesDuJeu, cases }, secret: { cases } }
  },

  verifier,
}
