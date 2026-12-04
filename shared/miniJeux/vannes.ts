import type { TextesDuMiniJeu } from './types'

// Les vannes (bouclier de Rotterdam) : des vagues descendent trois chenaux vers la ville.
// Il faut fermer la vanne du bon chenal au moment où la vague atteint la digue.
// Les instants se comptent en secondes depuis le début de la partie.

export type Vague = {
  canal: number
  arrivee: number
}

export type Fermeture = {
  canal: number
  instant: number
}

export type ParametresVannes = TextesDuMiniJeu & {
  nombreDeVagues: number
  vaguesPermises: number
  // Une vanne fermée reste fermée ce temps, puis se rouvre.
  dureeFermee: number
  // Une vanne fermée juste après l'arrivée de la vague l'arrête encore.
  retardPermis: number
  // Le temps minimal entre deux fermetures de la même vanne.
  rechargement: number
  // Le temps que met une vague pour descendre le chenal.
  dureeDeLaDescente: number
}

export type DonneesVannes = Omit<ParametresVannes, keyof TextesDuMiniJeu> & {
  vagues: Vague[]
}

export type ReponseVannes = {
  fermetures: Fermeture[]
}

export const NOMBRE_DE_CANAUX = 3

export const MINI_JEU_VANNES: ParametresVannes = {
  titre: 'Les vannes',
  consigne:
    'Des vagues descendent trois chenaux vers la ville. Fermez la vanne du bon chenal quand la vague ' +
    'touche la digue : trop tôt, la vanne se rouvre avant elle. Trois vagues peuvent passer, pas une de plus.',
  explication:
    "Depuis 1997, le Maeslantkering protège Rotterdam : deux portes de plus de 200 mètres pivotent pour " +
    "fermer l'entrée du port quand la mer du Nord monte trop. Fermer arrête tout le port, alors on ne " +
    "ferme qu'au bon moment. La grande crue de 2033 a montré ses limites : " +
    'les Pays-Bas ont bâti une barrière plus haute et plus longue, pensée pour un siècle de montée des eaux.',
  nombreDeVagues: 18,
  vaguesPermises: 3,
  dureeFermee: 0.45,
  retardPermis: 0.12,
  rechargement: 1,
  dureeDeLaDescente: 2.2,
}

export function fermetureArrete(vague: Vague, fermeture: Fermeture, dureeFermee: number, retardPermis: number): boolean {
  const avance = vague.arrivee - fermeture.instant
  return fermeture.canal === vague.canal && avance >= -retardPermis && avance <= dureeFermee
}

export function vagueArretee(vague: Vague, fermetures: Fermeture[], dureeFermee: number, retardPermis: number): boolean {
  return fermetures.some((fermeture) => fermetureArrete(vague, fermeture, dureeFermee, retardPermis))
}
