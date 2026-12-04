import { randomInt } from 'node:crypto'
import type { Request, Response } from 'express'
import { OEUVRES, trouverOeuvre } from '../shared/oeuvres'
import { REPONSES_AUX_BILLETS } from '../shared/gardien'
import { estDebloquee, raisonDuVerrou } from '../shared/progression'
import { MOMENTS_DU_RECIT } from '../shared/recit'
import {
  BILLETS_AU_DEPART,
  BILLETS_DONNES_PAR_LE_GARDIEN,
  PRIX_DEVOILEMENT,
  SEUIL_D_AIDE_DU_GARDIEN,
} from '../shared/regles'
import type { Oeuvre, OeuvreVue, Visiteur } from '../shared/types'
import { aDonneSonCoeur, coeursDeLOeuvre } from './coeurs'

export class ErreurDeVisite extends Error {}

// Chaque visite appartient à un seul mode : on ne reprend pas dans le terminal une visite
// commencée dans le navigateur, ni l'inverse.
export type ModeDeVisite = 'navigateur' | 'terminal' | 'mcp'

const visiteurs = new Map<string, Visiteur>()
const modesDesVisiteurs = new Map<string, ModeDeVisite>()

const CARACTERES_DU_CODE = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const NOM_DU_COOKIE = 'visiteur'
const DUREE_DU_COOKIE = 30 * 24 * 60 * 60 * 1000

function genererCode(): string {
  let code = 'TF-'
  for (let i = 0; i < 4; i++) {
    code += CARACTERES_DU_CODE[randomInt(CARACTERES_DU_CODE.length)]
  }
  return code
}

export function creerVisiteur(mode: ModeDeVisite = 'navigateur'): Visiteur {
  let code = genererCode()
  while (visiteurs.has(code)) {
    code = genererCode()
  }

  const visiteur: Visiteur = {
    code,
    billets: BILLETS_AU_DEPART,
    oeuvresDevoilees: [],
    momentsDuRecit: [],
    activitesReussies: [],
    echecsAuxMiniJeux: {},
    ameliorations: [],
    styleEquipe: [],
    dansLePasse: false,
    inventionsSurLaCarte: [],
  }
  visiteurs.set(code, visiteur)
  modesDesVisiteurs.set(code, mode)
  return visiteur
}

export function trouverVisiteur(code: unknown, mode: ModeDeVisite = 'navigateur'): Visiteur | undefined {
  if (typeof code !== 'string') {
    return undefined
  }
  const codeNettoye = code.trim().toUpperCase()
  if (modesDesVisiteurs.get(codeNettoye) !== mode) {
    return undefined
  }
  return visiteurs.get(codeNettoye)
}

// La visite ne se reprend que dans le navigateur qui l'a commencée : par son cookie.
export function retrouverVisiteur(req: Request): Visiteur | undefined {
  return trouverVisiteur(req.cookies?.[NOM_DU_COOKIE])
}

export function retenirLeVisiteur(res: Response, visiteur: Visiteur) {
  res.cookie(NOM_DU_COOKIE, visiteur.code, {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: DUREE_DU_COOKIE,
  })
}

export function retrouverOuCreerVisiteur(req: Request, res: Response): Visiteur {
  const visiteur = retrouverVisiteur(req) ?? creerVisiteur()
  retenirLeVisiteur(res, visiteur)
  return visiteur
}

// Une nouvelle partie : un nouveau code, donc des billets, des œuvres et des tables de jeu remis à zéro.
export function commencerUneNouvellePartie(res: Response): Visiteur {
  const visiteur = creerVisiteur()
  retenirLeVisiteur(res, visiteur)
  return visiteur
}

export function noterUnMomentDuRecit(visiteur: Visiteur, moment: unknown) {
  if (typeof moment !== 'string' || !MOMENTS_DU_RECIT.includes(moment)) {
    throw new ErreurDeVisite('Ce moment de la visite est inconnu.')
  }
  if (!visiteur.momentsDuRecit.includes(moment)) {
    visiteur.momentsDuRecit.push(moment)
  }
}

export function vueDeLOeuvre(oeuvre: Oeuvre, visiteur?: Visiteur): OeuvreVue {
  const dejaDevoilee = visiteur?.oeuvresDevoilees.includes(oeuvre.id) ?? false
  const cachee = oeuvre.voilee && !dejaDevoilee
  const verrouillee = !estDebloquee(visiteur, oeuvre.id)

  return {
    id: oeuvre.id,
    annee: oeuvre.annee,
    salle: oeuvre.salle,
    forme: oeuvre.forme,
    cachee,
    coeurs: coeursDeLOeuvre(oeuvre.id),
    coeurDonne: aDonneSonCoeur(visiteur, oeuvre.id),
    details: cachee || verrouillee
      ? null
      : {
          titre: oeuvre.titre,
          categorie: oeuvre.categorie,
          resume: oeuvre.resume,
          histoire: oeuvre.histoire,
          lieu: oeuvre.lieu,
        },
  }
}

export function oeuvresVuesPar(visiteur?: Visiteur): OeuvreVue[] {
  return OEUVRES.map((oeuvre) => vueDeLOeuvre(oeuvre, visiteur))
}

export function devoilerOeuvre(visiteur: Visiteur, idOeuvre: string): OeuvreVue {
  const oeuvre = trouverOeuvre(idOeuvre)
  if (!oeuvre) {
    throw new ErreurDeVisite("Cette œuvre n'existe pas.")
  }

  const dejaVisible = !oeuvre.voilee || visiteur.oeuvresDevoilees.includes(oeuvre.id)
  if (dejaVisible) {
    return vueDeLOeuvre(oeuvre, visiteur)
  }

  const verrou = raisonDuVerrou(visiteur, oeuvre.id)
  if (verrou) {
    throw new ErreurDeVisite(verrou)
  }

  if (visiteur.billets < PRIX_DEVOILEMENT) {
    throw new ErreurDeVisite(
      "Il te faut un billet pour dévoiler cette œuvre. Les activités des autres œuvres en rapportent, et le gardien peut t'aider.",
    )
  }

  visiteur.billets -= PRIX_DEVOILEMENT
  visiteur.oeuvresDevoilees.push(oeuvre.id)
  return vueDeLOeuvre(oeuvre, visiteur)
}

export function demanderDesBilletsAuGardien(visiteur: Visiteur): { donne: boolean; message: string } {
  if (visiteur.billets >= SEUIL_D_AIDE_DU_GARDIEN) {
    return { donne: false, message: REPONSES_AUX_BILLETS.ilEnResteEncore }
  }

  visiteur.billets += BILLETS_DONNES_PAR_LE_GARDIEN
  return { donne: true, message: REPONSES_AUX_BILLETS.donnes }
}
