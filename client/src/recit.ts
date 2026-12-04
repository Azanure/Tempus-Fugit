import { aToutDecouvert, aVecu, FIN_DU_MONDE, FIN_DU_MUSEE } from '../../shared/recit'
import type { Visiteur } from '../../shared/types'
import { appeler } from './api'
import { type Cible, libererLaSouris, useEtat } from './etat'
import { useCinematique, useFin } from './monde/temps'

const DELAI_AVANT_DE_RACONTER = 800

let minuterie: number | undefined

export async function noterLeMoment(moment: string) {
  const visiteur = await appeler<Visiteur>(`/recit/${moment}`, 'POST')
  useEtat.getState().definirVisiteur(visiteur)
}

// On ne coupe jamais le visiteur : ni dans un panneau, ni pendant une cinématique.
export function visiteurDisponible(): boolean {
  const { ecran, panneau, visiteur } = useEtat.getState()
  const cinematique = useCinematique.getState().invention !== null || useFin.getState().etape !== 'aucune'
  return ecran === 'visite' && panneau === null && visiteur !== null && !cinematique
}

function momentAttendu(): Cible | null {
  const { visiteur } = useEtat.getState()
  if (aToutDecouvert(visiteur) && !aVecu(visiteur, FIN_DU_MUSEE) && !aVecu(visiteur, FIN_DU_MONDE)) {
    return { type: 'finDuMusee' }
  }
  return null
}

function raconterSiLeMomentEstVenu() {
  minuterie = undefined
  const moment = momentAttendu()
  if (moment && visiteurDisponible()) {
    useEtat.getState().ouvrirPanneau(moment)
    libererLaSouris()
  }
}

function verifierLeRecit() {
  if (minuterie !== undefined || !visiteurDisponible() || !momentAttendu()) {
    return
  }
  minuterie = window.setTimeout(raconterSiLeMomentEstVenu, DELAI_AVANT_DE_RACONTER)
}

// Quand tout est découvert, la première fin se joue.
export function suivreLeRecit() {
  return useEtat.subscribe(verifierLeRecit)
}
