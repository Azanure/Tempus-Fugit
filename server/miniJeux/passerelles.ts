import { randomInt } from 'node:crypto'
import {
  MINI_JEU_PASSERELLES,
  PASSERELLES_MAXIMUM_PAR_LIAISON,
  croiseUneLiaison,
  memesPlateformes,
  nombreDeQuartiers,
  passerellesPosees,
  plateformesCompletes,
  sontVoisines,
  type DonneesPasserelles,
  type Liaison,
  type Plateforme,
} from '../../shared/miniJeux/passerelles'
import type { LigneDeBilan } from '../../shared/miniJeux/types'
import { ErreurDeVisite } from '../visiteurs'
import { lireChamp, lireListe, pluriel } from './outils'
import type { ModuleDeMiniJeu, PartieEnCours } from './types'

type Secret = {
  plateformes: Plateforme[]
}

type Position = { colonne: number; ligne: number }

const DIRECTIONS: Position[] = [
  { colonne: 1, ligne: 0 },
  { colonne: -1, ligne: 0 },
  { colonne: 0, ligne: 1 },
  { colonne: 0, ligne: -1 },
]

const CHANCE_D_UNE_LIAISON_DOUBLE = 0.4
const CHANCE_D_UNE_BOUCLE = 0.35

function auHasard(chance: number): boolean {
  return randomInt(1000) < chance * 1000
}

function dansLaGrille(position: Position): boolean {
  const { colonnes, lignes } = MINI_JEU_PASSERELLES
  return position.colonne >= 0 && position.colonne < colonnes && position.ligne >= 0 && position.ligne < lignes
}

// Deux plateformes ne se touchent jamais, même en diagonale : il faut de la place pour les passerelles.
function tropProche(plateformes: Plateforme[], position: Position): boolean {
  return plateformes.some(
    (plateforme) =>
      Math.abs(plateforme.colonne - position.colonne) <= 1 && Math.abs(plateforme.ligne - position.ligne) <= 1,
  )
}

function citeValide(plateformes: Plateforme[], liaisons: Liaison[]): boolean {
  return liaisons.every(
    (liaison, rang) =>
      sontVoisines(plateformes, liaison.a, liaison.b) && !croiseUneLiaison(plateformes, liaisons.slice(0, rang), liaison),
  )
}

function essayerDAjouterUnePlateforme(plateformes: Plateforme[], liaisons: Liaison[]): boolean {
  const depart = randomInt(plateformes.length)
  const direction = DIRECTIONS[randomInt(DIRECTIONS.length)]
  const distance = 2 + randomInt(4)
  const position = {
    colonne: plateformes[depart].colonne + direction.colonne * distance,
    ligne: plateformes[depart].ligne + direction.ligne * distance,
  }
  if (!dansLaGrille(position) || tropProche(plateformes, position)) {
    return false
  }

  const nouvelles = [...plateformes, { ...position, passerelles: 0 }]
  const nombre = auHasard(CHANCE_D_UNE_LIAISON_DOUBLE) ? 2 : 1
  const nouvellesLiaisons = [...liaisons, { a: depart, b: plateformes.length, nombre }]
  if (!citeValide(nouvelles, nouvellesLiaisons)) {
    return false
  }
  plateformes.push(nouvelles[nouvelles.length - 1])
  liaisons.push(nouvellesLiaisons[nouvellesLiaisons.length - 1])
  return true
}

function ajouterDesBoucles(plateformes: Plateforme[], liaisons: Liaison[]) {
  for (let a = 0; a < plateformes.length; a++) {
    for (let b = a + 1; b < plateformes.length; b++) {
      const dejaReliees = liaisons.some((liaison) => memesPlateformes(liaison, a, b))
      if (dejaReliees || !sontVoisines(plateformes, a, b) || !auHasard(CHANCE_D_UNE_BOUCLE)) {
        continue
      }
      const boucle = { a, b, nombre: 1 }
      if (!croiseUneLiaison(plateformes, liaisons, boucle)) {
        liaisons.push(boucle)
      }
    }
  }
}

function essayerDeConstruireUneCite(): Plateforme[] | null {
  const { colonnes, lignes, plateformes: nombreVoulu } = MINI_JEU_PASSERELLES
  const premiere: Plateforme = {
    colonne: 2 + randomInt(colonnes - 4),
    ligne: 1 + randomInt(lignes - 2),
    passerelles: 0,
  }
  const plateformes: Plateforme[] = [premiere]
  const liaisons: Liaison[] = []

  for (let essai = 0; essai < 400 && plateformes.length < nombreVoulu; essai++) {
    essayerDAjouterUnePlateforme(plateformes, liaisons)
  }
  if (plateformes.length < nombreVoulu) {
    return null
  }

  ajouterDesBoucles(plateformes, liaisons)
  return plateformes.map((plateforme, rang) => ({ ...plateforme, passerelles: passerellesPosees(liaisons, rang) }))
}

function construireUneCite(): Plateforme[] {
  for (;;) {
    const plateformes = essayerDeConstruireUneCite()
    if (plateformes) {
      return plateformes.sort((premiere, seconde) => premiere.ligne - seconde.ligne || premiere.colonne - seconde.colonne)
    }
  }
}

function lireUneLiaison(plateformes: Plateforme[], valeur: unknown): Liaison {
  const a = lireChamp(valeur, 'a')
  const b = lireChamp(valeur, 'b')
  const nombre = lireChamp(valeur, 'nombre')
  const nombreValide =
    Number.isInteger(nombre) && (nombre as number) >= 1 && (nombre as number) <= PASSERELLES_MAXIMUM_PAR_LIAISON
  const bouts = Number.isInteger(a) && Number.isInteger(b)
  if (!bouts || !nombreValide || !sontVoisines(plateformes, a as number, b as number)) {
    throw new ErreurDeVisite("Cette passerelle relie deux plateformes qui ne sont pas face à face.")
  }
  return { a: a as number, b: b as number, nombre: nombre as number }
}

function lireLesLiaisons(plateformes: Plateforme[], reponse: unknown): Liaison[] {
  const liaisons: Liaison[] = []
  for (const valeur of lireListe(reponse, 'liaisons', plateformes.length * 4)) {
    const liaison = lireUneLiaison(plateformes, valeur)
    if (liaisons.some((autre) => memesPlateformes(autre, liaison.a, liaison.b))) {
      throw new ErreurDeVisite('Deux plateformes sont reliées deux fois.')
    }
    if (croiseUneLiaison(plateformes, liaisons, liaison)) {
      throw new ErreurDeVisite('Deux passerelles se croisent.')
    }
    liaisons.push(liaison)
  }
  return liaisons
}

function verifier(partie: PartieEnCours<Secret>, reponse: unknown) {
  const { plateformes } = partie.secret
  const liaisons = lireLesLiaisons(plateformes, reponse)
  const completes = plateformesCompletes(plateformes, liaisons)
  const quartiers = nombreDeQuartiers(plateformes.length, liaisons)

  const lignes: LigneDeBilan[] = [
    {
      texte: `${pluriel(completes, 'plateforme')} sur ${plateformes.length} avec le bon nombre de passerelles`,
      juste: completes === plateformes.length,
      explication: 'Le chiffre de chaque plateforme compte ses passerelles, une liaison double en vaut deux.',
    },
    {
      texte: quartiers === 1 ? 'Toute la cité est reliée' : `La cité reste coupée en ${pluriel(quartiers, 'quartier')}`,
      juste: quartiers === 1,
      explication: "Depuis n'importe quelle plateforme, on doit pouvoir rejoindre toutes les autres à pied.",
    },
  ]

  const reussi = completes === plateformes.length && quartiers === 1
  return {
    reussi,
    score: completes,
    scoreMaximum: plateformes.length,
    bilan: reussi ? 'La cité est entièrement reliée.' : "La cité n'est pas encore reliée comme il faut.",
    lignes,
  }
}

export const miniJeuPasserelles: ModuleDeMiniJeu<DonneesPasserelles, Secret> = {
  textes: MINI_JEU_PASSERELLES,

  commencer() {
    const { colonnes, lignes, secondes } = MINI_JEU_PASSERELLES
    const plateformes = construireUneCite()
    return { donnees: { colonnes, lignes, secondes, plateformes }, secret: { plateformes } }
  },

  verifier,
}
