import type { TextesDuMiniJeu } from './types'

// Les passerelles (Cités Flottantes) : relier les plateformes par des passerelles droites.
// Chaque plateforme affiche le nombre de passerelles qu'elle attend (une ou deux par voisine),
// les passerelles ne se croisent pas et toute la cité doit être reliée.
// Ce fichier ne contient aucune réponse : le site peut en utiliser les fonctions.

export type Plateforme = {
  colonne: number
  ligne: number
  passerelles: number
}

// Une liaison entre deux plateformes (leurs rangs dans la liste), simple ou double.
export type Liaison = {
  a: number
  b: number
  nombre: number
}

export type ParametresPasserelles = TextesDuMiniJeu & {
  colonnes: number
  lignes: number
  plateformes: number
  secondes: number
}

export type DonneesPasserelles = {
  colonnes: number
  lignes: number
  secondes: number
  plateformes: Plateforme[]
}

export type ReponsePasserelles = {
  liaisons: Liaison[]
}

export const PASSERELLES_MAXIMUM_PAR_LIAISON = 2

export const MINI_JEU_PASSERELLES: ParametresPasserelles = {
  titre: 'Les passerelles',
  consigne:
    'Reliez les plateformes par des passerelles droites, simples ou doubles. Chaque plateforme indique ' +
    'combien de passerelles elle attend, aucune ne doit en croiser une autre, et toute la cité doit être reliée.',
  explication:
    "Les Cités Flottantes ont choisi de vivre avec l'eau plutôt que de lutter contre elle. Maisons, écoles et " +
    "jardins reposent sur d'immenses plateformes ancrées au fond : elles ne dérivent pas, elles s'élèvent " +
    'doucement quand le niveau monte. Reliées entre elles, elles forment de vrais quartiers. La première a été ' +
    'inaugurée ici même.',
  colonnes: 9,
  lignes: 5,
  plateformes: 8,
  secondes: 90,
}

// Deux plateformes face à face, sur la même ligne ou la même colonne, sans plateforme entre elles.
export function sontVoisines(plateformes: Plateforme[], a: number, b: number): boolean {
  const premiere = plateformes[a]
  const seconde = plateformes[b]
  if (!premiere || !seconde || a === b) {
    return false
  }
  const memeLigne = premiere.ligne === seconde.ligne
  const memeColonne = premiere.colonne === seconde.colonne
  if (memeLigne === memeColonne) {
    return false
  }
  return plateformes.every((autre, rang) => rang === a || rang === b || !estEntre(autre, premiere, seconde))
}

function estEntre(point: Plateforme, debut: Plateforme, fin: Plateforme): boolean {
  if (debut.ligne === fin.ligne) {
    return point.ligne === debut.ligne && strictementEntre(point.colonne, debut.colonne, fin.colonne)
  }
  return point.colonne === debut.colonne && strictementEntre(point.ligne, debut.ligne, fin.ligne)
}

function strictementEntre(valeur: number, borne1: number, borne2: number): boolean {
  return valeur > Math.min(borne1, borne2) && valeur < Math.max(borne1, borne2)
}

export function memesPlateformes(liaison: Liaison, a: number, b: number): boolean {
  return (liaison.a === a && liaison.b === b) || (liaison.a === b && liaison.b === a)
}

export function seCroisent(plateformes: Plateforme[], premiere: Liaison, seconde: Liaison): boolean {
  const horizontale = plateformes[premiere.a].ligne === plateformes[premiere.b].ligne
  const autreHorizontale = plateformes[seconde.a].ligne === plateformes[seconde.b].ligne
  if (horizontale === autreHorizontale) {
    return false
  }
  const [h, v] = horizontale ? [premiere, seconde] : [seconde, premiere]
  const ligne = plateformes[h.a].ligne
  const colonne = plateformes[v.a].colonne
  return (
    strictementEntre(colonne, plateformes[h.a].colonne, plateformes[h.b].colonne) &&
    strictementEntre(ligne, plateformes[v.a].ligne, plateformes[v.b].ligne)
  )
}

export function croiseUneLiaison(plateformes: Plateforme[], liaisons: Liaison[], nouvelle: Liaison): boolean {
  return liaisons.some((liaison) => seCroisent(plateformes, liaison, nouvelle))
}

export function passerellesPosees(liaisons: Liaison[], rang: number): number {
  return liaisons
    .filter((liaison) => liaison.a === rang || liaison.b === rang)
    .reduce((total, liaison) => total + liaison.nombre, 0)
}

export function plateformesCompletes(plateformes: Plateforme[], liaisons: Liaison[]): number {
  return plateformes.filter((plateforme, rang) => passerellesPosees(liaisons, rang) === plateforme.passerelles).length
}

// Le nombre de quartiers séparés : 1 quand toute la cité est reliée.
export function nombreDeQuartiers(nombreDePlateformes: number, liaisons: Liaison[]): number {
  const quartier = Array.from({ length: nombreDePlateformes }, (_, rang) => rang)

  function racine(rang: number): number {
    while (quartier[rang] !== rang) {
      rang = quartier[rang]
    }
    return rang
  }

  for (const liaison of liaisons) {
    quartier[racine(liaison.a)] = racine(liaison.b)
  }
  return quartier.filter((parent, rang) => parent === rang).length
}

export function citeAchevee(plateformes: Plateforme[], liaisons: Liaison[]): boolean {
  return (
    plateformesCompletes(plateformes, liaisons) === plateformes.length &&
    nombreDeQuartiers(plateformes.length, liaisons) === 1
  )
}
