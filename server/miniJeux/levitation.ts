import {
  MINI_JEU_LEVITATION,
  dureeJusquA,
  parcourir,
  vitesseA,
  type ChangementDeVoie,
  type DonneesLevitation,
  type ObjetSurLaVoie,
} from '../../shared/miniJeux/levitation'
import { ErreurDeVisite } from '../visiteurs'
import { exigerUneDureeMinimale, lireChamp, lireListe, melanger, nombreAuHasard, pluriel } from './outils'
import type { ModuleDeMiniJeu, PartieEnCours } from './types'

const PREMIER_OBSTACLE = 45
const DERNIER_OBSTACLE_AVANT_LA_FIN = 25
// L'écart entre deux rangées d'obstacles, en secondes à la vitesse du moment.
const ECART_MINIMUM = 1.05
const ECART_MAXIMUM = 1.45
const PART_DE_DOUBLES_OBSTACLES = 0.35
const PART_D_ENERGIE = 0.85
const CHANGEMENTS_MAXIMUM = 400

type Secret = {
  objets: ObjetSurLaVoie[]
}

function uneRangee(distance: number): ObjetSurLaVoie[] {
  const voies = melanger([0, 1, 2])
  const libre = voies[0]
  const double = distance > 150 && nombreAuHasard(0, 1) < PART_DE_DOUBLES_OBSTACLES
  const bloquees = double ? voies.slice(1) : voies.slice(1, 2)

  const rangee: ObjetSurLaVoie[] = bloquees.map((voie) => ({ distance, voie, genre: 'obstacle' }))
  if (nombreAuHasard(0, 1) < PART_D_ENERGIE) {
    rangee.push({ distance, voie: libre, genre: 'energie' })
  }
  return rangee
}

function tirerLeParcours(): ObjetSurLaVoie[] {
  const objets: ObjetSurLaVoie[] = []
  let distance = PREMIER_OBSTACLE
  while (distance < MINI_JEU_LEVITATION.longueur - DERNIER_OBSTACLE_AVANT_LA_FIN) {
    const arrondie = Math.round(distance * 10) / 10
    objets.push(...uneRangee(arrondie))
    distance += vitesseA(distance, MINI_JEU_LEVITATION) * nombreAuHasard(ECART_MINIMUM, ECART_MAXIMUM)
  }
  return objets
}

function lireUnChangement(valeur: unknown, voiePrecedente: number, distancePrecedente: number): ChangementDeVoie {
  const distance = lireChamp(valeur, 'distance')
  const voie = lireChamp(valeur, 'voie')
  const distanceValide =
    typeof distance === 'number' && distance >= distancePrecedente && distance <= MINI_JEU_LEVITATION.longueur
  const voieValide = typeof voie === 'number' && Number.isInteger(voie) && Math.abs(voie - voiePrecedente) === 1
  if (!distanceValide || !voieValide || voie < 0 || voie >= MINI_JEU_LEVITATION.voies) {
    throw new ErreurDeVisite('Cette partie a envoyé un changement de voie impossible.')
  }
  return { distance, voie }
}

function lireLesChangements(reponse: unknown): ChangementDeVoie[] {
  const liste = lireListe(reponse, 'changements', CHANGEMENTS_MAXIMUM)
  const changements: ChangementDeVoie[] = []
  let voie = MINI_JEU_LEVITATION.voieDeDepart
  let distance = 0
  for (const valeur of liste) {
    const changement = lireUnChangement(valeur, voie, distance)
    changements.push(changement)
    voie = changement.voie
    distance = changement.distance
  }
  return changements
}

function energieNecessaire(objets: ObjetSurLaVoie[]): number {
  const total = objets.filter((objet) => objet.genre === 'energie').length
  return Math.ceil(total * MINI_JEU_LEVITATION.partDEnergieNecessaire)
}

function verifier(partie: PartieEnCours<Secret>, reponse: unknown) {
  const { objets } = partie.secret
  const changements = lireLesChangements(reponse)
  const parcours = parcourir(objets, changements, MINI_JEU_LEVITATION)
  exigerUneDureeMinimale(partie, dureeJusquA(parcours.distanceFinale, MINI_JEU_LEVITATION) * 1000 * 0.99)

  const necessaire = energieNecessaire(objets)
  const assez = parcours.energie >= necessaire
  const chocs = pluriel(parcours.chocs, 'choc')
  let bilan = `Arrivé en gare avec ${parcours.energie} unités d'énergie sur ${necessaire} nécessaires, ${chocs}.`
  if (parcours.arrete) {
    bilan = `Le train s'est arrêté au ${parcours.chocs}e choc, à ${Math.round(parcours.distanceFinale)} m.`
  }

  return {
    reussi: !parcours.arrete && assez,
    score: parcours.arrete ? 0 : parcours.energie,
    scoreMaximum: objets.filter((objet) => objet.genre === 'energie').length,
    bilan,
  }
}

export const miniJeuLevitation: ModuleDeMiniJeu<DonneesLevitation, Secret> = {
  textes: MINI_JEU_LEVITATION,

  commencer() {
    const { titre, consigne, explication, ...reglesDuJeu } = MINI_JEU_LEVITATION
    const objets = tirerLeParcours()
    return {
      donnees: { ...reglesDuJeu, objets, energieNecessaire: energieNecessaire(objets) },
      secret: { objets },
    }
  },

  verifier,
}
