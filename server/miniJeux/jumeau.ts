import {
  MINI_JEU_JUMEAU,
  coutDuPlan,
  type DonneesJumeau,
  type IdProjet,
  type IdQuartier,
  type Quartier,
  type QuartierSimule,
  type ReponseAuCoupJumeau,
} from '../../shared/miniJeux/jumeau'
import type { LigneDeBilan } from '../../shared/miniJeux/types'
import { ErreurDeVisite } from '../visiteurs'
import { lireListe, nombreAuHasard } from './outils'
import type { ModuleDeMiniJeu, PartieEnCours } from './types'

// Une ville est gardée si un plan sur trois au plus atteint l'objectif dans le budget.
const PART_MAXIMALE_DE_PLANS_GAGNANTS = 0.34

type HauteursDEau = Record<IdQuartier, number>

type Secret = {
  quartiers: Quartier[]
  eau: HauteursDEau
  simulationsFaites: number
}

type Simulation = {
  quartiers: QuartierSimule[]
  partAuSec: number
}

function entierAuHasard(minimum: number, maximum: number): number {
  return Math.min(maximum, Math.floor(nombreAuHasard(minimum, maximum + 1)))
}

function tirerLaVille(): { quartiers: Quartier[]; eau: HauteursDEau } {
  const eau = {} as HauteursDEau
  const quartiers = MINI_JEU_JUMEAU.quartiers.map((modele) => {
    eau[modele.id] = entierAuHasard(modele.eauMinimum, modele.eauMaximum)
    return {
      id: modele.id,
      nom: modele.nom,
      habitants: entierAuHasard(modele.habitantsMinimum, modele.habitantsMaximum),
    }
  })
  return { quartiers, eau }
}

function simuler(quartiers: Quartier[], eau: HauteursDEau, choisis: IdProjet[]): Simulation {
  const projets = MINI_JEU_JUMEAU.projets.filter((projet) => choisis.includes(projet.id))
  let habitantsAuSec = 0
  let habitants = 0

  const resultats = quartiers.map((quartier) => {
    const baisse = projets.reduce((somme, projet) => somme + (projet.baisses[quartier.id] ?? 0), 0)
    const reste = Math.max(eau[quartier.id] - baisse, 0)
    const reloge = projets.some((projet) => projet.reloge === quartier.id)
    const auSec = reste === 0 || reloge
    habitants += quartier.habitants
    if (auSec) {
      habitantsAuSec += quartier.habitants
    }
    return { id: quartier.id, eau: reste, auSec, reloge }
  })

  return { quartiers: resultats, partAuSec: Math.floor((100 * habitantsAuSec) / habitants) }
}

function tousLesPlans(): IdProjet[][] {
  let plans: IdProjet[][] = [[]]
  for (const projet of MINI_JEU_JUMEAU.projets) {
    plans = [...plans, ...plans.map((plan) => [...plan, projet.id])]
  }
  return plans.filter((plan) => coutDuPlan(MINI_JEU_JUMEAU.projets, plan) <= MINI_JEU_JUMEAU.budget)
}

function villeInteressante(quartiers: Quartier[], eau: HauteursDEau): boolean {
  const { objectif } = MINI_JEU_JUMEAU
  const plans = tousLesPlans()
  const gagnants = plans.filter((plan) => simuler(quartiers, eau, plan).partAuSec >= objectif).length
  const sansRien = simuler(quartiers, eau, []).partAuSec
  return sansRien < objectif && gagnants > 0 && gagnants / plans.length <= PART_MAXIMALE_DE_PLANS_GAGNANTS
}

function tirerUneVilleInteressante() {
  let ville = tirerLaVille()
  while (!villeInteressante(ville.quartiers, ville.eau)) {
    ville = tirerLaVille()
  }
  return ville
}

function lirePlan(objet: unknown): IdProjet[] {
  const projets = MINI_JEU_JUMEAU.projets
  const liste = lireListe(objet, 'projets', projets.length)
  const connus = projets.map((projet) => projet.id) as unknown[]
  const valide = liste.every((id, rang) => connus.includes(id) && liste.indexOf(id) === rang)
  if (!valide) {
    throw new ErreurDeVisite('Ce plan contient un projet inconnu ou en double.')
  }
  const plan = liste as IdProjet[]
  if (coutDuPlan(projets, plan) > MINI_JEU_JUMEAU.budget) {
    throw new ErreurDeVisite('Ce plan dépasse le budget.')
  }
  return plan
}

function jouerUnCoup(partie: PartieEnCours<Secret>, coup: unknown): ReponseAuCoupJumeau {
  const secret = partie.secret
  if (secret.simulationsFaites >= MINI_JEU_JUMEAU.simulations) {
    throw new ErreurDeVisite('Plus de simulation possible : validez un plan.')
  }
  const plan = lirePlan(coup)
  secret.simulationsFaites++
  return {
    ...simuler(secret.quartiers, secret.eau, plan),
    simulationsRestantes: MINI_JEU_JUMEAU.simulations - secret.simulationsFaites,
  }
}

function enMetres(decimetres: number): string {
  return `${(decimetres / 10).toLocaleString('fr-FR')} m`
}

function ligneDuQuartier(quartier: Quartier, resultat: QuartierSimule): LigneDeBilan {
  const habitants = `${quartier.habitants} 000 habitants`
  if (resultat.reloge) {
    return { texte: `${quartier.nom} : relogés aux Hauts (${habitants})`, juste: true }
  }
  if (resultat.auSec) {
    return { texte: `${quartier.nom} : au sec (${habitants})`, juste: true }
  }
  return { texte: `${quartier.nom} : ${enMetres(resultat.eau)} d'eau (${habitants})`, juste: false }
}

function verifier(partie: PartieEnCours<Secret>, reponse: unknown) {
  const { quartiers, eau } = partie.secret
  const plan = lirePlan(reponse)
  const simulation = simuler(quartiers, eau, plan)
  const lignes = quartiers.map((quartier, rang) => ligneDuQuartier(quartier, simulation.quartiers[rang]))

  return {
    reussi: simulation.partAuSec >= MINI_JEU_JUMEAU.objectif,
    score: simulation.partAuSec,
    scoreMaximum: 100,
    bilan: `${simulation.partAuSec} % des habitants au sec (objectif : ${MINI_JEU_JUMEAU.objectif} %).`,
    lignes,
  }
}

export const miniJeuJumeau: ModuleDeMiniJeu<DonneesJumeau, Secret> = {
  textes: MINI_JEU_JUMEAU,

  commencer() {
    const { quartiers, eau } = tirerUneVilleInteressante()
    const { projets, budget, objectif, simulations } = MINI_JEU_JUMEAU
    return {
      donnees: { quartiers, projets, budget, objectif, simulations },
      secret: { quartiers, eau, simulationsFaites: 0 },
    }
  },

  jouerUnCoup,
  verifier,
}
