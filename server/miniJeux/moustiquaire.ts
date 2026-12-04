import { randomInt } from 'node:crypto'
import {
  MINI_JEU_MOUSTIQUAIRE,
  TOLERANCE_APRES_LA_DISPARITION,
  compterLesPoints,
  type Apparition,
  type Bestiole,
  type DonneesMoustiquaire,
  type Prise,
} from '../../shared/miniJeux/moustiquaire'
import type { LigneDeBilan } from '../../shared/miniJeux/types'
import { ErreurDeVisite } from '../visiteurs'
import { exigerUneDureeMinimale, lireChamp, lireListe, nombreAuHasard, pluriel } from './outils'
import type { ModuleDeMiniJeu, PartieEnCours } from './types'

const PREMIERE_APPARITION = 0.8
const DERNIERE_APPARITION_AVANT_LA_FIN = 1.2

type Secret = {
  apparitions: Apparition[]
}

function tirerUneBestiole(): Bestiole {
  const tirage = randomInt(100)
  if (tirage < 70) {
    return 'anophele'
  }
  return tirage < 85 ? 'abeille' : 'coccinelle'
}

function cachetteLibre(apparitions: Apparition[], debut: number): number {
  const occupees = apparitions
    .filter((apparition) => apparition.debut + apparition.duree > debut)
    .map((apparition) => apparition.cachette)
  const libres = Array.from({ length: MINI_JEU_MOUSTIQUAIRE.cachettes }, (_, cachette) => cachette).filter(
    (cachette) => !occupees.includes(cachette),
  )
  return libres[randomInt(libres.length)]
}

// La nuit avance : les insectes sortent de plus en plus souvent et restent de moins en moins.
function tirerLesApparitions(): Apparition[] {
  const { secondes } = MINI_JEU_MOUSTIQUAIRE
  const apparitions: Apparition[] = []
  let debut = PREMIERE_APPARITION

  while (debut < secondes - DERNIERE_APPARITION_AVANT_LA_FIN) {
    const avancement = debut / secondes
    apparitions.push({
      cachette: cachetteLibre(apparitions, debut),
      bestiole: tirerUneBestiole(),
      debut: Math.round(debut * 100) / 100,
      duree: Math.round((1.5 - 0.45 * avancement) * 100) / 100,
    })
    debut += nombreAuHasard(0.65, 1.05) - 0.2 * avancement
  }
  return apparitions
}

function lireLesPrises(reponse: unknown, apparitions: Apparition[]): Prise[] {
  const prises = lireListe(reponse, 'prises', apparitions.length).map((prise) => ({
    rang: lireChamp(prise, 'rang'),
    instant: lireChamp(prise, 'instant'),
  }))
  const rangs = new Set<number>()

  for (const { rang, instant } of prises) {
    const apparition = typeof rang === 'number' ? apparitions[rang] : undefined
    const aTemps =
      apparition !== undefined &&
      typeof instant === 'number' &&
      instant >= apparition.debut &&
      instant <= apparition.debut + apparition.duree + TOLERANCE_APRES_LA_DISPARITION
    if (!aTemps || rangs.has(rang as number)) {
      throw new ErreurDeVisite('Cette partie a envoyé une prise impossible.')
    }
    rangs.add(rang as number)
  }
  return prises as Prise[]
}

function verifier(partie: PartieEnCours<Secret>, reponse: unknown) {
  const { secondes, objectif, penalite } = MINI_JEU_MOUSTIQUAIRE
  const { apparitions } = partie.secret
  const prises = lireLesPrises(reponse, apparitions)
  exigerUneDureeMinimale(partie, (secondes - 1) * 1000)

  const points = compterLesPoints(apparitions, prises, penalite)
  const anophelesPris = prises.filter((prise) => apparitions[prise.rang].bestiole === 'anophele').length
  const anopheles = apparitions.filter((apparition) => apparition.bestiole === 'anophele').length
  const utilesPris = prises.length - anophelesPris
  const utiles = apparitions.length - anopheles

  const lignes: LigneDeBilan[] = [
    { texte: `Moustiques anophèles attrapés : ${anophelesPris} sur ${anopheles}`, juste: points >= objectif },
    {
      texte: `Abeilles et coccinelles épargnées : ${utiles - utilesPris} sur ${utiles}`,
      juste: utilesPris === 0,
      explication: 'Les pollinisateurs ne transmettent pas le paludisme.',
    },
  ]

  return {
    reussi: points >= objectif,
    score: points,
    scoreMaximum: objectif,
    bilan: `${pluriel(points, 'point')} sur les ${objectif} demandés.`,
    lignes,
  }
}

export const miniJeuMoustiquaire: ModuleDeMiniJeu<DonneesMoustiquaire, Secret> = {
  textes: MINI_JEU_MOUSTIQUAIRE,

  commencer() {
    const { titre, consigne, explication, ...reglesDuJeu } = MINI_JEU_MOUSTIQUAIRE
    const apparitions = tirerLesApparitions()
    return { donnees: { ...reglesDuJeu, apparitions }, secret: { apparitions } }
  },

  verifier,
}
