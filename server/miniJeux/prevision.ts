import {
  DEPLACEMENTS,
  MINI_JEU_PREVISION,
  estSurTerre,
  memeCase,
  nomDeLaCase,
  type Case,
  type Direction,
  type DonneesPrevision,
  type MancheDePrevision,
  type ReponseAuCoupPrevision,
} from '../../shared/miniJeux/prevision'
import type { LigneDeBilan } from '../../shared/miniJeux/types'
import { ErreurDeVisite } from '../visiteurs'
import { lireChamp, lireNombre, nombreAuHasard, pluriel } from './outils'
import type { ModuleDeMiniJeu, PartieEnCours } from './types'

// Dans l'ordre des angles, en partant de l'est et en tournant vers le sud (les lignes descendent).
const DIRECTIONS_DANS_L_ORDRE: Direction[] = ['e', 'se', 's', 'so', 'o', 'no', 'n', 'ne']

// La dernière prévision se termine toujours sur la côte : c'est là que l'eau frappe.
const FINIR_SUR_LA_COTE = [false, true, true]

const ESSAIS_DE_TIRAGE = 5000

type Vents = (Direction | null)[][]

type Secret = {
  trajectoires: Case[][]
  coups: (Case | null)[]
}

function entierAuHasard(nombre: number): number {
  return Math.floor(nombreAuHasard(0, nombre))
}

function directionDeLAngle(angle: number): Direction {
  const rang = Math.round(angle / (Math.PI / 4))
  return DIRECTIONS_DANS_L_ORDRE[((rang % 8) + 8) % 8]
}

// Un vent d'ouest, enroulé autour d'une dépression placée au hasard.
function tirerLesVents(): Vents {
  const { colonnes, lignes, debutDeLaTerre } = MINI_JEU_PREVISION
  const centre = { colonne: nombreAuHasard(2, 7), ligne: nombreAuHasard(-0.5, 4.5) }
  const sens = nombreAuHasard(0, 1) < 0.5 ? -1 : 1
  const force = nombreAuHasard(1, 1.8)

  return Array.from({ length: lignes }, (_, ligne) =>
    Array.from({ length: colonnes }, (_, colonne) => {
      if (estSurTerre({ colonne, ligne }, debutDeLaTerre)) {
        return null
      }
      const dx = colonne - centre.colonne
      const dy = ligne - centre.ligne
      const distance = Math.hypot(dx, dy) + 0.6
      const versLEst = 0.8 - (sens * dy * force) / distance
      const versLeSud = (sens * dx * force) / distance + nombreAuHasard(-0.5, 0.5)
      return directionDeLAngle(Math.atan2(versLeSud, versLEst))
    }),
  )
}

function caseSuivante(position: Case, vents: Vents): Case | null {
  const { colonnes, lignes } = MINI_JEU_PREVISION
  const direction = vents[position.ligne][position.colonne]
  if (!direction) {
    return null
  }
  const pas = DEPLACEMENTS[direction]
  const suivante = { colonne: position.colonne + pas.colonne, ligne: position.ligne + pas.ligne }
  const dansLaCarte =
    suivante.colonne >= 0 && suivante.colonne < colonnes && suivante.ligne >= 0 && suivante.ligne < lignes
  return dansLaCarte ? suivante : null
}

// Le chemin complet depuis le départ, ou null si la tempête sort de la carte ou repasse par une case.
function suivreLaTempete(depart: Case, vents: Vents, jours: number): Case[] | null {
  const chemin = [depart]
  for (let jour = 0; jour < jours; jour++) {
    const position = chemin[chemin.length - 1]
    if (estSurTerre(position, MINI_JEU_PREVISION.debutDeLaTerre)) {
      break
    }
    const suivante = caseSuivante(position, vents)
    if (!suivante || chemin.some((deja) => memeCase(deja, suivante))) {
      return null
    }
    chemin.push(suivante)
  }
  return chemin
}

function ecart(a: Case, b: Case): number {
  return Math.max(Math.abs(a.colonne - b.colonne), Math.abs(a.ligne - b.ligne))
}

function tirerUneManche(jours: number, finirSurLaCote: boolean): { manche: MancheDePrevision; trajectoire: Case[] } {
  const { joursObserves, debutDeLaTerre, lignes } = MINI_JEU_PREVISION

  for (let essai = 0; essai < ESSAIS_DE_TIRAGE; essai++) {
    const vents = tirerLesVents()
    const depart = { colonne: entierAuHasard(2), ligne: entierAuHasard(lignes) }
    const chemin = suivreLaTempete(depart, vents, joursObserves + jours)
    if (!chemin || chemin.length <= joursObserves + 1) {
      continue
    }
    const observees = chemin.slice(0, joursObserves + 1)
    const trajectoire = chemin.slice(joursObserves + 1)
    const aujourdhui = observees[observees.length - 1]
    const arrivee = trajectoire[trajectoire.length - 1]
    const valable =
      !estSurTerre(aujourdhui, debutDeLaTerre) &&
      estSurTerre(arrivee, debutDeLaTerre) === finirSurLaCote &&
      (finirSurLaCote || trajectoire.length === jours) &&
      ecart(aujourdhui, arrivee) >= 2
    if (valable) {
      return { manche: { vents, observees, jours }, trajectoire }
    }
  }
  throw new Error("Aucune tempête n'a pu être tirée.")
}

function lireLaCase(coup: unknown): Case | null {
  const valeur = lireChamp(coup, 'case')
  if (valeur === null) {
    return null
  }
  const { colonnes, lignes } = MINI_JEU_PREVISION
  const colonne = lireNombre(valeur, 'colonne', 0, colonnes - 1)
  const ligne = lireNombre(valeur, 'ligne', 0, lignes - 1)
  if (!Number.isInteger(colonne) || !Number.isInteger(ligne)) {
    throw new ErreurDeVisite("Cette case n'existe pas.")
  }
  return { colonne, ligne }
}

function jouerUnCoup(partie: PartieEnCours<Secret>, coup: unknown): ReponseAuCoupPrevision {
  const { trajectoires, coups } = partie.secret
  const manche = lireChamp(coup, 'manche')
  if (manche !== coups.length || manche >= trajectoires.length) {
    throw new ErreurDeVisite("Cette prévision n'est pas celle qui est attendue.")
  }

  const choix = lireLaCase(coup)
  coups.push(choix)

  const trajectoire = trajectoires[manche]
  const arrivee = trajectoire[trajectoire.length - 1]
  return { juste: choix !== null && memeCase(choix, arrivee), trajectoire }
}

function ligneDuBilan(trajectoire: Case[], choix: Case | null, rang: number): LigneDeBilan {
  const arrivee = trajectoire[trajectoire.length - 1]
  const jours = MINI_JEU_PREVISION.joursAPrevoir[rang]
  const juste = choix !== null && memeCase(choix, arrivee)
  let explication = `Vous aviez désigné ${choix ? nomDeLaCase(choix) : 'aucune case'}.`
  if (choix && !juste) {
    explication = `Vous aviez désigné ${nomDeLaCase(choix)}, à ${pluriel(ecart(choix, arrivee), 'case')}.`
  }
  return {
    texte: `Prévision à ${jours} jours : la tempête arrive en ${nomDeLaCase(arrivee)}`,
    juste,
    explication,
  }
}

function verifier(partie: PartieEnCours<Secret>) {
  const { trajectoires, coups } = partie.secret
  if (coups.length < trajectoires.length) {
    throw new ErreurDeVisite("Toutes les prévisions n'ont pas encore été faites.")
  }

  const lignes = trajectoires.map((trajectoire, rang) => ligneDuBilan(trajectoire, coups[rang], rang))
  const justes = lignes.filter((ligne) => ligne.juste).length

  return {
    reussi: justes >= MINI_JEU_PREVISION.reussitesNecessaires,
    score: justes,
    scoreMaximum: trajectoires.length,
    bilan: `${pluriel(justes, 'prévision')} juste${justes > 1 ? 's' : ''} sur ${trajectoires.length}.`,
    lignes,
  }
}

export const miniJeuPrevision: ModuleDeMiniJeu<DonneesPrevision, Secret> = {
  textes: MINI_JEU_PREVISION,

  commencer() {
    const { titre, consigne, explication, ...reglesDuJeu } = MINI_JEU_PREVISION
    const tirages = reglesDuJeu.joursAPrevoir.map((jours, rang) => tirerUneManche(jours, FINIR_SUR_LA_COTE[rang]))
    return {
      donnees: { ...reglesDuJeu, manches: tirages.map((tirage) => tirage.manche) },
      secret: { trajectoires: tirages.map((tirage) => tirage.trajectoire), coups: [] },
    }
  },

  jouerUnCoup,
  verifier,
}
