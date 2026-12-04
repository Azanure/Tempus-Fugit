import {
  GAZ_RECHERCHES,
  LONGUEUR_D_ONDE_MAXIMUM,
  LONGUEUR_D_ONDE_MINIMUM,
  MINI_JEU_RAIES,
  REFERENCES,
  type DonneesRaies,
  type Gaz,
  type Planete,
  type Raie,
  type ReponseAuCoupRaies,
} from '../../shared/miniJeux/raies'
import type { LigneDeBilan } from '../../shared/miniJeux/types'
import { ErreurDeVisite } from '../visiteurs'
import { lireChamp, melanger, nombreAuHasard, pluriel } from './outils'
import type { ModuleDeMiniJeu, PartieEnCours } from './types'

// Une raie parasite (bruit de mesure) reste loin de toutes les raies de référence.
const ECART_MINIMUM_DU_BRUIT = 0.06
const DECALAGE_MAXIMUM = 0.005

type Manche = {
  gaz: Gaz[][]
  bonne: number
}

type Secret = {
  manches: Manche[]
  choix: number[]
}

function arrondir(valeur: number): number {
  return Math.round(valeur * 1000) / 1000
}

function raieDeBruit(): Raie {
  const references = REFERENCES.flatMap((reference) => reference.raies)
  let position = nombreAuHasard(LONGUEUR_D_ONDE_MINIMUM + 0.05, LONGUEUR_D_ONDE_MAXIMUM - 0.05)
  while (references.some((raie) => Math.abs(raie - position) < ECART_MINIMUM_DU_BRUIT)) {
    position = nombreAuHasard(LONGUEUR_D_ONDE_MINIMUM + 0.05, LONGUEUR_D_ONDE_MAXIMUM - 0.05)
  }
  return { position: arrondir(position), profondeur: arrondir(nombreAuHasard(0.3, 0.6)) }
}

function spectre(gaz: Gaz[]): Raie[] {
  const raies = REFERENCES.filter((reference) => gaz.includes(reference.gaz)).flatMap((reference) =>
    reference.raies.map((position) => ({
      position: arrondir(position + nombreAuHasard(-DECALAGE_MAXIMUM, DECALAGE_MAXIMUM)),
      profondeur: arrondir(nombreAuHasard(0.5, 1)),
    })),
  )
  const bruit = Array.from({ length: Math.round(nombreAuHasard(1, 2)) }, raieDeBruit)
  return [...raies, ...bruit].sort((a, b) => a.position - b.position)
}

function tirerUneManche(): Manche {
  const habitable: Gaz[] = nombreAuHasard(0, 1) < 0.5 ? [...GAZ_RECHERCHES] : [...GAZ_RECHERCHES, 'dioxyde']
  const leurres = melanger(MINI_JEU_RAIES.leurres).slice(0, MINI_JEU_RAIES.planetesParManche - 1)
  const gaz = melanger([habitable, ...leurres])
  return { gaz, bonne: gaz.indexOf(habitable) }
}

function planetesDeLaManche(manche: Manche): Planete[] {
  return manche.gaz.map((gaz, rang) => ({ nom: `Monde ${rang + 1}`, raies: spectre(gaz) }))
}

function jouerUnCoup(partie: PartieEnCours<Secret>, coup: unknown): ReponseAuCoupRaies {
  const { manches, choix } = partie.secret
  const rang = lireChamp(coup, 'manche')
  if (rang !== choix.length || rang >= manches.length) {
    throw new ErreurDeVisite("Cette manche n'est pas celle qui attend une réponse.")
  }
  const manche = manches[rang]
  const choisie = lireChamp(coup, 'choix')
  if (typeof choisie !== 'number' || !Number.isInteger(choisie) || choisie < 0 || choisie >= manche.gaz.length) {
    throw new ErreurDeVisite('Choisissez un des mondes proposés.')
  }
  choix.push(choisie)
  return { juste: choisie === manche.bonne, bonne: manche.bonne, gazDesPlanetes: manche.gaz }
}

function nomsDesGaz(gaz: Gaz[]): string {
  return REFERENCES.filter((reference) => gaz.includes(reference.gaz))
    .map((reference) => reference.nom)
    .join(', ')
}

function verifier(partie: PartieEnCours<Secret>) {
  const { manches, choix } = partie.secret
  if (choix.length < manches.length) {
    throw new ErreurDeVisite("Toutes les manches n'ont pas encore été jouées.")
  }

  const lignes: LigneDeBilan[] = manches.map((manche, rang) => {
    const juste = choix[rang] === manche.bonne
    const choisi = manche.gaz[choix[rang]]
    return {
      texte: `Manche ${rang + 1} : Monde ${choix[rang] + 1}`,
      juste,
      explication: juste ? undefined : `Son air contient : ${nomsDesGaz(choisi)}. C'était le Monde ${manche.bonne + 1}.`,
    }
  })
  const justes = lignes.filter((ligne) => ligne.juste).length

  return {
    reussi: manches.length - justes <= MINI_JEU_RAIES.erreursPermises,
    score: justes,
    scoreMaximum: manches.length,
    bilan: `${pluriel(justes, 'monde')} bien identifié${justes > 1 ? 's' : ''} sur ${manches.length}.`,
    lignes,
  }
}

export const miniJeuRaies: ModuleDeMiniJeu<DonneesRaies, Secret> = {
  textes: MINI_JEU_RAIES,

  commencer() {
    const manches = Array.from({ length: MINI_JEU_RAIES.manches }, tirerUneManche)
    const donnees: DonneesRaies = {
      manches: manches.map(planetesDeLaManche),
      erreursPermises: MINI_JEU_RAIES.erreursPermises,
    }
    return { donnees, secret: { manches, choix: [] } }
  },

  jouerUnCoup,
  verifier,
}
