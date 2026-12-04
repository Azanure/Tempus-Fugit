import {
  MINI_JEU_MURAILLE,
  compter,
  etendreLeSable,
  parcellesMenacees,
  planter,
  type Carte,
  type DonneesMuraille,
  type Parcelle,
  type ReponseAuCoupMuraille,
} from '../../shared/miniJeux/muraille'
import { ErreurDeVisite } from '../visiteurs'
import { lireChamp, lireListe, lireNombre, melanger, pluriel } from './outils'
import type { ModuleDeMiniJeu, PartieEnCours } from './types'

type Secret = {
  carte: Carte
  tour: number
  fini: boolean
}

function colonnesAuHasard(nombre: number): number[] {
  const colonnes = Array.from({ length: MINI_JEU_MURAILLE.colonnes }, (_, colonne) => colonne)
  return melanger(colonnes).slice(0, nombre)
}

function tirerUneCarte(): Carte {
  const { colonnes, lignes, dunes, rochers, villages } = MINI_JEU_MURAILLE
  const carte: Carte = Array.from({ length: lignes }, (_, ligne) =>
    Array.from({ length: colonnes }, () => (ligne === 0 ? 'sable' : 'libre')),
  )

  for (const colonne of colonnesAuHasard(dunes)) {
    carte[1][colonne] = 'sable'
  }
  const parcellesDesRochers = melanger(
    [2, 3, 4].flatMap((ligne) => Array.from({ length: colonnes }, (_, colonne) => ({ colonne, ligne }))),
  ).slice(0, rochers)
  for (const { colonne, ligne } of parcellesDesRochers) {
    carte[ligne][colonne] = 'rocher'
  }
  for (const colonne of colonnesAuHasard(villages)) {
    carte[lignes - 1][colonne] = 'village'
  }
  return carte
}

// Le tour où le sable atteindrait chaque parcelle si l'on ne plantait rien.
function arriveesDuSable(carte: Carte): number[][] {
  const arrivees = carte.map((rangee) => rangee.map((terrain) => (terrain === 'sable' ? 0 : Infinity)))
  let courante = carte
  for (let tour = 1; tour <= carte.length; tour++) {
    courante = etendreLeSable(courante)
    courante.forEach((rangee, ligne) =>
      rangee.forEach((terrain, colonne) => {
        const ensablee = terrain === 'sable' || terrain === 'ruine'
        if (ensablee && arrivees[ligne][colonne] === Infinity) {
          arrivees[ligne][colonne] = tour
        }
      }),
    )
  }
  return arrivees
}

// Peut-on fermer toute une rangée avant que le sable ne l'atteigne ?
function rangeeFermable(carte: Carte, arrivees: number[][], ligne: number): boolean {
  const echeances = carte[ligne]
    .map((terrain, colonne) => (terrain === 'libre' ? arrivees[ligne][colonne] : Infinity))
    .filter((echeance) => echeance !== Infinity)
    .sort((a, b) => a - b)
  return echeances.every((echeance, rang) => rang + 1 <= echeance * MINI_JEU_MURAILLE.arbresParTour)
}

function carteJouable(carte: Carte): boolean {
  const arrivees = arriveesDuSable(carte)
  return [2, 3, 4].some((ligne) => rangeeFermable(carte, arrivees, ligne))
}

function tirerUneCarteJouable(): Carte {
  for (let essai = 0; essai < 1000; essai++) {
    const carte = tirerUneCarte()
    if (carteJouable(carte)) {
      return carte
    }
  }
  throw new Error("Aucune carte jouable n'a pu être tirée.")
}

function lireUnArbre(valeur: unknown, carte: Carte): Parcelle {
  const { colonnes, lignes } = MINI_JEU_MURAILLE
  const colonne = lireNombre(valeur, 'colonne', 0, colonnes - 1)
  const ligne = lireNombre(valeur, 'ligne', 0, lignes - 1)
  if (!Number.isInteger(colonne) || !Number.isInteger(ligne) || carte[ligne][colonne] !== 'libre') {
    throw new ErreurDeVisite('On ne peut planter que sur une parcelle libre.')
  }
  return { colonne, ligne }
}

function lireLesArbres(coup: unknown, carte: Carte): Parcelle[] {
  const arbres = lireListe(coup, 'arbres', MINI_JEU_MURAILLE.arbresParTour).map((valeur) => lireUnArbre(valeur, carte))
  const differents = new Set(arbres.map(({ colonne, ligne }) => `${colonne}-${ligne}`))
  if (differents.size !== arbres.length) {
    throw new ErreurDeVisite('Deux arbres ne peuvent pas pousser sur la même parcelle.')
  }
  return arbres
}

function jouerUnCoup(partie: PartieEnCours<Secret>, coup: unknown): ReponseAuCoupMuraille {
  const secret = partie.secret
  if (secret.fini || lireChamp(coup, 'tour') !== secret.tour) {
    throw new ErreurDeVisite("Ce tour n'est pas celui qui est attendu.")
  }

  const arbres = lireLesArbres(coup, secret.carte)
  secret.carte = etendreLeSable(planter(secret.carte, arbres))
  secret.tour++
  secret.fini = parcellesMenacees(secret.carte).length === 0
  return { carte: secret.carte, fini: secret.fini }
}

function verifier(partie: PartieEnCours<Secret>) {
  const { carte, tour, fini } = partie.secret
  if (!fini) {
    throw new ErreurDeVisite("Le sable avance encore : la partie n'est pas finie.")
  }

  const villages = MINI_JEU_MURAILLE.villages
  const proteges = compter(carte, 'village')
  const arbres = compter(carte, 'arbre')

  return {
    reussi: proteges === villages,
    score: proteges,
    scoreMaximum: villages,
    bilan: `${pluriel(proteges, 'village')} protégé${proteges > 1 ? 's' : ''} sur ${villages}, en ${pluriel(tour, 'tour')}, avec ${pluriel(arbres, 'arbre')}.`,
  }
}

export const miniJeuMuraille: ModuleDeMiniJeu<DonneesMuraille, Secret> = {
  textes: MINI_JEU_MURAILLE,

  commencer() {
    const carte = tirerUneCarteJouable()
    return {
      donnees: { carte, arbresParTour: MINI_JEU_MURAILLE.arbresParTour },
      secret: { carte, tour: 0, fini: false },
    }
  },

  jouerUnCoup,
  verifier,
}
