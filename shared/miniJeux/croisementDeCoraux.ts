import type { TextesDuMiniJeu } from './types'

// La sélection (coraux résistants) : on croise deux colonies, leurs petits héritent de la moyenne
// des parents, avec un peu de hasard tiré par le serveur.

export type Colonie = {
  // Ce que la colonie supporte au-dessus des maximales d'été, en °C.
  chaleur: number
  // En centimètres par an.
  croissance: number
}

export type ParametresCroisementDeCoraux = TextesDuMiniJeu & {
  coloniesParGeneration: number
  croisements: number
  chaleurVisee: number
  croissanceMinimale: number
  chaleurMaximale: number
  croissanceMaximale: number
}

export type DonneesCroisementDeCoraux = Omit<ParametresCroisementDeCoraux, keyof TextesDuMiniJeu> & {
  premiereGeneration: Colonie[]
}

export type CoupCroisementDeCoraux = {
  parents: number[]
}

export type ReponseAuCoupCroisementDeCoraux = {
  generation: Colonie[]
  reussie: boolean
}

export const MINI_JEU_CROISEMENT_DE_CORAUX: ParametresCroisementDeCoraux = {
  titre: 'La sélection',
  consigne:
    'Choisissez deux colonies à croiser : leurs petits héritent de la moyenne de leurs parents, avec un peu ' +
    "de hasard. En quatre croisements au plus, obtenez un corail qui supporte +3 °C et pousse d'au moins 3 cm par an.",
  explication:
    "Un corail résistant ne se fabrique pas : il se sélectionne. Dès les années 2020, des biologistes australiens " +
    'croisaient les coraux qui avaient survécu aux vagues de chaleur et gardaient les meilleurs petits, génération ' +
    "après génération : une évolution accélérée à la main. Il fallait aussi qu'ils poussent assez vite pour " +
    'reconstruire le récif. En 2036, ces coraux élevés en nurserie sont replantés par millions, et une partie de ' +
    'la Grande Barrière reprend ses couleurs.',
  coloniesParGeneration: 6,
  croisements: 4,
  chaleurVisee: 3,
  croissanceMinimale: 3,
  chaleurMaximale: 4,
  croissanceMaximale: 6,
}

export function chaleurSuffisante(colonie: Colonie, chaleurVisee: number): boolean {
  return colonie.chaleur >= chaleurVisee
}

export function croissanceSuffisante(colonie: Colonie, croissanceMinimale: number): boolean {
  return colonie.croissance >= croissanceMinimale
}

export function colonieReussie(colonie: Colonie, chaleurVisee: number, croissanceMinimale: number): boolean {
  return chaleurSuffisante(colonie, chaleurVisee) && croissanceSuffisante(colonie, croissanceMinimale)
}

export function enDegres(chaleur: number): string {
  return `+${chaleur.toFixed(1).replace('.', ',')} °C`
}

export function enCentimetres(croissance: number): string {
  return `${croissance.toFixed(1).replace('.', ',')} cm/an`
}
