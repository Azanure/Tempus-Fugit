import {
  FLECHES,
  MINI_JEU_COMPTE_A_REBOURS,
  type Controle,
  type DonneesCompteARebours,
  type Fleche,
  type ReponseAuControle,
} from '../../shared/miniJeux/compteARebours'
import type { LigneDeBilan } from '../../shared/miniJeux/types'
import { ErreurDeVisite } from '../visiteurs'
import { exigerUneDureeMinimale, lireChamp, lireListe, lireNombre, melanger, pluriel } from './outils'
import type { ModuleDeMiniJeu, PartieEnCours } from './types'

// Plus rapide qu'un réflexe humain : ce n'est pas un visiteur qui a appuyé.
const DELAI_MINIMUM = 120
const MARGE_EN_MILLISECONDES = 150

type Secret = {
  controles: Controle[]
}

function flecheAuHasard(precedentes: Fleche[]): Fleche {
  const [avantDerniere, derniere] = precedentes.slice(-2)
  const possibles = FLECHES.filter((fleche) => !(fleche === derniere && fleche === avantDerniere))
  return melanger(possibles)[0]
}

function tirerLesControles(): Controle[] {
  const { controles, secondesAuDebut, secondesALaFin } = MINI_JEU_COMPTE_A_REBOURS
  const fleches: Fleche[] = []
  return controles.map((libelle, rang) => {
    const fleche = flecheAuHasard(fleches)
    fleches.push(fleche)
    const avancement = rang / (controles.length - 1)
    const secondes = Math.round((secondesAuDebut + (secondesALaFin - secondesAuDebut) * avancement) * 100) / 100
    return { libelle, fleche, secondes }
  })
}

function lireReponse(valeur: unknown, controle: Controle): ReponseAuControle {
  const fleche = lireChamp(valeur, 'fleche')
  if (fleche !== null && !FLECHES.includes(fleche as Fleche)) {
    throw new ErreurDeVisite('Cette partie a envoyé une flèche inconnue.')
  }
  const delai = lireNombre(valeur, 'delai', 0, controle.secondes * 1000 + MARGE_EN_MILLISECONDES)
  return { fleche: fleche as Fleche | null, delai }
}

function verdict(controle: Controle, reponse: ReponseAuControle): LigneDeBilan {
  const juste = reponse.fleche === controle.fleche && reponse.delai >= DELAI_MINIMUM
  let etat = 'vert'
  if (reponse.fleche === null) {
    etat = 'créneau passé'
  } else if (!juste) {
    etat = 'écart'
  }
  return { texte: `${controle.libelle} : ${etat}`, juste }
}

function verifier(partie: PartieEnCours<Secret>, reponse: unknown) {
  const { controles } = partie.secret
  const envoyees = lireListe(reponse, 'reponses', controles.length)
  if (envoyees.length !== controles.length) {
    throw new ErreurDeVisite("La procédure n'est pas allée jusqu'au bout.")
  }
  const reponses = envoyees.map((valeur, rang) => lireReponse(valeur, controles[rang]))
  const dureeDesReponses = reponses.reduce((somme, reponseAuControle) => somme + reponseAuControle.delai, 0)
  exigerUneDureeMinimale(partie, dureeDesReponses - MARGE_EN_MILLISECONDES)

  const lignes = controles.map((controle, rang) => verdict(controle, reponses[rang]))
  const verts = lignes.filter((ligne) => ligne.juste).length
  const ecarts = controles.length - verts

  return {
    reussi: ecarts <= MINI_JEU_COMPTE_A_REBOURS.erreursPermises,
    score: verts,
    scoreMaximum: controles.length,
    bilan: `${pluriel(verts, 'contrôle')} au vert sur ${controles.length}.`,
    lignes,
  }
}

export const miniJeuCompteARebours: ModuleDeMiniJeu<DonneesCompteARebours, Secret> = {
  textes: MINI_JEU_COMPTE_A_REBOURS,

  commencer() {
    const controles = tirerLesControles()
    const { erreursPermises, messageJuste, messageErreur, messageTempsEcoule } = MINI_JEU_COMPTE_A_REBOURS
    return {
      donnees: { controles, erreursPermises, messageJuste, messageErreur, messageTempsEcoule },
      secret: { controles },
    }
  },

  verifier,
}
