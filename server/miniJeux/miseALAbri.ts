import {
  MINI_JEU_MISE_A_L_ABRI,
  caissesALAbri,
  lireLePlan,
  rejouerLeJournal,
  type DonneesMiseALAbri,
} from '../../shared/miniJeux/miseALAbri'
import { ErreurDeVisite } from '../visiteurs'
import { lireChamp, melanger, pluriel } from './outils'
import type { ModuleDeMiniJeu, PartieEnCours } from './types'

// Chaque pas peut être suivi d'une annulation et d'un « recommencer » dans le journal.
const ACTIONS_PAR_PAS = 3

type Secret = DonneesMiseALAbri

function lireLeJournal(reponse: unknown, pasMaximum: number): string {
  const journal = lireChamp(reponse, 'journal')
  if (typeof journal !== 'string' || journal.length > pasMaximum * ACTIONS_PAR_PAS) {
    throw new ErreurDeVisite('Cette partie a envoyé un journal impossible.')
  }
  return journal
}

function verifier(partie: PartieEnCours<Secret>, reponse: unknown) {
  const { plan, pasMaximum } = partie.secret
  const { reserve, depart } = lireLePlan(plan)
  const deroulement = rejouerLeJournal(reserve, depart, lireLeJournal(reponse, pasMaximum))
  if (!deroulement || deroulement.pas > pasMaximum) {
    throw new ErreurDeVisite('Le gardien ne peut pas faire ces pas.')
  }

  const aLAbri = caissesALAbri(reserve, deroulement.positions)
  const caisses = deroulement.positions.caisses.length
  return {
    reussi: aLAbri === caisses,
    score: aLAbri,
    scoreMaximum: caisses,
    bilan: `${pluriel(aLAbri, 'caisse')} sur ${caisses} à l'abri, en ${deroulement.pas} pas.`,
  }
}

export const miniJeuMiseALAbri: ModuleDeMiniJeu<DonneesMiseALAbri, Secret> = {
  textes: MINI_JEU_MISE_A_L_ABRI,

  commencer() {
    const niveau = melanger(MINI_JEU_MISE_A_L_ABRI.niveaux)[0]
    return { donnees: niveau, secret: niveau }
  },

  verifier,
}
