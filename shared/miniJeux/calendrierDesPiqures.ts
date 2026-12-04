import type { TextesDuMiniJeu } from './types'

// Le calendrier (deux piqûres par an contre le VIH) : placer les deux injections de l'année
// sur les mois où le dispensaire passe, pour que la protection ne tombe jamais sous le seuil.
// Les dates se comptent en mois depuis le 1er janvier (0) jusqu'au 31 décembre (12).

export type ParametresCalendrierDesPiqures = TextesDuMiniJeu & {
  // La protection tombe au seuil autant de mois après une piqûre.
  moisDeProtection: number
  // Le seuil, en part de la protection d'une piqûre toute fraîche.
  seuil: number
  essais: number
  nomsDesMois: string[]
}

export type DonneesCalendrierDesPiqures = Omit<ParametresCalendrierDesPiqures, keyof TextesDuMiniJeu> & {
  // Le mois de la dernière piqûre de l'an passé, en négatif (-4 : septembre).
  derniere: number
  // Les mois où le dispensaire passe au village.
  passages: number[]
}

// Les deux mois choisis à chaque essai.
export type ReponseCalendrierDesPiqures = {
  essais: number[][]
}

export type Periode = [debut: number, fin: number]

export const MINI_JEU_CALENDRIER_DES_PIQURES: ParametresCalendrierDesPiqures = {
  titre: 'Le calendrier',
  consigne:
    "Le dispensaire ne passe au village que certains mois. Choisissez les deux mois des piqûres : de janvier " +
    'à décembre, la protection ne doit jamais passer sous le seuil. Trois essais.',
  explication:
    'Le lénacapavir se donne en une injection tous les six mois et protège presque totalement contre le VIH. ' +
    "Deux rendez-vous par an suffisent, là où la prévention demandait jusque-là un comprimé chaque jour. " +
    "Autorisé aux États-Unis en 2025, il restait trop cher pour les pays qui en avaient le plus besoin : il a " +
    "fallu des accords de fabrication à bas prix pour qu'il arrive partout. À partir de 2028, la courbe des " +
    'nouvelles infections plonge.',
  moisDeProtection: 6.5,
  seuil: 0.4,
  essais: 3,
  nomsDesMois: [
    'janvier',
    'février',
    'mars',
    'avril',
    'mai',
    'juin',
    'juillet',
    'août',
    'septembre',
    'octobre',
    'novembre',
    'décembre',
  ],
}

// Le dispensaire passe au milieu du mois. « derniere » est le mois de la piqûre de l'an passé.
export function instantsDesPiqures(derniere: number, choix: number[]): number[] {
  return [derniere, ...choix].map((mois) => mois + 0.5)
}

// La protection décroît après chaque piqûre ; la plus récente compte.
export function protection(instant: number, piqures: number[], moisDeProtection: number, seuil: number): number {
  const passees = piqures.filter((piqure) => piqure <= instant)
  if (passees.length === 0) {
    return 0
  }
  const plusRecente = Math.max(...passees)
  const constanteDeTemps = moisDeProtection / Math.log(1 / seuil)
  return Math.exp(-(instant - plusRecente) / constanteDeTemps)
}

export function periodesSansProtection(piqures: number[], moisDeProtection: number): Periode[] {
  const dates = [...piqures].sort((premiere, seconde) => premiere - seconde)
  const periodes: Periode[] = []
  dates.forEach((date, rang) => {
    const finDeLaProtection = Math.max(date + moisDeProtection, 0)
    const suivante = rang + 1 < dates.length ? dates[rang + 1] : 12
    if (suivante > finDeLaProtection && finDeLaProtection < 12) {
      periodes.push([finDeLaProtection, Math.min(suivante, 12)])
    }
  })
  return periodes
}

export function trousDuCalendrier(derniere: number, choix: number[], moisDeProtection: number): Periode[] {
  return periodesSansProtection(instantsDesPiqures(derniere, choix), moisDeProtection)
}

// « mi-juillet », « début août »…
export function nommerUnInstant(instant: number, nomsDesMois: string[]): string {
  if (instant >= 12) {
    return "la fin de l'année"
  }
  const mois = nomsDesMois[Math.floor(instant)]
  return instant % 1 >= 0.5 ? `mi-${mois}` : `début ${mois}`
}

export function decrireUnTrou([debut, fin]: Periode, nomsDesMois: string[]): string {
  return `de ${nommerUnInstant(debut, nomsDesMois)} à ${nommerUnInstant(fin, nomsDesMois)}`
}
