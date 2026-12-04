import { randomInt } from 'node:crypto'
import { CASES_DE_LA_ROUE, GAIN_SUR_UN_NUMERO, GAIN_SUR_UNE_COULEUR } from '../shared/roue'
import { MISE_MAXIMUM, MISE_MINIMUM } from '../shared/regles'
import type { Pari, ResultatTirage, Visiteur } from '../shared/types'
import { ErreurDeVisite } from './visiteurs'

export function lirePari(valeur: unknown): Pari | null {
  const texte = String(valeur ?? '').trim().toLowerCase()

  if (texte === 'rouge' || texte === 'noir') {
    return texte
  }

  if (!/^\d+$/.test(texte)) {
    return null
  }

  const numero = Number(texte)
  return numero < CASES_DE_LA_ROUE.length ? numero : null
}

export function lireMise(valeur: unknown): number | null {
  const texte = String(valeur ?? '').trim()
  if (!/^\d+$/.test(texte)) {
    return null
  }

  const mise = Number(texte)
  if (mise < MISE_MINIMUM || mise > MISE_MAXIMUM) {
    return null
  }
  return mise
}

export function lancerLaRoue(visiteur: Visiteur, pari: Pari, mise: number): ResultatTirage {
  if (mise > visiteur.billets) {
    throw new ErreurDeVisite(
      `Tu n'as que ${visiteur.billets} billet${visiteur.billets > 1 ? 's' : ''}, tu ne peux pas en miser ${mise}.`,
    )
  }

  const caseTiree = randomInt(CASES_DE_LA_ROUE.length)
  const tirage = CASES_DE_LA_ROUE[caseTiree]

  let gain = 0
  if (typeof pari === 'number' && pari === tirage.numero) {
    gain = mise * GAIN_SUR_UN_NUMERO
  }
  if (pari === tirage.couleur) {
    gain = mise * GAIN_SUR_UNE_COULEUR
  }

  visiteur.billets = visiteur.billets - mise + gain

  return {
    caseTiree,
    gagne: gain > 0,
    gain,
    visiteur,
  }
}
