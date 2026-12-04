import {
  MINI_JEU_HORLOGES,
  dansLaBande,
  etatAuTemps,
  toutesDansLaBande,
  type DonneesHorloges,
  type Dose,
} from '../../shared/miniJeux/horloges'
import type { LigneDeBilan } from '../../shared/miniJeux/types'
import { ErreurDeVisite } from '../visiteurs'
import { exigerUneDureeMinimale, lireListe, lireNombre, melanger, nombreAuHasard } from './outils'
import type { ModuleDeMiniJeu, PartieEnCours } from './types'

const DOSES_MAXIMUM = 300
// Le site compte le temps de jeu sans les pauses : il ne peut pas dépasser le temps réel.
const MARGE_EN_MILLISECONDES = 400

type Secret = {
  donnees: DonneesHorloges
}

function tirerLesCellules(): DonneesHorloges {
  const { noms, ageMinimum, ageMaximumAuDepart, vitesseMinimum, vitesseMaximum } = MINI_JEU_HORLOGES
  const cellules = melanger(noms).map((nom) => ({
    nom,
    age: Math.round(nombreAuHasard(ageMinimum, ageMaximumAuDepart)),
    vitesse: Math.round(nombreAuHasard(vitesseMinimum, vitesseMaximum) * 10) / 10,
  }))
  const { ageMaximum, bandeBasse, bandeHaute, dose, secondes } = MINI_JEU_HORLOGES
  return { cellules, ageMaximum, bandeBasse, bandeHaute, dose, secondes }
}

function lireDoses(reponse: unknown, donnees: DonneesHorloges, fin: number): Dose[] {
  const doses = lireListe(reponse, 'doses', DOSES_MAXIMUM).map((dose) => ({
    cellule: lireNombre(dose, 'cellule', 0, donnees.cellules.length - 1),
    temps: lireNombre(dose, 'temps', 0, fin),
  }))
  const valides = doses.every(
    (dose, rang) => Number.isInteger(dose.cellule) && (rang === 0 || dose.temps >= doses[rang - 1].temps),
  )
  if (!valides) {
    throw new ErreurDeVisite('Cette partie a envoyé des doses impossibles.')
  }
  return doses
}

function verifier(partie: PartieEnCours<Secret>, reponse: unknown) {
  const { donnees } = partie.secret
  const fin = lireNombre(reponse, 'fin', 0, donnees.secondes)
  exigerUneDureeMinimale(partie, fin * 1000 - MARGE_EN_MILLISECONDES)
  const doses = lireDoses(reponse, donnees, fin)

  const etat = etatAuTemps(donnees, doses, fin)
  const lignes: LigneDeBilan[] = donnees.cellules.map((cellule, rang) => {
    const age = Math.round(etat.ages[rang])
    if (etat.oubliees[rang]) {
      return { texte: `${cellule.nom} : redevenue cellule souche, elle a oublié son rôle`, juste: false }
    }
    return { texte: `${cellule.nom} : âge ${age}`, juste: dansLaBande(donnees, etat.ages[rang]) }
  })
  const justes = lignes.filter((ligne) => ligne.juste).length

  return {
    reussi: toutesDansLaBande(donnees, etat),
    score: justes,
    scoreMaximum: donnees.cellules.length,
    bilan: `${justes} cellule${justes > 1 ? 's' : ''} sur ${donnees.cellules.length} dans la bande, avec ${doses.length} dose${doses.length > 1 ? 's' : ''}.`,
    lignes,
  }
}

export const miniJeuHorloges: ModuleDeMiniJeu<DonneesHorloges, Secret> = {
  textes: MINI_JEU_HORLOGES,

  commencer() {
    const donnees = tirerLesCellules()
    return { donnees, secret: { donnees } }
  },

  verifier,
}
