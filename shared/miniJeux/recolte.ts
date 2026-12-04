import type { TextesDuMiniJeu } from './types'

// La récolte (Nourrir un milliard avec la mer) : le bateau avance case par case et tire derrière
// lui une ligne de bouées, qui s'allonge à chaque bouquet d'algues récolté. Il ne doit toucher ni
// un déchet de plastique, ni le bord, ni sa propre ligne. Le site et le serveur rejouent la même
// partie avec les fonctions de ce fichier : il ne contient aucun secret.

export type Case = { x: number; y: number }

export type Cap = 'haut' | 'bas' | 'gauche' | 'droite'

// Le cap pris au pas numéro « pas » (le premier pas porte le numéro 0).
export type Virage = { pas: number; cap: Cap }

export type ParametresRecolte = TextesDuMiniJeu & {
  colonnes: number
  lignes: number
  objectif: number
  secondesParPas: number
  pasMaximum: number
  nombreDeDechets: number
  longueurDeDepart: number
}

export type DonneesRecolte = Omit<ParametresRecolte, keyof TextesDuMiniJeu | 'nombreDeDechets'> & {
  dechets: Case[]
  // Les algues apparaissent une par une, dans cet ordre (une case occupée est sautée).
  algues: Case[]
}

export type ReponseRecolte = {
  virages: Virage[]
  pas: number
}

export type Accident = 'bord' | 'dechet' | 'ligne'

export type EtatDeLaRecolte = {
  // La tête (le bateau) d'abord, puis les bouées.
  bateau: Case[]
  cap: Cap
  algue: Case | null
  rangDeLAlgue: number
  recoltees: number
  accident: Accident | null
}

export const CAPS: Cap[] = ['haut', 'bas', 'gauche', 'droite']

export const MINI_JEU_RECOLTE: ParametresRecolte = {
  titre: 'La récolte',
  consigne:
    "Pilotez le bateau de récolte avec les flèches et ramassez dix bouquets d'algues. Derrière vous, la ligne de " +
    'bouées s\'allonge à chaque récolte : ne touchez ni les déchets de plastique, ni le bord, ni votre propre ligne.',
  explication:
    "Les deltas, parmi les terres les plus fertiles du monde, ont été les premiers noyés. La réponse est venue de " +
    "la mer : des algues cultivées sur des cordes tendues entre des bouées, sans engrais ni eau douce, qui " +
    "absorbent du carbone en poussant. En 2045, elles nourrissent près d'un milliard de personnes.",
  colonnes: 20,
  lignes: 8,
  objectif: 10,
  secondesParPas: 0.24,
  pasMaximum: 300,
  nombreDeDechets: 7,
  longueurDeDepart: 3,
}

const DEPLACEMENTS: Record<Cap, Case> = {
  haut: { x: 0, y: -1 },
  bas: { x: 0, y: 1 },
  gauche: { x: -1, y: 0 },
  droite: { x: 1, y: 0 },
}

const OPPOSES: Record<Cap, Cap> = { haut: 'bas', bas: 'haut', gauche: 'droite', droite: 'gauche' }

export function sontOpposes(premier: Cap, second: Cap): boolean {
  return OPPOSES[premier] === second
}

export function memeCase(premiere: Case, seconde: Case): boolean {
  return premiere.x === seconde.x && premiere.y === seconde.y
}

export function caseDeDepart(lignes: number): Case {
  return { x: 3, y: Math.floor(lignes / 2) }
}

function prochaineAlgue(donnees: DonneesRecolte, bateau: Case[], depuis: number) {
  for (let rang = depuis; rang < donnees.algues.length; rang++) {
    const candidate = donnees.algues[rang]
    if (!bateau.some((bouee) => memeCase(bouee, candidate))) {
      return { algue: candidate, rangDeLAlgue: rang }
    }
  }
  return { algue: null, rangDeLAlgue: donnees.algues.length }
}

export function etatDeDepart(donnees: DonneesRecolte): EtatDeLaRecolte {
  const tete = caseDeDepart(donnees.lignes)
  const bateau = Array.from({ length: donnees.longueurDeDepart }, (_, rang) => ({ x: tete.x - rang, y: tete.y }))
  return { bateau, cap: 'droite', recoltees: 0, accident: null, ...prochaineAlgue(donnees, bateau, 0) }
}

function accidentEn(donnees: DonneesRecolte, bateau: Case[], tete: Case, grandit: boolean): Accident | null {
  const horsDuChamp = tete.x < 0 || tete.y < 0 || tete.x >= donnees.colonnes || tete.y >= donnees.lignes
  if (horsDuChamp) {
    return 'bord'
  }
  if (donnees.dechets.some((dechet) => memeCase(dechet, tete))) {
    return 'dechet'
  }
  const ligneQuiReste = grandit ? bateau : bateau.slice(0, -1)
  return ligneQuiReste.some((bouee) => memeCase(bouee, tete)) ? 'ligne' : null
}

// Un pas du bateau. Un demi-tour sur place est impossible : le bateau garde alors son cap.
export function avancerDUnPas(etat: EtatDeLaRecolte, donnees: DonneesRecolte, capDemande: Cap): EtatDeLaRecolte {
  if (etat.accident) {
    return etat
  }
  const cap = sontOpposes(capDemande, etat.cap) ? etat.cap : capDemande
  const deplacement = DEPLACEMENTS[cap]
  const tete = { x: etat.bateau[0].x + deplacement.x, y: etat.bateau[0].y + deplacement.y }
  const grandit = etat.algue !== null && memeCase(etat.algue, tete)

  const accident = accidentEn(donnees, etat.bateau, tete, grandit)
  if (accident) {
    return { ...etat, cap, accident }
  }

  const bateau = grandit ? [tete, ...etat.bateau] : [tete, ...etat.bateau.slice(0, -1)]
  if (!grandit) {
    return { ...etat, bateau, cap }
  }
  return { ...etat, bateau, cap, recoltees: etat.recoltees + 1, ...prochaineAlgue(donnees, bateau, etat.rangDeLAlgue + 1) }
}

export function partieFinie(etat: EtatDeLaRecolte, donnees: DonneesRecolte, pas: number): boolean {
  return etat.accident !== null || etat.recoltees >= donnees.objectif || pas >= donnees.pasMaximum
}

// Rejoue toute une partie à partir des virages : c'est ainsi que le serveur la vérifie.
export function rejouer(donnees: DonneesRecolte, virages: Virage[], pas: number): EtatDeLaRecolte {
  let etat = etatDeDepart(donnees)
  let rangDuVirage = 0
  for (let numero = 0; numero < pas && !partieFinie(etat, donnees, numero); numero++) {
    let cap = etat.cap
    if (virages[rangDuVirage]?.pas === numero) {
      cap = virages[rangDuVirage].cap
      rangDuVirage++
    }
    etat = avancerDUnPas(etat, donnees, cap)
  }
  return etat
}
