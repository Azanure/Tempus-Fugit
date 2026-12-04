import {
  MINI_JEU_MIROIRS,
  suivreLeFaisceau,
  type DonneesMiroirs,
  type Grille,
  type Orientation,
  type Position,
} from '../../shared/miniJeux/miroirs'
import type { LigneDeBilan } from '../../shared/miniJeux/types'
import { ErreurDeVisite } from '../visiteurs'
import { exigerUneDureeMinimale, lireListe, melanger, nombreAuHasard, pluriel } from './outils'
import type { ModuleDeMiniJeu, PartieEnCours } from './types'

const DUREE_MINIMALE_PAR_GRILLE = 2000

// Pour chaque grille : combien de fois le faisceau change de colonne, combien de miroirs vus
// de profil sur son chemin, de miroirs inutiles et de débris.
const NIVEAUX = [
  { decalages: 1, deProfil: 0, leurres: 1, debris: 2 },
  { decalages: 2, deProfil: 0, leurres: 1, debris: 2 },
  { decalages: 2, deProfil: 1, leurres: 2, debris: 3 },
]

type Niveau = (typeof NIVEAUX)[number]

type Secret = {
  grilles: Grille[]
}

type Chemin = {
  cases: Position[]
  miroirs: Position[]
  solution: Orientation[]
  source: number
  recepteur: number
}

function entierAuHasard(minimum: number, maximum: number): number {
  return Math.min(maximum, Math.floor(nombreAuHasard(minimum, maximum + 1)))
}

function cle(position: Position): string {
  return `${position.colonne},${position.ligne}`
}

function colonneDArrivee(depart: number): number {
  const { colonnes } = MINI_JEU_MIROIRS
  const possibles = Array.from({ length: colonnes }, (_, colonne) => colonne).filter(
    (colonne) => Math.abs(colonne - depart) >= 2,
  )
  return melanger(possibles)[0]
}

// Le faisceau descend ; sur les lignes tirées, deux miroirs le décalent vers une autre colonne.
function tracerUnChemin(decalages: number): Chemin {
  const { colonnes, lignes } = MINI_JEU_MIROIRS
  const source = entierAuHasard(1, colonnes - 2)
  const lignesDecalees = melanger(Array.from({ length: lignes }, (_, ligne) => ligne)).slice(0, decalages)
  const chemin: Chemin = { cases: [], miroirs: [], solution: [], source, recepteur: source }
  let colonne = source

  for (let ligne = 0; ligne < lignes; ligne++) {
    if (!lignesDecalees.includes(ligne)) {
      chemin.cases.push({ colonne, ligne })
      continue
    }
    const arrivee = colonneDArrivee(colonne)
    const sens = arrivee > colonne ? 1 : -1
    const orientation: Orientation = sens === 1 ? 1 : 3
    for (let traversee = colonne; traversee !== arrivee + sens; traversee += sens) {
      chemin.cases.push({ colonne: traversee, ligne })
    }
    chemin.miroirs.push({ colonne, ligne }, { colonne: arrivee, ligne })
    chemin.solution.push(orientation, orientation)
    colonne = arrivee
  }
  chemin.recepteur = colonne
  return chemin
}

function ajouterDesMiroirsDeProfil(chemin: Chemin, nombre: number) {
  const occupees = new Set(chemin.miroirs.map(cle))
  const libres = melanger(chemin.cases.filter((position) => !occupees.has(cle(position))))
  for (const position of libres.slice(0, nombre)) {
    const rang = chemin.cases.findIndex((autre) => cle(autre) === cle(position))
    const suivante = chemin.cases[rang + 1] ?? { colonne: position.colonne, ligne: position.ligne + 1 }
    const vertical = suivante.colonne === position.colonne
    chemin.miroirs.push(position)
    chemin.solution.push(vertical ? 2 : 0)
  }
}

function casesLibres(chemin: Chemin): Position[] {
  const { colonnes, lignes } = MINI_JEU_MIROIRS
  const prises = new Set([...chemin.cases, ...chemin.miroirs].map(cle))
  const libres: Position[] = []
  for (let ligne = 0; ligne < lignes; ligne++) {
    for (let colonne = 0; colonne < colonnes; colonne++) {
      if (!prises.has(cle({ colonne, ligne }))) {
        libres.push({ colonne, ligne })
      }
    }
  }
  return melanger(libres)
}

function orientationAuHasard(): Orientation {
  return entierAuHasard(0, 3) as Orientation
}

function orientationFausse(solution: Orientation): Orientation {
  return ((solution + entierAuHasard(1, 3)) % 4) as Orientation
}

function construireUneGrille(niveau: Niveau): Grille {
  const { colonnes, lignes } = MINI_JEU_MIROIRS
  const chemin = tracerUnChemin(niveau.decalages)
  ajouterDesMiroirsDeProfil(chemin, niveau.deProfil)

  const libres = casesLibres(chemin)
  const leurres = libres.slice(0, niveau.leurres)
  const debris = libres.slice(niveau.leurres, niveau.leurres + niveau.debris)

  const miroirs = [...chemin.miroirs, ...leurres]
  const depart = [...chemin.solution.map(orientationFausse), ...leurres.map(orientationAuHasard)]
  const ordre = melanger(miroirs.map((_, rang) => rang))

  return {
    colonnes,
    lignes,
    source: chemin.source,
    recepteur: chemin.recepteur,
    miroirs: ordre.map((rang) => miroirs[rang]),
    debris,
    depart: ordre.map((rang) => depart[rang]),
  }
}

function construireUneGrilleARegler(niveau: Niveau): Grille {
  let grille = construireUneGrille(niveau)
  while (suivreLeFaisceau(grille, grille.depart).fin === 'recepteur') {
    grille = construireUneGrille(niveau)
  }
  return grille
}

function lireOrientations(valeur: unknown, grille: Grille): Orientation[] {
  const valide =
    Array.isArray(valeur) &&
    valeur.length === grille.miroirs.length &&
    valeur.every((orientation) => [0, 1, 2, 3].includes(orientation))
  if (!valide) {
    throw new ErreurDeVisite('Cette partie a envoyé des miroirs impossibles.')
  }
  return valeur as Orientation[]
}

function verifier(partie: PartieEnCours<Secret>, reponse: unknown) {
  const { grilles } = partie.secret
  const envoyees = lireListe(reponse, 'orientations', grilles.length)
  exigerUneDureeMinimale(partie, envoyees.length * DUREE_MINIMALE_PAR_GRILLE)

  const lignes: LigneDeBilan[] = grilles.map((grille, rang) => {
    if (rang >= envoyees.length) {
      return { texte: `Réglage ${rang + 1} : pas terminé à temps`, juste: false }
    }
    const orientations = lireOrientations(envoyees[rang], grille)
    const juste = suivreLeFaisceau(grille, orientations).fin === 'recepteur'
    return { texte: `Réglage ${rang + 1} : ${juste ? "le faisceau atteint les antennes" : 'faisceau perdu'}`, juste }
  })
  const reussis = lignes.filter((ligne) => ligne.juste).length

  return {
    reussi: reussis === grilles.length,
    score: reussis,
    scoreMaximum: grilles.length,
    bilan: `${pluriel(reussis, 'réglage')} réussi${reussis > 1 ? 's' : ''} sur ${grilles.length}.`,
    lignes,
  }
}

export const miniJeuMiroirs: ModuleDeMiniJeu<DonneesMiroirs, Secret> = {
  textes: MINI_JEU_MIROIRS,

  commencer() {
    const grilles = NIVEAUX.map(construireUneGrilleARegler)
    return { donnees: { grilles, secondes: MINI_JEU_MIROIRS.secondes }, secret: { grilles } }
  },

  verifier,
}
