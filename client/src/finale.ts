import type { Visiteur } from '../../shared/types'
import { appeler } from './api'
import { fermerLePanneau, revenirAuMenuPrincipal, useEtat } from './etat'
import { NIVEAU_DE_L_EAU } from './monde/agencement'
import { DUREE_DU_DECOLLAGE, tempsDuMonde, useFin } from './monde/temps'

// La dernière invention apparue, la fusée décolle, puis le monde revient en 2046 et la mer monte.
// La caméra (monde/CameraDeLaFin.tsx) et le texte (interface/Finale.tsx) suivent ces étapes.

function attendre(millisecondes: number) {
  return new Promise((resolve) => window.setTimeout(resolve, millisecondes))
}

async function revenirAuPresent() {
  const { visiteur, definirVisiteur } = useEtat.getState()
  if (visiteur) {
    definirVisiteur({ ...visiteur, dansLePasse: false })
  }
  definirVisiteur(await appeler<Visiteur>('/avenir/present', 'POST'))
}

export async function lancerLaFinale() {
  const { definirEtape } = useFin.getState()
  definirEtape('decollage')

  await attendre(DUREE_DU_DECOLLAGE * 1000)
  if (useFin.getState().etape !== 'decollage') {
    return
  }

  await revenirAuPresent()
  if (useFin.getState().etape === 'decollage') {
    definirEtape('engloutissement')
  }
}

export function passerLaCinematique() {
  const { etape, definirEtape } = useFin.getState()
  if (etape === 'decollage') {
    revenirAuPresent().catch(() => {})
  }
  tempsDuMonde.niveauDeLEau = NIVEAU_DE_L_EAU
  tempsDuMonde.fonteDesGlaciers = 1
  definirEtape('terminee')
}

export function quitterLaFinale(versLeMenu: boolean) {
  useFin.getState().definirEtape('aucune')
  if (versLeMenu) {
    useEtat.getState().fermerPanneau()
    revenirAuMenuPrincipal()
  } else {
    fermerLePanneau()
  }
}

// Échap pendant la fin : on passe la cinématique ; le texte final gère Échap lui-même.
export function reagirAEchapPendantLaFinale(): boolean {
  const etape = useFin.getState().etape
  if (etape === 'decollage' || etape === 'engloutissement') {
    passerLaCinematique()
  }
  return etape !== 'aucune'
}
