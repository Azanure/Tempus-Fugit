import type { TextesDuMiniJeu } from './types'

// La mise à l'abri (l'Arche des graines) : pousser les caisses de semences jusqu'aux niches de la réserve.
// Plan : « # » roche, « . » niche, « $ » caisse, « * » caisse dans une niche, « @ » gardien.

export type Direction = 'h' | 'b' | 'g' | 'd'

export const DECALAGES: Record<Direction, { x: number; y: number }> = {
  h: { x: 0, y: -1 },
  b: { x: 0, y: 1 },
  g: { x: -1, y: 0 },
  d: { x: 1, y: 0 },
}

export const ANNULER = 'a'
export const RECOMMENCER = 'r'

export type NiveauMiseALAbri = {
  plan: string[]
  pasMaximum: number
}

export type ParametresMiseALAbri = TextesDuMiniJeu & {
  niveaux: NiveauMiseALAbri[]
}

export type DonneesMiseALAbri = NiveauMiseALAbri

// Tout ce qu'a fait le joueur, dans l'ordre : les pas (h, b, g, d), « a » pour annuler, « r » pour recommencer.
export type ReponseMiseALAbri = {
  journal: string
}

export type Reserve = {
  largeur: number
  hauteur: number
  roches: boolean[]
  niches: boolean[]
}

export type Positions = {
  gardien: number
  caisses: number[]
}

export type Deroulement = {
  positions: Positions
  precedentes: Positions[]
  // Annuler ne rend pas les pas déjà faits.
  pas: number
}

export const MINI_JEU_MISE_A_L_ABRI: ParametresMiseALAbri = {
  titre: "La mise à l'abri",
  consigne:
    'Le permafrost fond : rangez les caisses de semences dans les niches dorées de la nouvelle réserve. ' +
    'On pousse une caisse, on ne la tire jamais. On peut annuler ou recommencer, mais chaque pas compte.',
  explication:
    'Depuis 2008, la réserve mondiale de semences du Svalbard garde dans le permafrost des graines venues de ' +
    "presque tous les pays. Ce sont des doubles : si une banque de graines est perdue, on peut la reconstituer. " +
    "Quand le permafrost s'est mis à fondre, il a fallu, en 2038, copier la collection dans d'autres abris, " +
    'plus hauts. De quoi replanter toutes les cultures du monde.',
  niveaux: [
    {
      plan: ['#######', '#  .  #', '# $#$ #', '#  .  #', '#  @  #', '#######'],
      pasMaximum: 50,
    },
    {
      plan: ['#######', '#.   ##', '# $$  #', '##  # #', ' #@  .#', ' ######'],
      pasMaximum: 55,
    },
    {
      plan: ['########', '#   #  #', '# $   .#', '#  #$# #', '#. @   #', '########'],
      pasMaximum: 55,
    },
  ],
}

export function lireLePlan(plan: string[]): { reserve: Reserve; depart: Positions } {
  const largeur = Math.max(...plan.map((ligne) => ligne.length))
  const hauteur = plan.length
  const roches: boolean[] = []
  const niches: boolean[] = []
  const caisses: number[] = []
  let gardien = 0

  plan.forEach((ligne, y) => {
    for (let x = 0; x < largeur; x++) {
      const signe = ligne[x] ?? ' '
      const cellule = y * largeur + x
      roches.push(signe === '#')
      niches.push(signe === '.' || signe === '*' || signe === '+')
      if (signe === '$' || signe === '*') {
        caisses.push(cellule)
      }
      if (signe === '@' || signe === '+') {
        gardien = cellule
      }
    }
  })

  return { reserve: { largeur, hauteur, roches, niches }, depart: { gardien, caisses } }
}

function caseVoisine(reserve: Reserve, cellule: number, direction: Direction): number | null {
  const x = (cellule % reserve.largeur) + DECALAGES[direction].x
  const y = Math.floor(cellule / reserve.largeur) + DECALAGES[direction].y
  const dehors = x < 0 || y < 0 || x >= reserve.largeur || y >= reserve.hauteur
  if (dehors) {
    return null
  }
  const voisine = y * reserve.largeur + x
  return reserve.roches[voisine] ? null : voisine
}

// Renvoie null si le gardien ne peut pas aller dans cette direction.
export function avancer(reserve: Reserve, positions: Positions, direction: Direction): Positions | null {
  const cible = caseVoisine(reserve, positions.gardien, direction)
  if (cible === null) {
    return null
  }
  const caissePoussee = positions.caisses.indexOf(cible)
  if (caissePoussee < 0) {
    return { gardien: cible, caisses: positions.caisses }
  }
  const derriere = caseVoisine(reserve, cible, direction)
  if (derriere === null || positions.caisses.includes(derriere)) {
    return null
  }
  const caisses = [...positions.caisses]
  caisses[caissePoussee] = derriere
  return { gardien: cible, caisses }
}

export function caissesALAbri(reserve: Reserve, positions: Positions): number {
  return positions.caisses.filter((caisse) => reserve.niches[caisse]).length
}

export function estUneDirection(valeur: string): valeur is Direction {
  return valeur in DECALAGES
}

export function deroulementAuDepart(depart: Positions): Deroulement {
  return { positions: depart, precedentes: [], pas: 0 }
}

// Renvoie null si le journal contient un pas impossible.
export function rejouerLeJournal(reserve: Reserve, depart: Positions, journal: string): Deroulement | null {
  let deroulement = deroulementAuDepart(depart)
  for (const action of journal) {
    if (action === RECOMMENCER) {
      deroulement = { ...deroulementAuDepart(depart), pas: deroulement.pas }
    } else if (action === ANNULER) {
      deroulement = annuler(deroulement)
    } else {
      const suivant = estUneDirection(action) ? avancer(reserve, deroulement.positions, action) : null
      if (!suivant) {
        return null
      }
      deroulement = {
        positions: suivant,
        precedentes: [...deroulement.precedentes, deroulement.positions],
        pas: deroulement.pas + 1,
      }
    }
  }
  return deroulement
}

function annuler(deroulement: Deroulement): Deroulement {
  const precedentes = deroulement.precedentes.slice(0, -1)
  const positions = deroulement.precedentes.at(-1) ?? deroulement.positions
  return { positions, precedentes, pas: deroulement.pas }
}
