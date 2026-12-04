import { MINI_JEU_QUBITS, agirSurUnQubit, qubitsAUn, type DonneesQubits } from '../../shared/miniJeux/qubits'
import { ErreurDeVisite } from '../visiteurs'
import { lireListe, melanger, pluriel } from './outils'
import type { ModuleDeMiniJeu, PartieEnCours } from './types'

type Secret = {
  etat: boolean[]
}

// On part d'une puce juste et on y applique quelques actions au hasard : la partie a donc une solution
// en autant d'actions (sur une puce de 3 × 3, elle est même unique).
function tirerLesErreurs(): boolean[] {
  const { cote, erreurs } = MINI_JEU_QUBITS
  const positions = melanger([...Array(cote * cote).keys()]).slice(0, erreurs)
  let etat: boolean[] = Array(cote * cote).fill(false)
  for (const position of positions) {
    etat = agirSurUnQubit(etat, position, cote)
  }
  return etat
}

function lireLesActions(reponse: unknown, nombreDeQubits: number): number[] {
  const actions = lireListe(reponse, 'actions', MINI_JEU_QUBITS.actionsMaximum)
  const valides = actions.every(
    (position) => typeof position === 'number' && Number.isInteger(position) && position >= 0 && position < nombreDeQubits,
  )
  if (!valides) {
    throw new ErreurDeVisite("Cette partie a agi sur un qubit qui n'existe pas.")
  }
  return actions as number[]
}

function verifier(partie: PartieEnCours<Secret>, reponse: unknown) {
  const { cote } = MINI_JEU_QUBITS
  const actions = lireLesActions(reponse, partie.secret.etat.length)
  let etat = partie.secret.etat
  for (const position of actions) {
    etat = agirSurUnQubit(etat, position, cote)
  }

  const restants = qubitsAUn(etat)
  const qubitsJustes = etat.length - restants
  return {
    reussi: restants === 0,
    score: qubitsJustes,
    scoreMaximum: etat.length,
    bilan:
      restants === 0
        ? `Tous les qubits ramenés à 0 en ${pluriel(actions.length, 'action')}.`
        : `${pluriel(restants, 'qubit')} encore à 1 après ${pluriel(actions.length, 'action')}.`,
  }
}

export const miniJeuQubits: ModuleDeMiniJeu<DonneesQubits, Secret> = {
  textes: MINI_JEU_QUBITS,

  commencer() {
    const etat = tirerLesErreurs()
    const donnees: DonneesQubits = { cote: MINI_JEU_QUBITS.cote, etat, actionsMaximum: MINI_JEU_QUBITS.actionsMaximum }
    return { donnees, secret: { etat } }
  },

  verifier,
}
