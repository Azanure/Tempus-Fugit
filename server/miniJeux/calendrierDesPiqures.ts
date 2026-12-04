import { randomInt } from 'node:crypto'
import {
  MINI_JEU_CALENDRIER_DES_PIQURES,
  decrireUnTrou,
  trousDuCalendrier,
  type DonneesCalendrierDesPiqures,
} from '../../shared/miniJeux/calendrierDesPiqures'
import type { LigneDeBilan } from '../../shared/miniJeux/types'
import { ErreurDeVisite } from '../visiteurs'
import { lireListe, melanger, pluriel } from './outils'
import type { ModuleDeMiniJeu, PartieEnCours } from './types'

const NOMBRE_DE_PASSAGES = 5
const SOLUTIONS_MAXIMUM = 2

type Secret = {
  derniere: number
  passages: number[]
}

function protegeToutLAnnee(derniere: number, choix: number[]): boolean {
  return trousDuCalendrier(derniere, choix, MINI_JEU_CALENDRIER_DES_PIQURES.moisDeProtection).length === 0
}

function nombreDeSolutions(derniere: number, passages: number[]): number {
  let solutions = 0
  passages.forEach((premier, rang) => {
    passages.slice(rang + 1).forEach((second) => {
      if (protegeToutLAnnee(derniere, [premier, second])) {
        solutions++
      }
    })
  })
  return solutions
}

// Peu de bonnes réponses parmi les passages du dispensaire, mais au moins une.
function tirerLeCalendrier(): Secret {
  const mois = Array.from({ length: 12 }, (_, rang) => rang)
  while (true) {
    const derniere = -3 - randomInt(4)
    const passages = melanger(mois)
      .slice(0, NOMBRE_DE_PASSAGES)
      .sort((premier, second) => premier - second)
    const solutions = nombreDeSolutions(derniere, passages)
    if (solutions >= 1 && solutions <= SOLUTIONS_MAXIMUM) {
      return { derniere, passages }
    }
  }
}

function lireLesEssais(reponse: unknown, passages: number[]): number[][] {
  const { essais } = MINI_JEU_CALENDRIER_DES_PIQURES
  const liste = lireListe(reponse, 'essais', essais)
  const valides = liste.every(
    (choix) =>
      Array.isArray(choix) &&
      choix.length === 2 &&
      choix[0] !== choix[1] &&
      choix.every((mois) => passages.includes(mois)),
  )
  if (!valides) {
    throw new ErreurDeVisite('Choisissez deux mois où le dispensaire passe.')
  }
  return liste as number[][]
}

function verifier(partie: PartieEnCours<Secret>, reponse: unknown) {
  const { moisDeProtection, nomsDesMois } = MINI_JEU_CALENDRIER_DES_PIQURES
  const { derniere, passages } = partie.secret
  const essais = lireLesEssais(reponse, passages)

  const lignes: LigneDeBilan[] = essais.map((choix, rang) => {
    const [premier, second] = [...choix].sort((un, autre) => un - autre)
    const trous = trousDuCalendrier(derniere, [premier, second], moisDeProtection)
    const dates = `${nomsDesMois[premier]} et ${nomsDesMois[second]}`
    return {
      texte: `Essai ${rang + 1} : ${dates}`,
      juste: trous.length === 0,
      explication: trous.map((trou) => `Sans protection ${decrireUnTrou(trou, nomsDesMois)}.`).join(' '),
    }
  })
  const reussi = lignes.some((ligne) => ligne.juste)

  return {
    reussi,
    score: reussi ? 1 : 0,
    scoreMaximum: 1,
    bilan: reussi
      ? `Protégé toute l'année, en ${pluriel(essais.length, 'essai')}.`
      : `La protection a encore des trous après ${pluriel(essais.length, 'essai')}.`,
    lignes,
  }
}

export const miniJeuCalendrierDesPiqures: ModuleDeMiniJeu<DonneesCalendrierDesPiqures, Secret> = {
  textes: MINI_JEU_CALENDRIER_DES_PIQURES,

  commencer() {
    const { titre, consigne, explication, ...reglesDuJeu } = MINI_JEU_CALENDRIER_DES_PIQURES
    const calendrier = tirerLeCalendrier()
    return { donnees: { ...reglesDuJeu, ...calendrier }, secret: calendrier }
  },

  verifier,
}
