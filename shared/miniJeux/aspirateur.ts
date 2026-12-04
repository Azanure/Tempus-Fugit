import type { TextesDuMiniJeu } from './types'

// L'aspirateur à CO₂ : des molécules tombent, le capteur glisse en bas de la scène.
// On attrape le CO₂ et on laisse passer l'oxygène et l'azote. Pas de secret ici.

export type Espece = 'co2' | 'o2' | 'n2'

export type Molecule = {
  espece: Espece
  x: number
  // Le moment où elle apparaît en haut de la scène, en secondes de jeu.
  depart: number
}

export type ParametresAspirateur = TextesDuMiniJeu & {
  secondes: number
  // Le temps qu'une molécule met pour descendre jusqu'au capteur.
  dureeDeChute: number
  largeurDuCapteur: number
  vitesseDuCapteur: number
  rayonDUneMolecule: number
  scoreNecessaire: number
  partDeCO2: number
  intervalleAuDebut: number
  intervalleALaFin: number
}

export type DonneesAspirateur = Omit<ParametresAspirateur, keyof TextesDuMiniJeu> & {
  molecules: Molecule[]
}

// Les rangs des molécules attrapées, dans l'ordre.
export type ReponseAspirateur = {
  captures: number[]
}

export const NOMS_DES_ESPECES: Record<Espece, string> = {
  co2: 'CO₂',
  o2: 'O₂',
  n2: 'N₂',
}

export const MINI_JEU_ASPIRATEUR: ParametresAspirateur = {
  titre: "L'aspirateur à CO₂",
  consigne:
    "Déplacez le capteur pour attraper les molécules de CO₂ qui tombent. Laissez passer l'oxygène (O₂) " +
    "et l'azote (N₂) : les aspirer coûte un point. Il faut 12 points.",
  explication:
    "Dans l'air, il n'y a qu'environ 4 molécules de CO₂ sur 10 000 : le jeu en montre bien plus. Les usines " +
    "doivent donc filtrer des montagnes d'air pour en retenir un peu, sans garder l'azote et l'oxygène. " +
    "C'est ce qui rendait le procédé si cher. En Islande, dès 2021, le CO₂ capturé était enfoui dans le basalte, " +
    "où il devient roche. En 2030, des filtres trouvés par IA font chuter les coûts.",
  secondes: 36,
  dureeDeChute: 2.8,
  largeurDuCapteur: 64,
  vitesseDuCapteur: 300,
  rayonDUneMolecule: 12,
  scoreNecessaire: 12,
  partDeCO2: 0.45,
  intervalleAuDebut: 0.85,
  intervalleALaFin: 0.5,
}

export function arriveeDe(molecule: Molecule, dureeDeChute: number): number {
  return molecule.depart + dureeDeChute
}

// Le capteur attrape une molécule qui arrive à cette distance de son centre, ou moins.
export function demiLargeurDeCapture(reglages: DonneesAspirateur): number {
  return reglages.largeurDuCapteur / 2 + reglages.rayonDUneMolecule / 2
}

export function pointsDe(espece: Espece): number {
  return espece === 'co2' ? 1 : -1
}
