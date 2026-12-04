import { randomInt } from 'node:crypto'
import {
  CAPS,
  MINI_JEU_RECOLTE,
  caseDeDepart,
  memeCase,
  partieFinie,
  rejouer,
  type Accident,
  type Case,
  type DonneesRecolte,
  type Virage,
} from '../../shared/miniJeux/recolte'
import type { LigneDeBilan } from '../../shared/miniJeux/types'
import { ErreurDeVisite } from '../visiteurs'
import { exigerUneDureeMinimale, lireChamp, lireListe, lireNombre, pluriel } from './outils'
import type { ModuleDeMiniJeu, PartieEnCours } from './types'

const NOMBRE_D_ALGUES_PREVUES = 60
// Le navigateur ne peut qu'aller moins vite que prévu (pause, image lente) : on garde une marge.
const PART_DE_LA_DUREE_EXIGEE = 0.8

const RECITS_DES_ACCIDENTS: Record<Accident, string> = {
  bord: 'Le bateau a quitté le champ de cordes',
  dechet: 'Le bateau a heurté un déchet de plastique',
  ligne: 'Le bateau a coupé sa propre ligne de bouées',
}

function caseAuHasard(): Case {
  const { colonnes, lignes } = MINI_JEU_RECOLTE
  return { x: randomInt(colonnes), y: randomInt(lignes) }
}

function surLeCheminDeDepart(position: Case): boolean {
  const depart = caseDeDepart(MINI_JEU_RECOLTE.lignes)
  return Math.abs(position.y - depart.y) <= 1 && position.x <= depart.x + 5
}

function placerLesDechets(): Case[] {
  const dechets: Case[] = []
  while (dechets.length < MINI_JEU_RECOLTE.nombreDeDechets) {
    const position = caseAuHasard()
    const tropPres = dechets.some((dechet) => Math.abs(dechet.x - position.x) <= 1 && Math.abs(dechet.y - position.y) <= 1)
    if (!tropPres && !surLeCheminDeDepart(position)) {
      dechets.push(position)
    }
  }
  return dechets
}

function loinDuBord(position: Case): boolean {
  const { colonnes, lignes } = MINI_JEU_RECOLTE
  return position.x > 0 && position.y > 0 && position.x < colonnes - 1 && position.y < lignes - 1
}

function placerLesAlgues(dechets: Case[]): Case[] {
  const algues: Case[] = []
  while (algues.length < NOMBRE_D_ALGUES_PREVUES) {
    const position = caseAuHasard()
    const precedente = algues[algues.length - 1]
    const libre = !dechets.some((dechet) => memeCase(dechet, position)) && !(precedente && memeCase(precedente, position))
    if (libre && loinDuBord(position)) {
      algues.push(position)
    }
  }
  return algues
}

function lireLesVirages(reponse: unknown, pas: number): Virage[] {
  const virages: Virage[] = []
  for (const valeur of lireListe(reponse, 'virages', pas)) {
    const numero = lireChamp(valeur, 'pas')
    const cap = lireChamp(valeur, 'cap')
    const precedent = virages[virages.length - 1]?.pas ?? -1
    const valide = Number.isInteger(numero) && (numero as number) > precedent && (numero as number) < pas
    if (!valide || !CAPS.includes(cap as Virage['cap'])) {
      throw new ErreurDeVisite('Cette partie a envoyé un virage impossible.')
    }
    virages.push({ pas: numero as number, cap: cap as Virage['cap'] })
  }
  return virages
}

function verifier(partie: PartieEnCours<DonneesRecolte>, reponse: unknown) {
  const donnees = partie.secret
  const pas = lireNombre(reponse, 'pas', 0, donnees.pasMaximum)
  if (!Number.isInteger(pas)) {
    throw new ErreurDeVisite('Cette partie a envoyé une valeur impossible.')
  }
  const virages = lireLesVirages(reponse, pas)
  exigerUneDureeMinimale(partie, pas * donnees.secondesParPas * 1000 * PART_DE_LA_DUREE_EXIGEE)

  const etat = rejouer(donnees, virages, pas)
  if (!partieFinie(etat, donnees, pas)) {
    throw new ErreurDeVisite("Cette récolte n'est pas terminée.")
  }

  const reussi = etat.recoltees >= donnees.objectif
  const lignes: LigneDeBilan[] = [
    {
      texte: `${pluriel(etat.recoltees, 'bouquet')} d'algues sur ${donnees.objectif}`,
      juste: reussi,
    },
  ]
  if (etat.accident) {
    lignes.push({ texte: RECITS_DES_ACCIDENTS[etat.accident], juste: false })
  } else if (!reussi) {
    lignes.push({ texte: 'La journée de récolte était finie', juste: false })
  }

  return {
    reussi,
    score: etat.recoltees,
    scoreMaximum: donnees.objectif,
    bilan: `${pluriel(etat.recoltees, 'bouquet')} d'algues récolté${etat.recoltees > 1 ? 's' : ''} sur ${donnees.objectif}.`,
    lignes,
  }
}

export const miniJeuRecolte: ModuleDeMiniJeu<DonneesRecolte, DonneesRecolte> = {
  textes: MINI_JEU_RECOLTE,

  commencer() {
    const { titre, consigne, explication, nombreDeDechets, ...reglesDuJeu } = MINI_JEU_RECOLTE
    const dechets = placerLesDechets()
    const donnees: DonneesRecolte = { ...reglesDuJeu, dechets, algues: placerLesAlgues(dechets) }
    return { donnees, secret: donnees }
  },

  verifier,
}
