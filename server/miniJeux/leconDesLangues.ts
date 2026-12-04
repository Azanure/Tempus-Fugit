import {
  MINI_JEU_LECON_DES_LANGUES,
  nommerLaCarte,
  type CarteDeLecon,
  type DonneesLeconDesLangues,
  type ReponseAuCoupLeconDesLangues,
} from '../../shared/miniJeux/leconDesLangues'
import type { LigneDeBilan } from '../../shared/miniJeux/types'
import { ErreurDeVisite } from '../visiteurs'
import { lireChamp, melanger, pluriel } from './outils'
import type { ModuleDeMiniJeu, PartieEnCours } from './types'

type CarteSurLaTable = CarteDeLecon & {
  paire: number
}

type Secret = {
  cartes: CarteSurLaTable[]
  trouvees: boolean[]
  ouverte: number | null
  essais: number
}

// Chaque paire : une notion, deux langues différentes tirées au hasard.
function tirerLesCartes(): CarteSurLaTable[] {
  const { notions, paires } = MINI_JEU_LECON_DES_LANGUES
  const cartes = melanger(notions)
    .slice(0, paires)
    .flatMap((notion, paire) =>
      melanger(notion.traductions)
        .slice(0, 2)
        .map((traduction) => ({ ...traduction, pictogramme: notion.pictogramme, paire })),
    )
  return melanger(cartes)
}

function sansLaPaire({ paire, ...carte }: CarteSurLaTable): CarteDeLecon {
  return carte
}

function lirePosition(partie: PartieEnCours<Secret>, coup: unknown): number {
  const { cartes, trouvees, ouverte } = partie.secret
  const position = lireChamp(coup, 'position')
  const valide =
    typeof position === 'number' &&
    Number.isInteger(position) &&
    position >= 0 &&
    position < cartes.length &&
    !trouvees[position] &&
    position !== ouverte
  if (!valide) {
    throw new ErreurDeVisite('Cette carte ne peut pas être retournée.')
  }
  return position
}

function jouerUnCoup(partie: PartieEnCours<Secret>, coup: unknown): ReponseAuCoupLeconDesLangues {
  const secret = partie.secret
  if (secret.essais >= MINI_JEU_LECON_DES_LANGUES.essais) {
    throw new ErreurDeVisite('Tous les essais ont été joués.')
  }
  const position = lirePosition(partie, coup)
  const carte = sansLaPaire(secret.cartes[position])

  if (secret.ouverte === null) {
    secret.ouverte = position
    return { position, carte, etat: 'premiere' }
  }

  const premiere = secret.ouverte
  secret.ouverte = null
  secret.essais++
  if (secret.cartes[premiere].paire !== secret.cartes[position].paire) {
    return { position, carte, etat: 'ratee' }
  }
  secret.trouvees[premiere] = true
  secret.trouvees[position] = true
  return { position, carte, etat: 'trouvee' }
}

function lignesDuBilan(secret: Secret): LigneDeBilan[] {
  const { cartes, trouvees } = secret
  const lignes: LigneDeBilan[] = []
  cartes.forEach((carte, position) => {
    const jumelle = cartes.findIndex((autre, rang) => rang > position && autre.paire === carte.paire)
    if (jumelle !== -1) {
      lignes.push({
        texte: `${carte.pictogramme} ${nommerLaCarte(carte)} = ${nommerLaCarte(cartes[jumelle])}`,
        juste: trouvees[position],
      })
    }
  })
  return lignes
}

function verifier(partie: PartieEnCours<Secret>) {
  const { paires } = MINI_JEU_LECON_DES_LANGUES
  const { trouvees, essais } = partie.secret
  const pairesTrouvees = trouvees.filter(Boolean).length / 2

  return {
    reussi: pairesTrouvees === paires,
    score: pairesTrouvees,
    scoreMaximum: paires,
    bilan: `${pluriel(pairesTrouvees, 'paire')} sur ${paires}, en ${pluriel(essais, 'essai')}.`,
    lignes: lignesDuBilan(partie.secret),
  }
}

export const miniJeuLeconDesLangues: ModuleDeMiniJeu<DonneesLeconDesLangues, Secret> = {
  textes: MINI_JEU_LECON_DES_LANGUES,

  commencer() {
    const { colonnes, essais } = MINI_JEU_LECON_DES_LANGUES
    const cartes = tirerLesCartes()
    return {
      donnees: { cartes: cartes.length, colonnes, essais },
      secret: { cartes, trouvees: cartes.map(() => false), ouverte: null, essais: 0 },
    }
  },

  jouerUnCoup,
  verifier,
}
