import type { TextesDuMiniJeu } from './types'

// La maison qui flotte (maisons amphibies) : on pose les meubles sur le plancher pendant que l'eau
// monte. Quand la maison se soulève, elle doit rester de niveau : les masses de part et d'autre
// du centre doivent s'équilibrer. Les places vont de -demiLargeur (gauche) à +demiLargeur (droite).

export type Meuble = {
  nom: string
  masse: number
}

export type ChargeFixe = Meuble & {
  place: number
}

export type Maison = {
  fixe: ChargeFixe
  meubles: Meuble[]
}

export type ParametresFlottaison = TextesDuMiniJeu & {
  catalogue: Meuble[]
  chargesFixes: Meuble[]
  demiLargeur: number
  tolerance: number
  meublesParMaison: number
  maisons: number
  maisonsAReussir: number
  secondesParMaison: number
}

export type DonneesFlottaison = {
  maisons: Maison[]
  demiLargeur: number
  tolerance: number
  maisonsAReussir: number
  secondesParMaison: number
}

// Pour chaque maison jouée, la place de chaque meuble posé, dans l'ordre.
export type ReponseFlottaison = {
  places: number[][]
}

export const MINI_JEU_FLOTTAISON: ParametresFlottaison = {
  titre: 'La maison qui flotte',
  consigne:
    "L'eau monte autour de la maison. Posez chaque meuble sur le plancher pour qu'elle reste de niveau " +
    "quand elle se soulèvera : le niveau à bulle vous guide. Deux maisons sur trois doivent monter bien droites.",
  explication:
    'Une maison amphibie repose sur des fondations creuses, comme une coque. Quand l\'eau arrive, la ' +
    'poussée la soulève et des poteaux la guident pour qu\'elle monte droit, sans dériver. Le poids doit ' +
    'être bien réparti, comme dans un bateau. À Amsterdam, les maisons de Schoonschip flottaient déjà sur ' +
    "un canal en 2020. En 2041, c'est la norme dans les zones inondables : on ne déménage plus, on monte.",
  catalogue: [
    { nom: 'Piano', masse: 4 },
    { nom: 'Armoire', masse: 3 },
    { nom: 'Bibliothèque', masse: 3 },
    { nom: 'Lit', masse: 2 },
    { nom: 'Canapé', masse: 2 },
    { nom: 'Table', masse: 1 },
    { nom: 'Fauteuil', masse: 1 },
  ],
  chargesFixes: [
    { nom: 'Cuisine', masse: 3 },
    { nom: 'Escalier', masse: 2 },
    { nom: 'Poêle', masse: 4 },
  ],
  demiLargeur: 4,
  tolerance: 1,
  meublesParMaison: 4,
  maisons: 3,
  maisonsAReussir: 2,
  secondesParMaison: 20,
}

// Positif : la maison penche à droite.
export function coupleDeLaMaison(maison: Maison, places: number[]): number {
  let couple = maison.fixe.place * maison.fixe.masse
  places.forEach((place, rang) => {
    couple += place * maison.meubles[rang].masse
  })
  return couple
}

export function deNiveau(maison: Maison, places: number[], tolerance: number): boolean {
  return places.length === maison.meubles.length && Math.abs(coupleDeLaMaison(maison, places)) <= tolerance
}
