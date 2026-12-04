import type { Rectangle } from '../monde/agencement'
import { COLLINES, hauteurDuTerrain, NIVEAU_EN_2026 } from '../monde/relief'

// La carte couvre le musée, la plaine, les collines et la baie, sur 500 mètres de côté.
export const EMPRISE_DE_LA_CARTE: Rectangle = { x: [-230, 270], z: [-250, 250] }
export const COTE_DE_LA_CARTE = EMPRISE_DE_LA_CARTE.x[1] - EMPRISE_DE_LA_CARTE.x[0]

// Une case tous les 2,5 mètres : le relief se calcule une seule fois, puis on ne fait que le recolorier.
export const CASES_PAR_COTE = 200
const PAS = COTE_DE_LA_CARTE / CASES_PAR_COTE

export type ReliefDeLaCarte = {
  hauteurs: Float32Array
  lumieres: Float32Array
  terresDe2026: number
}

type Couleur = [number, number, number]

const MER_PEU_PROFONDE: Couleur = [176, 202, 201]
const MER_PROFONDE: Couleur = [86, 121, 132]
const RIVAGE: Couleur = [226, 215, 184]
const PLAINE: Couleur = [178, 186, 145]
const PRAIRIE_HAUTE: Couleur = [139, 154, 112]
const ROCHE: Couleur = [184, 178, 160]
const LIGNE_DE_COTE: Couleur = [82, 76, 66]
const LIGNE_DE_COTE_CONTRASTEE: Couleur = [20, 20, 18]

let reliefEnMemoire: ReliefDeLaCarte | null = null

function calculerLesHauteurs(): Float32Array {
  const hauteurs = new Float32Array(CASES_PAR_COTE * CASES_PAR_COTE)
  for (let ligne = 0; ligne < CASES_PAR_COTE; ligne++) {
    const z = EMPRISE_DE_LA_CARTE.z[0] + (ligne + 0.5) * PAS
    for (let colonne = 0; colonne < CASES_PAR_COTE; colonne++) {
      const x = EMPRISE_DE_LA_CARTE.x[0] + (colonne + 0.5) * PAS
      hauteurs[ligne * CASES_PAR_COTE + colonne] = hauteurDuTerrain(x, z)
    }
  }
  return hauteurs
}

function hauteurA(hauteurs: Float32Array, colonne: number, ligne: number): number {
  const c = Math.min(Math.max(colonne, 0), CASES_PAR_COTE - 1)
  const l = Math.min(Math.max(ligne, 0), CASES_PAR_COTE - 1)
  return hauteurs[l * CASES_PAR_COTE + c]
}

// La lumière vient du nord-ouest, comme sur les cartes anciennes : les pentes tournées vers elle s'éclairent.
function calculerLesLumieres(hauteurs: Float32Array): Float32Array {
  const lumieres = new Float32Array(hauteurs.length)
  for (let ligne = 0; ligne < CASES_PAR_COTE; ligne++) {
    for (let colonne = 0; colonne < CASES_PAR_COTE; colonne++) {
      const penteX = (hauteurA(hauteurs, colonne + 1, ligne) - hauteurA(hauteurs, colonne - 1, ligne)) / (2 * PAS)
      const penteZ = (hauteurA(hauteurs, colonne, ligne + 1) - hauteurA(hauteurs, colonne, ligne - 1)) / (2 * PAS)
      const lumiere = 1 + (penteX + penteZ) * 0.35
      lumieres[ligne * CASES_PAR_COTE + colonne] = Math.min(Math.max(lumiere, 0.72), 1.18)
    }
  }
  return lumieres
}

export function reliefDeLaCarte(): ReliefDeLaCarte {
  if (!reliefEnMemoire) {
    const hauteurs = calculerLesHauteurs()
    const terresDe2026 = hauteurs.filter((hauteur) => hauteur > NIVEAU_EN_2026).length
    reliefEnMemoire = { hauteurs, lumieres: calculerLesLumieres(hauteurs), terresDe2026 }
  }
  return reliefEnMemoire
}

function melanger(a: Couleur, b: Couleur, t: number): Couleur {
  const part = Math.min(Math.max(t, 0), 1)
  return [a[0] + (b[0] - a[0]) * part, a[1] + (b[1] - a[1]) * part, a[2] + (b[2] - a[2]) * part]
}

function couleurDeLaMer(profondeur: number): Couleur {
  return melanger(MER_PEU_PROFONDE, MER_PROFONDE, profondeur / 18)
}

function couleurDeLaTerre(hauteur: number, altitude: number, lumiere: number): Couleur {
  if (altitude < 0.8) {
    return RIVAGE
  }
  const herbe = melanger(PLAINE, PRAIRIE_HAUTE, (hauteur - NIVEAU_EN_2026) / 28)
  const couleur = melanger(herbe, ROCHE, (hauteur + 12) / 5)
  return [couleur[0] * lumiere, couleur[1] * lumiere, couleur[2] * lumiere]
}

function auBordDeLaMer(hauteurs: Float32Array, colonne: number, ligne: number, niveau: number): boolean {
  return (
    hauteurA(hauteurs, colonne + 1, ligne) <= niveau ||
    hauteurA(hauteurs, colonne - 1, ligne) <= niveau ||
    hauteurA(hauteurs, colonne, ligne + 1) <= niveau ||
    hauteurA(hauteurs, colonne, ligne - 1) <= niveau
  )
}

export function colorierLaCarte(image: ImageData, relief: ReliefDeLaCarte, niveau: number, contrasteEleve: boolean) {
  const { hauteurs, lumieres } = relief
  const ligneDeCote = contrasteEleve ? LIGNE_DE_COTE_CONTRASTEE : LIGNE_DE_COTE

  for (let ligne = 0; ligne < CASES_PAR_COTE; ligne++) {
    for (let colonne = 0; colonne < CASES_PAR_COTE; colonne++) {
      const index = ligne * CASES_PAR_COTE + colonne
      const hauteur = hauteurs[index]

      let couleur: Couleur
      if (hauteur <= niveau) {
        couleur = couleurDeLaMer(niveau - hauteur)
      } else if (auBordDeLaMer(hauteurs, colonne, ligne, niveau)) {
        couleur = ligneDeCote
      } else {
        couleur = couleurDeLaTerre(hauteur, hauteur - niveau, lumieres[index])
      }

      image.data[index * 4] = couleur[0]
      image.data[index * 4 + 1] = couleur[1]
      image.data[index * 4 + 2] = couleur[2]
      image.data[index * 4 + 3] = 255
    }
  }
}

export function partDesTerresNoyees(relief: ReliefDeLaCarte, niveau: number): number {
  let noyees = 0
  for (const hauteur of relief.hauteurs) {
    if (hauteur > NIVEAU_EN_2026 && hauteur <= niveau) {
      noyees++
    }
  }
  return relief.terresDe2026 > 0 ? noyees / relief.terresDe2026 : 0
}

export function collinesAuSec(niveau: number): number {
  return COLLINES.filter((colline) => colline.sommet > niveau).length
}

export function placeSurLaCarte(x: number, z: number): { left: string; top: string } {
  return {
    left: `${((x - EMPRISE_DE_LA_CARTE.x[0]) / COTE_DE_LA_CARTE) * 100}%`,
    top: `${((z - EMPRISE_DE_LA_CARTE.z[0]) / COTE_DE_LA_CARTE) * 100}%`,
  }
}

export function dansLaCarte(x: number, z: number): boolean {
  return (
    x >= EMPRISE_DE_LA_CARTE.x[0] &&
    x <= EMPRISE_DE_LA_CARTE.x[1] &&
    z >= EMPRISE_DE_LA_CARTE.z[0] &&
    z <= EMPRISE_DE_LA_CARTE.z[1]
  )
}
