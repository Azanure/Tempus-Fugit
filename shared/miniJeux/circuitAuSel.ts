import type { TextesDuMiniJeu } from './types'

// Le circuit au sel (batterie au sel) : tourner les cases de fil pour relier la batterie
// à toutes les maisons avant la nuit. Le serveur refait le circuit à partir des rotations.

// Les côtés d'une case, à additionner : 5 = un fil droit vertical, 3 = un coude haut-droite…
export const HAUT = 1
export const DROITE = 2
export const BAS = 4
export const GAUCHE = 8
export const COTES = [HAUT, DROITE, BAS, GAUCHE]

export type GenreDeCase = 'batterie' | 'maison' | 'fil'

export type CaseDuCircuit = {
  genre: GenreDeCase
  connexions: number
}

export type ParametresCircuitAuSel = TextesDuMiniJeu & {
  colonnes: number
  lignes: number
  secondes: number
}

export type DonneesCircuitAuSel = Omit<ParametresCircuitAuSel, keyof TextesDuMiniJeu> & {
  // Ligne par ligne, de gauche à droite. Seuls les fils tournent.
  cases: CaseDuCircuit[]
}

// Le nombre de quarts de tour (sens horaire) donnés à chaque case.
export type ReponseCircuitAuSel = {
  quarts: number[]
}

export const MINI_JEU_CIRCUIT_AU_SEL: ParametresCircuitAuSel = {
  titre: 'Le circuit au sel',
  consigne:
    "Le soleil a chargé la batterie au sel. Tournez les fils pour qu'elle éclaire toutes les maisons " +
    'avant la nuit. La batterie et les maisons ne bougent pas.',
  explication:
    "La batterie au sel n'a pas besoin de lithium : elle utilise le sodium, présent partout, dans le sel " +
    'de cuisine comme dans la mer. Déjà fabriquées en Chine au milieu des années 2020, les batteries ' +
    'sodium-ion deviennent en 2027 assez puissantes et bon marché pour les voitures et les réseaux. ' +
    "Elles ne prennent pas feu, et l'électricité du soleil peut enfin attendre la nuit.",
  colonnes: 5,
  lignes: 4,
  secondes: 90,
}

export function oppose(cote: number): number {
  return cote <= DROITE ? cote * 4 : cote / 4
}

export function tourner(connexions: number, quarts: number): number {
  let resultat = connexions
  for (let quart = 0; quart < quarts % 4; quart++) {
    resultat = ((resultat << 1) | (resultat >> 3)) & 15
  }
  return resultat
}

export function voisin(position: number, cote: number, colonnes: number, lignes: number): number | null {
  const colonne = position % colonnes
  const ligne = Math.floor(position / colonnes)
  if (cote === HAUT) {
    return ligne > 0 ? position - colonnes : null
  }
  if (cote === BAS) {
    return ligne < lignes - 1 ? position + colonnes : null
  }
  if (cote === GAUCHE) {
    return colonne > 0 ? position - 1 : null
  }
  return colonne < colonnes - 1 ? position + 1 : null
}

// Les cases reliées à la batterie : deux cases se touchent si leurs fils se font face.
export function casesAlimentees(cases: CaseDuCircuit[], colonnes: number, lignes: number): boolean[] {
  const alimentees = cases.map(() => false)
  const aVisiter = cases.flatMap((uneCase, position) => (uneCase.genre === 'batterie' ? [position] : []))
  aVisiter.forEach((position) => (alimentees[position] = true))

  while (aVisiter.length > 0) {
    const position = aVisiter.pop() as number
    for (const cote of COTES) {
      const suivante = voisin(position, cote, colonnes, lignes)
      const relies =
        suivante !== null &&
        (cases[position].connexions & cote) !== 0 &&
        (cases[suivante].connexions & oppose(cote)) !== 0
      if (relies && !alimentees[suivante]) {
        alimentees[suivante] = true
        aVisiter.push(suivante)
      }
    }
  }
  return alimentees
}

export function maisonsEclairees(cases: CaseDuCircuit[], alimentees: boolean[]): number {
  return cases.filter((uneCase, position) => uneCase.genre === 'maison' && alimentees[position]).length
}
