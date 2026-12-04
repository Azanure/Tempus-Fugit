import {
  MINI_JEU_IMPRESSION,
  bilanDuTrace,
  contourDuRein,
  distance,
  pourcentage,
  type DonneesImpression,
  type Point,
} from '../../shared/miniJeux/impression'
import { ErreurDeVisite } from '../visiteurs'
import { exigerUneDureeMinimale, lireListe, nombreAuHasard } from './outils'
import type { ModuleDeMiniJeu, PartieEnCours } from './types'

type Secret = {
  contour: Point[]
}

const RELEVES_MAXIMUM = Math.ceil(MINI_JEU_IMPRESSION.secondesMaximum / MINI_JEU_IMPRESSION.pasDuReleve) + 5

// Les coordonnées sont arrondies au dixième avant l'envoi.
const MARGE_D_ARRONDI = 0.3

function lireTrace(reponse: unknown): Point[] {
  const nombres = lireListe(reponse, 'trace', RELEVES_MAXIMUM * 2)
  const valides = nombres.length >= 4 && nombres.length % 2 === 0
  if (!valides || !nombres.every((nombre) => typeof nombre === 'number' && nombre >= -50 && nombre <= 610)) {
    throw new ErreurDeVisite('Cette partie a envoyé un tracé impossible.')
  }
  const trace: Point[] = []
  for (let rang = 0; rang < nombres.length; rang += 2) {
    trace.push({ x: nombres[rang] as number, y: nombres[rang + 1] as number })
  }
  return trace
}

// La tête avance à vitesse constante : deux relevés successifs ne peuvent pas être plus éloignés.
function verifierLaVitesse(trace: Point[], contour: Point[]) {
  const pasMaximum = MINI_JEU_IMPRESSION.vitesse * MINI_JEU_IMPRESSION.pasDuReleve + MARGE_D_ARRONDI
  const departJuste = distance(trace[0], contour[0]) <= pasMaximum
  const vitesseJuste = trace.every((point, rang) => rang === 0 || distance(point, trace[rang - 1]) <= pasMaximum)
  if (!departJuste || !vitesseJuste) {
    throw new ErreurDeVisite("La tête d'impression ne peut pas aller aussi vite.")
  }
}

function verifier(partie: PartieEnCours<Secret>, reponse: unknown) {
  const { contour } = partie.secret
  const trace = lireTrace(reponse)
  verifierLaVitesse(trace, contour)
  exigerUneDureeMinimale(partie, (trace.length - 1) * MINI_JEU_IMPRESSION.pasDuReleve * 1000)

  const donnees: DonneesImpression = { ...MINI_JEU_IMPRESSION, contour }
  const { precision, couverture } = bilanDuTrace(trace, contour, donnees)
  const precisionJuste = precision >= MINI_JEU_IMPRESSION.precisionNecessaire
  const couvertureJuste = couverture >= MINI_JEU_IMPRESSION.couvertureNecessaire

  return {
    reussi: precisionJuste && couvertureJuste,
    score: Math.floor(Math.min(precision, couverture) * 100),
    scoreMaximum: 100,
    bilan: `Contour imprimé à ${pourcentage(couverture)}, ${pourcentage(precision)} du tracé dans la bande.`,
    lignes: [
      {
        texte: `Contour imprimé : ${pourcentage(couverture)}`,
        juste: couvertureJuste,
        explication: `Il en fallait ${pourcentage(MINI_JEU_IMPRESSION.couvertureNecessaire)}.`,
      },
      {
        texte: `Tracé dans la bande : ${pourcentage(precision)}`,
        juste: precisionJuste,
        explication: `Il en fallait ${pourcentage(MINI_JEU_IMPRESSION.precisionNecessaire)}.`,
      },
    ],
  }
}

export const miniJeuImpression: ModuleDeMiniJeu<DonneesImpression, Secret> = {
  textes: MINI_JEU_IMPRESSION,

  commencer() {
    const { titre, consigne, explication, ...reglages } = MINI_JEU_IMPRESSION
    const contour = contourDuRein(nombreAuHasard(0, 1) < 0.5)
    return { donnees: { ...reglages, contour }, secret: { contour } }
  },

  verifier,
}
