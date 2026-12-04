import { Color, Vector3 } from 'three'
import { DIRECTION_DU_SOLEIL } from '../agencement'
import { POSITION_DE_LA_LUNE } from '../relief'

// Tout ce qui change avec l'heure du jour : le ciel, le soleil, la brume, l'eau et les lampes.
export type HeureDuJour = {
  soleilDansLeCiel: Vector3
  directionDeLaLumiere: Vector3
  couleurDeLaLumiere: Color
  intensiteDeLaLumiere: number

  turbidite: number
  rayleigh: number
  diffusion: number
  directionDeLaDiffusion: number

  cielDeLHemisphere: Color
  solDeLHemisphere: Color
  intensiteDeLHemisphere: number
  environnement: number

  couleurDeLaBrume: Color
  debutDeLaBrume: number
  finDeLaBrume: number

  exposition: number
  clarteDeLEau: number
  etoiles: number
  lampes: number
}

function direction(x: number, y: number, z: number): Vector3 {
  return new Vector3(x, y, z).normalize()
}

const DIRECTION_DE_LA_LUNE = direction(...POSITION_DE_LA_LUNE)

const MIDI: HeureDuJour = {
  soleilDansLeCiel: DIRECTION_DU_SOLEIL.clone(),
  directionDeLaLumiere: DIRECTION_DU_SOLEIL.clone(),
  couleurDeLaLumiere: new Color('#fff4e4'),
  intensiteDeLaLumiere: 4.5,

  turbidite: 3,
  rayleigh: 0.9,
  diffusion: 0.004,
  directionDeLaDiffusion: 0.8,

  cielDeLHemisphere: new Color('#eef3f7'),
  solDeLHemisphere: new Color('#d8d2c6'),
  intensiteDeLHemisphere: 0.2,
  environnement: 1,

  couleurDeLaBrume: new Color('#dfe5e6'),
  debutDeLaBrume: 120,
  finDeLaBrume: 900,

  exposition: 1,
  clarteDeLEau: 1,
  etoiles: 0,
  lampes: 0,
}

const AUBE: HeureDuJour = {
  soleilDansLeCiel: direction(0.9, 0.12, 0.42),
  directionDeLaLumiere: direction(0.9, 0.2, 0.38),
  couleurDeLaLumiere: new Color('#ffc890'),
  intensiteDeLaLumiere: 4,

  turbidite: 6,
  rayleigh: 2.2,
  diffusion: 0.006,
  directionDeLaDiffusion: 0.9,

  cielDeLHemisphere: new Color('#f6dccb'),
  solDeLHemisphere: new Color('#cdbba6'),
  intensiteDeLHemisphere: 0.28,
  environnement: 0.72,

  couleurDeLaBrume: new Color('#efd8c6'),
  debutDeLaBrume: 90,
  finDeLaBrume: 760,

  exposition: 1.02,
  clarteDeLEau: 0.85,
  etoiles: 0,
  lampes: 0,
}

const CREPUSCULE: HeureDuJour = {
  soleilDansLeCiel: direction(-0.55, 0.035, -0.83),
  directionDeLaLumiere: direction(-0.55, 0.16, -0.82),
  couleurDeLaLumiere: new Color('#ff9a62'),
  intensiteDeLaLumiere: 3.4,

  turbidite: 9,
  rayleigh: 3,
  diffusion: 0.009,
  directionDeLaDiffusion: 0.94,

  cielDeLHemisphere: new Color('#e6a58a'),
  solDeLHemisphere: new Color('#6e5052'),
  intensiteDeLHemisphere: 0.45,
  environnement: 0.28,

  couleurDeLaBrume: new Color('#c99c94'),
  debutDeLaBrume: 70,
  finDeLaBrume: 650,

  exposition: 0.95,
  clarteDeLEau: 0.6,
  etoiles: 0.15,
  lampes: 0.8,
}

const NUIT: HeureDuJour = {
  soleilDansLeCiel: direction(-0.3, -0.035, -1),
  directionDeLaLumiere: DIRECTION_DE_LA_LUNE.clone(),
  couleurDeLaLumiere: new Color('#a9bfe6'),
  intensiteDeLaLumiere: 1.1,

  turbidite: 2,
  rayleigh: 0.6,
  diffusion: 0.003,
  directionDeLaDiffusion: 0.8,

  cielDeLHemisphere: new Color('#ffd9a8'),
  solDeLHemisphere: new Color('#3a3040'),
  intensiteDeLHemisphere: 0.4,
  environnement: 0.12,

  couleurDeLaBrume: new Color('#0d1424'),
  debutDeLaBrume: 60,
  finDeLaBrume: 600,

  exposition: 1.1,
  clarteDeLEau: 0.22,
  etoiles: 1,
  lampes: 1,
}

export const HEURES_DU_JOUR: Record<string, HeureDuJour> = {
  midi: MIDI,
  aube: AUBE,
  crepuscule: CREPUSCULE,
  nuit: NUIT,
}

export function heureDuJour(id: string): HeureDuJour {
  return HEURES_DU_JOUR[id] ?? MIDI
}

export function copierLHeure(heure: HeureDuJour): HeureDuJour {
  return {
    ...heure,
    soleilDansLeCiel: heure.soleilDansLeCiel.clone(),
    directionDeLaLumiere: heure.directionDeLaLumiere.clone(),
    couleurDeLaLumiere: heure.couleurDeLaLumiere.clone(),
    cielDeLHemisphere: heure.cielDeLHemisphere.clone(),
    solDeLHemisphere: heure.solDeLHemisphere.clone(),
    couleurDeLaBrume: heure.couleurDeLaBrume.clone(),
  }
}

function entre(de: number, a: number, part: number): number {
  return de + (a - de) * part
}

// Écrit dans « resultat » le mélange des deux heures, sans rien créer :
// c'est appelé à chaque image pendant la transition.
export function melangerLesHeures(de: HeureDuJour, a: HeureDuJour, part: number, resultat: HeureDuJour) {
  resultat.soleilDansLeCiel.lerpVectors(de.soleilDansLeCiel, a.soleilDansLeCiel, part).normalize()
  resultat.directionDeLaLumiere.lerpVectors(de.directionDeLaLumiere, a.directionDeLaLumiere, part).normalize()
  resultat.couleurDeLaLumiere.lerpColors(de.couleurDeLaLumiere, a.couleurDeLaLumiere, part)
  resultat.cielDeLHemisphere.lerpColors(de.cielDeLHemisphere, a.cielDeLHemisphere, part)
  resultat.solDeLHemisphere.lerpColors(de.solDeLHemisphere, a.solDeLHemisphere, part)
  resultat.couleurDeLaBrume.lerpColors(de.couleurDeLaBrume, a.couleurDeLaBrume, part)

  resultat.intensiteDeLaLumiere = entre(de.intensiteDeLaLumiere, a.intensiteDeLaLumiere, part)
  resultat.turbidite = entre(de.turbidite, a.turbidite, part)
  resultat.rayleigh = entre(de.rayleigh, a.rayleigh, part)
  resultat.diffusion = entre(de.diffusion, a.diffusion, part)
  resultat.directionDeLaDiffusion = entre(de.directionDeLaDiffusion, a.directionDeLaDiffusion, part)
  resultat.intensiteDeLHemisphere = entre(de.intensiteDeLHemisphere, a.intensiteDeLHemisphere, part)
  resultat.environnement = entre(de.environnement, a.environnement, part)
  resultat.debutDeLaBrume = entre(de.debutDeLaBrume, a.debutDeLaBrume, part)
  resultat.finDeLaBrume = entre(de.finDeLaBrume, a.finDeLaBrume, part)
  resultat.exposition = entre(de.exposition, a.exposition, part)
  resultat.clarteDeLEau = entre(de.clarteDeLEau, a.clarteDeLEau, part)
  resultat.etoiles = entre(de.etoiles, a.etoiles, part)
  resultat.lampes = entre(de.lampes, a.lampes, part)
}

// L'heure qu'il fait en ce moment dans la scène, lue à chaque image par l'eau, les lampes et les particules.
export const heureActuelle: HeureDuJour = copierLHeure(MIDI)
