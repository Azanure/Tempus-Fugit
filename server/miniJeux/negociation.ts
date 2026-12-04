import {
  MINI_JEU_NEGOCIATION,
  appliquerUneProposition,
  satisfactionsDeDepart,
  type DonneesNegociation,
  type Proposition,
} from '../../shared/miniJeux/negociation'
import { ErreurDeVisite } from '../visiteurs'
import { lireListe, melanger, pluriel } from './outils'
import type { ModuleDeMiniJeu, PartieEnCours } from './types'

function lireLesChoix(reponse: unknown): Proposition[] {
  const { seances } = MINI_JEU_NEGOCIATION
  const choix = lireListe(reponse, 'choix', seances.length)
  if (choix.length !== seances.length) {
    throw new ErreurDeVisite("Toutes les séances n'ont pas encore eu lieu.")
  }
  return seances.map((seance, rang) => {
    const proposition = seance.propositions.find((candidate) => candidate.id === choix[rang])
    if (!proposition) {
      throw new ErreurDeVisite("Cette proposition n'était pas sur la table à cette séance.")
    }
    return proposition
  })
}

function verifier(_partie: PartieEnCours<null>, reponse: unknown) {
  const { delegations, seuil } = MINI_JEU_NEGOCIATION
  const retenues = lireLesChoix(reponse)
  const finales = retenues.reduce(appliquerUneProposition, satisfactionsDeDepart(delegations))

  const lignes = delegations.map((delegation, rang) => {
    const signe = finales[rang] >= seuil
    return {
      texte: `${delegation.nom} : ${finales[rang]} / 100, ${signe ? 'signe' : 'refuse de signer'}`,
      juste: signe,
      explication: `Il fallait au moins ${seuil}.`,
    }
  })
  const signataires = lignes.filter((ligne) => ligne.juste).length

  return {
    reussi: signataires === delegations.length,
    score: signataires,
    scoreMaximum: delegations.length,
    bilan:
      signataires === delegations.length
        ? 'Les quatre délégations signent le Pacte.'
        : `${pluriel(signataires, 'délégation')} sur ${delegations.length} prête${signataires > 1 ? 's' : ''} à signer.`,
    lignes,
  }
}

export const miniJeuNegociation: ModuleDeMiniJeu<DonneesNegociation, null> = {
  textes: MINI_JEU_NEGOCIATION,

  commencer() {
    const { titre, consigne, explication, seances, ...reglesDuJeu } = MINI_JEU_NEGOCIATION
    const seancesMelangees = seances.map((seance) => ({ ...seance, propositions: melanger(seance.propositions) }))
    return { donnees: { ...reglesDuJeu, seances: seancesMelangees }, secret: null }
  },

  verifier,
}
