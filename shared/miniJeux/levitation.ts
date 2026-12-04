import type { TextesDuMiniJeu } from './types'

// Le train en lévitation (supraconducteur) : le train accélère sur trois voies, on change de voie
// pour éviter les obstacles et capter l'énergie. Les distances sont en mètres du jeu, depuis le départ.
// Rien de secret ici : le serveur rejoue les changements de voie envoyés par le site.

export type GenreDObjet = 'obstacle' | 'energie'

export type ObjetSurLaVoie = {
  distance: number
  voie: number
  genre: GenreDObjet
}

export type ChangementDeVoie = {
  distance: number
  voie: number
}

export type ParametresLevitation = TextesDuMiniJeu & {
  longueur: number
  vitesseAuDepart: number
  vitesseALArrivee: number
  voies: number
  voieDeDepart: number
  chocsPermis: number
  // La part de l'énergie posée sur les voies qu'il faut capter.
  partDEnergieNecessaire: number
  // Pour afficher la vitesse : mètres du jeu par seconde → km/h.
  kmhParMetreParSeconde: number
}

export type DonneesLevitation = Omit<ParametresLevitation, keyof TextesDuMiniJeu> & {
  objets: ObjetSurLaVoie[]
  energieNecessaire: number
}

export type ReponseLevitation = {
  changements: ChangementDeVoie[]
}

export type Parcours = {
  chocs: number
  energie: number
  // La distance où le train s'est arrêté (au choc de trop), ou la longueur du parcours.
  distanceFinale: number
  arrete: boolean
}

export const MINI_JEU_LEVITATION: ParametresLevitation = {
  titre: 'Le train en lévitation',
  consigne:
    "Le train flotte au-dessus de ses voies et accélère. Changez de voie pour éviter les obstacles et captez " +
    "l'énergie : elle se garde sans aucune perte. Au troisième choc, le train s'arrête.",
  explication:
    "Un supraconducteur conduit le courant sans aucune perte. Enroulé en bobines, il fait des aimants assez " +
    "puissants pour faire flotter un train : en 2015, au Japon, un train de ce type a atteint 603 km/h. " +
    "Mais ces aimants devaient être refroidis à l'extrême. On cherchait depuis un siècle un matériau qui " +
    "marche à température ambiante, et la fausse annonce du LK-99, en 2023, avait rendu tout le monde " +
    'méfiant. En 2036, une IA qui a passé en revue des millions de structures en propose une qui fonctionne.',
  longueur: 640,
  vitesseAuDepart: 14,
  vitesseALArrivee: 24,
  voies: 3,
  voieDeDepart: 1,
  chocsPermis: 2,
  partDEnergieNecessaire: 0.6,
  kmhParMetreParSeconde: 25,
}

type Profil = Pick<ParametresLevitation, 'longueur' | 'vitesseAuDepart' | 'vitesseALArrivee'>

// La vitesse augmente régulièrement avec la distance parcourue.
export function vitesseA(distance: number, profil: Profil): number {
  const part = Math.min(Math.max(distance / profil.longueur, 0), 1)
  return profil.vitesseAuDepart + (profil.vitesseALArrivee - profil.vitesseAuDepart) * part
}

// Le temps (en secondes) pour parcourir cette distance depuis le départ.
export function dureeJusquA(distance: number, profil: Profil): number {
  const pente = (profil.vitesseALArrivee - profil.vitesseAuDepart) / profil.longueur
  return Math.log(vitesseA(distance, profil) / profil.vitesseAuDepart) / pente
}

export function voieA(distance: number, changements: ChangementDeVoie[], voieDeDepart: number): number {
  let voie = voieDeDepart
  for (const changement of changements) {
    if (changement.distance > distance) {
      break
    }
    voie = changement.voie
  }
  return voie
}

export function parcourir(
  objets: ObjetSurLaVoie[],
  changements: ChangementDeVoie[],
  regles: Pick<ParametresLevitation, 'longueur' | 'voieDeDepart' | 'chocsPermis'>,
): Parcours {
  let chocs = 0
  let energie = 0
  for (const objet of objets) {
    if (voieA(objet.distance, changements, regles.voieDeDepart) !== objet.voie) {
      continue
    }
    if (objet.genre === 'energie') {
      energie++
      continue
    }
    chocs++
    if (chocs > regles.chocsPermis) {
      return { chocs, energie, distanceFinale: objet.distance, arrete: true }
    }
  }
  return { chocs, energie, distanceFinale: regles.longueur, arrete: false }
}
