import {
  MINI_JEU_ASPIRATEUR,
  arriveeDe,
  demiLargeurDeCapture,
  pointsDe,
  type DonneesAspirateur,
  type Espece,
  type Molecule,
} from '../../shared/miniJeux/aspirateur'
import { ErreurDeVisite } from '../visiteurs'
import { exigerUneDureeMinimale, lireListe, nombreAuHasard } from './outils'
import type { ModuleDeMiniJeu, PartieEnCours } from './types'

type Secret = {
  donnees: DonneesAspirateur
}

const BORD = 34
const LARGEUR_DE_LA_SCENE = 560
// Le site déplace le capteur par pas de 10 ms.
const MARGE_DU_PAS = 0.02

function tirerUneEspece(): Espece {
  if (nombreAuHasard(0, 1) < MINI_JEU_ASPIRATEUR.partDeCO2) {
    return 'co2'
  }
  return nombreAuHasard(0, 1) < 0.6 ? 'n2' : 'o2'
}

function tirerLesMolecules(): Molecule[] {
  const { secondes, dureeDeChute, intervalleAuDebut, intervalleALaFin } = MINI_JEU_ASPIRATEUR
  const dernierDepart = secondes - dureeDeChute - 0.4
  const molecules: Molecule[] = []
  let depart = 0.6
  while (depart < dernierDepart) {
    const avancement = depart / dernierDepart
    const intervalle = intervalleAuDebut + (intervalleALaFin - intervalleAuDebut) * avancement
    molecules.push({
      espece: tirerUneEspece(),
      x: Math.round(nombreAuHasard(BORD, LARGEUR_DE_LA_SCENE - BORD)),
      depart: Math.round(depart * 100) / 100,
    })
    depart += intervalle * nombreAuHasard(0.8, 1.2)
  }
  return molecules
}

function assezDeCO2(molecules: Molecule[]): boolean {
  const nombre = molecules.filter((molecule) => molecule.espece === 'co2').length
  return nombre >= MINI_JEU_ASPIRATEUR.scoreNecessaire + 6
}

function lireCaptures(reponse: unknown, nombreDeMolecules: number): number[] {
  const captures = lireListe(reponse, 'captures', nombreDeMolecules)
  const valides = captures.every(
    (rang, position) =>
      Number.isInteger(rang) &&
      (rang as number) >= 0 &&
      (rang as number) < nombreDeMolecules &&
      (position === 0 || (rang as number) > (captures[position - 1] as number)),
  )
  if (!valides) {
    throw new ErreurDeVisite('Cette partie a envoyé des captures impossibles.')
  }
  return captures as number[]
}

// Entre deux captures, le capteur n'a pas pu aller plus vite que sa vitesse.
function verifierLesDeplacements(captures: number[], donnees: DonneesAspirateur) {
  const { molecules, vitesseDuCapteur, dureeDeChute } = donnees
  const portee = 2 * demiLargeurDeCapture(donnees) + 1
  for (let position = 1; position < captures.length; position++) {
    const avant = molecules[captures[position - 1]]
    const apres = molecules[captures[position]]
    const temps = arriveeDe(apres, dureeDeChute) - arriveeDe(avant, dureeDeChute) + MARGE_DU_PAS
    if (Math.abs(apres.x - avant.x) > vitesseDuCapteur * temps + portee) {
      throw new ErreurDeVisite('Le capteur ne peut pas aller aussi vite.')
    }
  }
}

function verifier(partie: PartieEnCours<Secret>, reponse: unknown) {
  const { donnees } = partie.secret
  const captures = lireCaptures(reponse, donnees.molecules.length)
  verifierLesDeplacements(captures, donnees)
  if (captures.length > 0) {
    const derniere = donnees.molecules[captures[captures.length - 1]]
    exigerUneDureeMinimale(partie, arriveeDe(derniere, donnees.dureeDeChute) * 1000)
  }

  const especes = captures.map((rang) => donnees.molecules[rang].espece)
  const co2 = especes.filter((espece) => espece === 'co2').length
  const erreurs = especes.length - co2
  const score = especes.reduce((total, espece) => total + pointsDe(espece), 0)
  const totalDeCO2 = donnees.molecules.filter((molecule) => molecule.espece === 'co2').length

  return {
    reussi: score >= donnees.scoreNecessaire,
    score: Math.max(score, 0),
    scoreMaximum: donnees.scoreNecessaire,
    bilan: `${Math.max(score, 0)} points sur les ${donnees.scoreNecessaire} nécessaires.`,
    lignes: [
      { texte: `CO₂ capturé : ${co2} sur ${totalDeCO2}`, juste: true },
      {
        texte: `Oxygène ou azote aspiré : ${erreurs} fois`,
        juste: erreurs === 0,
        explication: "Ces molécules n'ont rien à faire dans le filtre.",
      },
    ],
  }
}

export const miniJeuAspirateur: ModuleDeMiniJeu<DonneesAspirateur, Secret> = {
  textes: MINI_JEU_ASPIRATEUR,

  commencer() {
    const { titre, consigne, explication, ...reglages } = MINI_JEU_ASPIRATEUR
    let molecules = tirerLesMolecules()
    while (!assezDeCO2(molecules)) {
      molecules = tirerLesMolecules()
    }
    const donnees: DonneesAspirateur = { ...reglages, molecules }
    return { donnees, secret: { donnees } }
  },

  verifier,
}
