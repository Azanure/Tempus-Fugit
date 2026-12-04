import type { TextesDuMiniJeu } from './types'

// L'imprimante à organes : on guide la tête d'impression le long du contour d'un rein.
// La tête avance toute seule ; le joueur choisit sa direction. Pas de secret ici.

export type Point = { x: number; y: number }

export type ParametresImpression = TextesDuMiniJeu & {
  // En unités de la scène (560 × 220) par seconde.
  vitesse: number
  // Vitesse de rotation maximale de la tête, en radians par seconde.
  virageParSeconde: number
  // Demi-largeur de la bande dorée autour du contour.
  tolerance: number
  nombreDeReperes: number
  rayonDUnRepere: number
  precisionNecessaire: number
  couvertureNecessaire: number
  secondesMaximum: number
  // La position de la tête est relevée à ce rythme, en secondes de jeu.
  pasDuReleve: number
}

export type DonneesImpression = Omit<ParametresImpression, keyof TextesDuMiniJeu> & {
  contour: Point[]
}

// Les positions relevées, à plat : x0, y0, x1, y1…
export type ReponseImpression = {
  trace: number[]
}

export type BilanDuTrace = {
  precision: number
  couverture: number
  reperesImprimes: boolean[]
}

export const MINI_JEU_IMPRESSION: ParametresImpression = {
  titre: "L'imprimante à organes",
  consigne:
    "Guidez la tête d'impression tout autour du rein, dans la bande dorée : elle y dépose les cellules du patient. " +
    'Il faut imprimer presque tout le contour, avec au moins 75 % du tracé dans la bande.',
  explication:
    "En 2030, les imprimantes déposent les propres cellules du patient, couche après couche, sur une structure " +
    "qui se dissout ensuite. Le contour n'est que le début : une IA dessine aussi les vaisseaux les plus fins, " +
    "que personne ne savait reproduire, et sans eux l'organe mourrait. Comme il est fait de ses cellules, " +
    "le corps ne le rejette pas, et la liste d'attente des greffes disparaît.",
  vitesse: 40,
  virageParSeconde: 2.6,
  tolerance: 10,
  nombreDeReperes: 40,
  rayonDUnRepere: 13,
  precisionNecessaire: 0.75,
  couvertureNecessaire: 0.9,
  secondesMaximum: 40,
  pasDuReleve: 0.1,
}

const POINTS_DU_REIN: Point[] = [
  { x: 282, y: 16 },
  { x: 326, y: 26 },
  { x: 352, y: 62 },
  { x: 360, y: 110 },
  { x: 352, y: 158 },
  { x: 326, y: 194 },
  { x: 282, y: 206 },
  { x: 242, y: 192 },
  { x: 222, y: 160 },
  { x: 238, y: 130 },
  { x: 246, y: 110 },
  { x: 238, y: 90 },
  { x: 222, y: 60 },
  { x: 240, y: 28 },
]

function catmullRom(a: Point, b: Point, c: Point, d: Point, t: number): Point {
  const t2 = t * t
  const t3 = t2 * t
  const melange = (p0: number, p1: number, p2: number, p3: number) =>
    0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  return { x: melange(a.x, b.x, c.x, d.x), y: melange(a.y, b.y, c.y, d.y) }
}

function courbeFermee(points: Point[], pasParSegment: number): Point[] {
  const courbe: Point[] = []
  const nombre = points.length
  for (let rang = 0; rang < nombre; rang++) {
    const a = points[(rang - 1 + nombre) % nombre]
    const b = points[rang]
    const c = points[(rang + 1) % nombre]
    const d = points[(rang + 2) % nombre]
    for (let pas = 0; pas < pasParSegment; pas++) {
      courbe.push(catmullRom(a, b, c, d, pas / pasParSegment))
    }
  }
  return courbe
}

export function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

// Des points à intervalles égaux le long d'une courbe fermée.
function repartir(courbe: Point[], nombre: number): Point[] {
  const longueurs = [0]
  for (let rang = 1; rang <= courbe.length; rang++) {
    longueurs.push(longueurs[rang - 1] + distance(courbe[rang - 1], courbe[rang % courbe.length]))
  }
  const total = longueurs[longueurs.length - 1]
  const points: Point[] = []
  let segment = 0
  for (let rang = 0; rang < nombre; rang++) {
    const cible = (rang / nombre) * total
    while (longueurs[segment + 1] < cible) {
      segment++
    }
    const debut = courbe[segment]
    const fin = courbe[(segment + 1) % courbe.length]
    const t = (cible - longueurs[segment]) / (longueurs[segment + 1] - longueurs[segment])
    points.push({ x: debut.x + (fin.x - debut.x) * t, y: debut.y + (fin.y - debut.y) * t })
  }
  return points
}

export function contourDuRein(miroir: boolean): Point[] {
  const points = repartir(courbeFermee(POINTS_DU_REIN, 12), 120)
  return points.map((point) => ({
    x: Math.round((miroir ? 560 - point.x : point.x) * 10) / 10,
    y: Math.round(point.y * 10) / 10,
  }))
}

function distanceAuSegment(point: Point, a: Point, b: Point): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const longueur = dx * dx + dy * dy
  const t = longueur === 0 ? 0 : Math.min(1, Math.max(0, ((point.x - a.x) * dx + (point.y - a.y) * dy) / longueur))
  return distance(point, { x: a.x + dx * t, y: a.y + dy * t })
}

export function distanceAuContour(point: Point, contour: Point[]): number {
  let plusPetite = Infinity
  for (let rang = 0; rang < contour.length; rang++) {
    plusPetite = Math.min(plusPetite, distanceAuSegment(point, contour[rang], contour[(rang + 1) % contour.length]))
  }
  return plusPetite
}

export function reperesDuContour(contour: Point[], nombre: number): Point[] {
  return Array.from({ length: nombre }, (_, rang) => contour[Math.floor((rang * contour.length) / nombre)])
}

export function dansLaBande(point: Point, contour: Point[], tolerance: number): boolean {
  return distanceAuContour(point, contour) <= tolerance
}

// Marque les repères proches d'un point imprimé dans la bande.
export function imprimerAutour(point: Point, reperes: Point[], imprimes: boolean[], rayon: number) {
  for (const [rang, repere] of reperes.entries()) {
    if (!imprimes[rang] && distance(point, repere) <= rayon) {
      imprimes[rang] = true
    }
  }
}

export function bilanDuTrace(trace: Point[], contour: Point[], reglages: DonneesImpression): BilanDuTrace {
  const reperes = reperesDuContour(contour, reglages.nombreDeReperes)
  const reperesImprimes = reperes.map(() => false)
  let dedans = 0
  for (const point of trace) {
    if (dansLaBande(point, contour, reglages.tolerance)) {
      dedans++
      imprimerAutour(point, reperes, reperesImprimes, reglages.rayonDUnRepere)
    }
  }
  return {
    precision: trace.length === 0 ? 0 : dedans / trace.length,
    couverture: reperesImprimes.filter(Boolean).length / reperes.length,
    reperesImprimes,
  }
}

export function pourcentage(part: number): string {
  return `${Math.floor(part * 100)} %`
}
