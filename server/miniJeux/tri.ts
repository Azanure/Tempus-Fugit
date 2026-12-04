import {
  MINI_JEU_TRI,
  type CarteATrier,
  type CoteDeTri,
  type DonneesTri,
  type ReponseAuCoupTri,
} from '../../shared/miniJeux/tri'
import { ErreurDeVisite } from '../visiteurs'
import { lireChamp, melanger, pluriel } from './outils'
import type { ModuleDeMiniJeu, PartieEnCours } from './types'

type Secret = {
  cartes: CarteATrier[]
  coups: (CoteDeTri | null)[]
}

function tirerLesCartes(): CarteATrier[] {
  const { cartes, cartesParCote } = MINI_JEU_TRI
  const aGauche = melanger(cartes.filter((carte) => carte.cote === 'gauche')).slice(0, cartesParCote)
  const aDroite = melanger(cartes.filter((carte) => carte.cote === 'droite')).slice(0, cartesParCote)
  return melanger([...aGauche, ...aDroite])
}

function lireCote(coup: unknown): CoteDeTri | null {
  const cote = lireChamp(coup, 'cote')
  if (cote !== 'gauche' && cote !== 'droite' && cote !== null) {
    throw new ErreurDeVisite('Rangez la carte à gauche ou à droite.')
  }
  return cote
}

function jouerUnCoup(partie: PartieEnCours<Secret>, coup: unknown): ReponseAuCoupTri {
  const { cartes, coups } = partie.secret
  const position = lireChamp(coup, 'position')
  if (position !== coups.length || position >= cartes.length) {
    throw new ErreurDeVisite("Cette carte n'est pas celle qui attend d'être rangée.")
  }

  const cote = lireCote(coup)
  coups.push(cote)

  const carte = cartes[position]
  return { juste: cote === carte.cote, bonCote: carte.cote, explication: carte.explication }
}

function verifier(partie: PartieEnCours<Secret>) {
  const { cartes, coups } = partie.secret
  if (coups.length < cartes.length) {
    throw new ErreurDeVisite("Toutes les cartes n'ont pas encore été rangées.")
  }

  const lignes = cartes.map((carte, position) => ({
    texte: carte.texte,
    juste: coups[position] === carte.cote,
    explication: carte.explication,
  }))
  const justes = lignes.filter((ligne) => ligne.juste).length

  return {
    reussi: cartes.length - justes <= MINI_JEU_TRI.erreursPermises,
    score: justes,
    scoreMaximum: cartes.length,
    bilan: `${pluriel(justes, 'carte')} sur ${cartes.length} bien rangée${justes > 1 ? 's' : ''}.`,
    lignes,
  }
}

export const miniJeuTri: ModuleDeMiniJeu<DonneesTri, Secret> = {
  textes: MINI_JEU_TRI,

  commencer() {
    const cartes = tirerLesCartes()
    const donnees: DonneesTri = {
      gauche: MINI_JEU_TRI.gauche,
      droite: MINI_JEU_TRI.droite,
      cartes: cartes.map((carte) => carte.texte),
      secondesParCarte: MINI_JEU_TRI.secondesParCarte,
      erreursPermises: MINI_JEU_TRI.erreursPermises,
    }
    return { donnees, secret: { cartes, coups: [] } }
  },

  jouerUnCoup,
  verifier,
}
