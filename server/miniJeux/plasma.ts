import { MINI_JEU_PLASMA, type Choc, type DonneesPlasma, type Vague } from '../../shared/miniJeux/plasma'
import { ErreurDeVisite } from '../visiteurs'
import { exigerUneDureeMinimale, lireNombre, nombreAuHasard, pluriel } from './outils'
import type { ModuleDeMiniJeu, PartieEnCours } from './types'

function tirerLesVagues(): Vague[] {
  return [
    { frequence: nombreAuHasard(0.12, 0.2), amplitude: nombreAuHasard(0.35, 0.45), phase: nombreAuHasard(0, 6.28) },
    { frequence: nombreAuHasard(0.3, 0.45), amplitude: nombreAuHasard(0.2, 0.3), phase: nombreAuHasard(0, 6.28) },
    { frequence: nombreAuHasard(0.7, 1), amplitude: nombreAuHasard(0.1, 0.15), phase: nombreAuHasard(0, 6.28) },
  ]
}

function tirerLesChocs(): Choc[] {
  const chocs: Choc[] = []
  let temps = nombreAuHasard(3, 5)
  while (temps < MINI_JEU_PLASMA.secondesMaximum) {
    const sens = nombreAuHasard(0, 1) < 0.5 ? -1 : 1
    chocs.push({ temps, force: sens * nombreAuHasard(0.5, 0.8) })
    temps += nombreAuHasard(3.5, 6)
  }
  return chocs
}

function verifier(partie: PartieEnCours<null>, reponse: unknown) {
  const { secondesNecessaires, pauseApresDisruption } = MINI_JEU_PLASMA
  const energie = lireNombre(reponse, 'energie', 0, secondesNecessaires + 0.1)
  const disruptions = lireNombre(reponse, 'disruptions', 0, 100)
  if (!Number.isInteger(disruptions)) {
    throw new ErreurDeVisite('Cette partie a envoyé une valeur impossible.')
  }
  exigerUneDureeMinimale(partie, (energie + disruptions * pauseApresDisruption) * 1000)

  const part = Math.min(1, energie / secondesNecessaires)
  return {
    reussi: energie >= secondesNecessaires - 0.01,
    score: Math.floor(part * 100),
    scoreMaximum: 100,
    bilan: `Jauge d'énergie remplie à ${Math.floor(part * 100)} %, ${pluriel(disruptions, 'disruption')}.`,
  }
}

export const miniJeuPlasma: ModuleDeMiniJeu<DonneesPlasma, null> = {
  textes: MINI_JEU_PLASMA,

  commencer() {
    const { titre, consigne, explication, ...reglages } = MINI_JEU_PLASMA
    return { donnees: { ...reglages, vagues: tirerLesVagues(), chocs: tirerLesChocs() }, secret: null }
  },

  verifier,
}
