import {
  BASES,
  MINI_JEU_LETTRE_FAUTIVE,
  complementaire,
  estUnBrin,
  type Base,
  type DonneesLettreFautive,
  type MancheADN,
  type ReponseAuCoupLettreFautive,
} from '../../shared/miniJeux/lettreFautive'
import { ErreurDeVisite } from '../visiteurs'
import { dureeDeLaPartie, lireChamp, melanger, pluriel } from './outils'
import type { ModuleDeMiniJeu, PartieEnCours } from './types'

type Secret = {
  manches: MancheADN[]
  sains: string[]
  coups: string[]
}

// Un début du gène de l'hémoglobine : CTG ACT CCT GAG GAG AAG. Dans la drépanocytose, le premier GAG devient GTG.
const HEMOGLOBINE_SAINE = 'CTGACTCCTGAGGAGAAG'
const HEMOGLOBINE_MALADE = 'CTGACTCCTGTGGAGAAG'

const SECONDES_MINIMUM_PAR_MANCHE = 2

function baseAuHasard(): Base {
  return melanger(BASES)[0]
}

function brinAuHasard(longueur: number): string {
  return Array.from({ length: longueur }, baseAuHasard).join('')
}

function abimer(sain: string, nombreDeFautes: number): string {
  const lettres = [...sain]
  const positions = melanger(lettres.map((_, rang) => rang)).slice(0, nombreDeFautes)
  for (const position of positions) {
    lettres[position] = melanger(BASES.filter((base) => base !== lettres[position]))[0]
  }
  return lettres.join('')
}

function preparerLesManches(): { manches: MancheADN[]; sains: string[] } {
  const deuxiemeSain = brinAuHasard(18)
  const troisiemeSain = brinAuHasard(15)
  const manches: MancheADN[] = [
    {
      titre: "Le gène de l'hémoglobine",
      reference: HEMOGLOBINE_SAINE,
      patient: HEMOGLOBINE_MALADE,
      complementaire: false,
      nombreDeFautes: 1,
      secondes: 25,
      explication: "Un A devenu T : c'est toute la drépanocytose.",
    },
    {
      titre: 'Deux lettres fautives',
      reference: deuxiemeSain,
      patient: abimer(deuxiemeSain, 2),
      complementaire: false,
      nombreDeFautes: 2,
      secondes: 30,
      explication: 'Les deux lettres différentes de la référence étaient fautives.',
    },
    {
      titre: "L'autre brin",
      reference: complementaire(troisiemeSain),
      patient: abimer(troisiemeSain, 1),
      complementaire: true,
      nombreDeFautes: 1,
      secondes: 30,
      explication: 'La lettre fautive ne faisait pas la paire : A face à T, C face à G.',
    },
  ]
  return { manches, sains: [HEMOGLOBINE_SAINE, deuxiemeSain, troisiemeSain] }
}

function jouerUnCoup(partie: PartieEnCours<Secret>, coup: unknown): ReponseAuCoupLettreFautive {
  const { manches, sains, coups } = partie.secret
  const manche = lireChamp(coup, 'manche')
  if (manche !== coups.length || manche >= manches.length) {
    throw new ErreurDeVisite("Ce patient n'est pas celui qui attend.")
  }
  if (dureeDeLaPartie(partie) < (coups.length + 1) * SECONDES_MINIMUM_PAR_MANCHE * 1000) {
    throw new ErreurDeVisite('Cette correction est arrivée bien trop vite pour avoir été faite.')
  }
  const sain = sains[manche]
  const brin = lireChamp(coup, 'brin')
  if (!estUnBrin(brin, sain.length)) {
    throw new ErreurDeVisite("Ce brin d'ADN est impossible.")
  }
  coups.push(brin)
  return { juste: brin === sain, sain }
}

function verifier(partie: PartieEnCours<Secret>) {
  const { manches, sains, coups } = partie.secret
  if (coups.length < manches.length) {
    throw new ErreurDeVisite("Tous les patients n'ont pas encore été soignés.")
  }
  const lignes = manches.map((manche, rang) => ({
    texte: manche.titre,
    juste: coups[rang] === sains[rang],
    explication: manche.explication,
  }))
  const gueris = lignes.filter((ligne) => ligne.juste).length

  return {
    reussi: gueris >= MINI_JEU_LETTRE_FAUTIVE.manchesNecessaires,
    score: gueris,
    scoreMaximum: manches.length,
    bilan: `${pluriel(gueris, 'patient')} guéri${gueris > 1 ? 's' : ''} sur ${manches.length}.`,
    lignes,
  }
}

export const miniJeuLettreFautive: ModuleDeMiniJeu<DonneesLettreFautive, Secret> = {
  textes: MINI_JEU_LETTRE_FAUTIVE,

  commencer() {
    const { manches, sains } = preparerLesManches()
    const donnees: DonneesLettreFautive = {
      manches,
      manchesNecessaires: MINI_JEU_LETTRE_FAUTIVE.manchesNecessaires,
    }
    return { donnees, secret: { manches, sains, coups: [] } }
  },

  jouerUnCoup,
  verifier,
}
