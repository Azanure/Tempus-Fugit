import { randomInt } from 'node:crypto'
import {
  MINI_JEU_PAILLASSE,
  couleurDuMelange,
  decrireLesGouttes,
  ecartEntre,
  type DonneesPaillasse,
  type Gouttes,
  type MesurePaillasse,
} from '../../shared/miniJeux/paillasse'
import type { LigneDeBilan } from '../../shared/miniJeux/types'
import { ErreurDeVisite } from '../visiteurs'
import { lireListe, pluriel } from './outils'
import type { ModuleDeMiniJeu, PartieEnCours } from './types'

type Secret = {
  recette: Gouttes
  mesures: Gouttes[]
}

// Au moins une goutte de chaque réactif, le reste au hasard.
function tirerUneRecette(): Gouttes {
  const { reactifs, capacite } = MINI_JEU_PAILLASSE
  const recette = reactifs.map(() => 1)
  for (let goutte = reactifs.length; goutte < capacite; goutte++) {
    recette[randomInt(reactifs.length)]++
  }
  return recette
}

function lireLesGouttes(coup: unknown): Gouttes {
  const { reactifs, capacite } = MINI_JEU_PAILLASSE
  const gouttes = lireListe(coup, 'gouttes', reactifs.length)
  const valides =
    gouttes.length === reactifs.length &&
    gouttes.every((nombre) => Number.isInteger(nombre) && (nombre as number) >= 0) &&
    gouttes.reduce((somme: number, nombre) => somme + (nombre as number), 0) === capacite
  if (!valides) {
    throw new ErreurDeVisite(`Le bécher doit contenir exactement ${capacite} gouttes.`)
  }
  return gouttes as Gouttes
}

function memesGouttes(premieres: Gouttes, secondes: Gouttes): boolean {
  return premieres.every((nombre, position) => nombre === secondes[position])
}

function conseil(gouttes: Gouttes, recette: Gouttes): string {
  const { reactifs } = MINI_JEU_PAILLASSE
  let plusGrandEcart = 0
  let rangDuConseil = 0
  gouttes.forEach((nombre, position) => {
    const ecart = Math.abs(nombre - recette[position])
    if (ecart > plusGrandEcart) {
      plusGrandEcart = ecart
      rangDuConseil = position
    }
  })
  if (plusGrandEcart === 0) {
    return 'Exactement la bonne couleur.'
  }
  const nom = reactifs[rangDuConseil].nom
  return gouttes[rangDuConseil] > recette[rangDuConseil] ? `Trop de ${nom}.` : `Pas assez de ${nom}.`
}

function mesurer(gouttes: Gouttes, recette: Gouttes): MesurePaillasse {
  const { reactifs } = MINI_JEU_PAILLASSE
  return {
    ecart: ecartEntre(couleurDuMelange(reactifs, gouttes), couleurDuMelange(reactifs, recette)),
    conseil: conseil(gouttes, recette),
    juste: memesGouttes(gouttes, recette),
  }
}

function jouerUnCoup(partie: PartieEnCours<Secret>, coup: unknown): MesurePaillasse {
  const { recette, mesures } = partie.secret
  if (mesures.length >= MINI_JEU_PAILLASSE.essais) {
    throw new ErreurDeVisite('Toutes les mesures ont été faites.')
  }
  if (mesures.some((mesure) => memesGouttes(mesure, recette))) {
    throw new ErreurDeVisite('La couleur est déjà trouvée.')
  }
  const gouttes = lireLesGouttes(coup)
  mesures.push(gouttes)
  return mesurer(gouttes, recette)
}

function verifier(partie: PartieEnCours<Secret>) {
  const { reactifs } = MINI_JEU_PAILLASSE
  const { recette, mesures } = partie.secret

  const lignes: LigneDeBilan[] = mesures.map((gouttes, rang) => {
    const mesure = mesurer(gouttes, recette)
    return {
      texte: `Mesure ${rang + 1} : ${decrireLesGouttes(reactifs, gouttes)}, écart ${mesure.ecart} %`,
      juste: mesure.juste,
    }
  })
  const trouvee = lignes.some((ligne) => ligne.juste)

  return {
    reussi: trouvee,
    score: trouvee ? 1 : 0,
    scoreMaximum: 1,
    bilan: trouvee
      ? `Couleur retrouvée en ${pluriel(mesures.length, 'mesure')}.`
      : `Couleur manquée. La recette était : ${decrireLesGouttes(reactifs, recette)}.`,
    lignes,
  }
}

export const miniJeuPaillasse: ModuleDeMiniJeu<DonneesPaillasse, Secret> = {
  textes: MINI_JEU_PAILLASSE,

  commencer() {
    const { titre, consigne, explication, ...reglesDuJeu } = MINI_JEU_PAILLASSE
    const recette = tirerUneRecette()
    const cible = couleurDuMelange(reglesDuJeu.reactifs, recette)
    return { donnees: { ...reglesDuJeu, cible }, secret: { recette, mesures: [] } }
  },

  jouerUnCoup,
  verifier,
}
