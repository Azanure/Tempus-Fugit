import {
  BASES_PAR_LETTRE,
  MINI_JEU_ENCODAGE_ADN,
  bitsDeLaLettre,
  encoderLaLettre,
  type DonneesEncodageAdn,
} from '../../shared/miniJeux/encodageAdn'
import type { LigneDeBilan } from '../../shared/miniJeux/types'
import { ErreurDeVisite } from '../visiteurs'
import { lireChamp, melanger, pluriel } from './outils'
import type { ModuleDeMiniJeu, PartieEnCours } from './types'

type Secret = {
  mot: string
}

function lireLesBases(reponse: unknown, mot: string): string {
  const bases = lireChamp(reponse, 'bases')
  const valides = typeof bases === 'string' && bases.length <= mot.length * BASES_PAR_LETTRE && /^[ACGT]*$/.test(bases)
  if (!valides) {
    throw new ErreurDeVisite("Cette partie a envoyé autre chose que des bases d'ADN.")
  }
  return bases
}

function verifier(partie: PartieEnCours<Secret>, reponse: unknown) {
  const { mot } = partie.secret
  const bases = lireLesBases(reponse, mot)

  const lignes: LigneDeBilan[] = [...mot].map((lettre, rang) => {
    const attendu = encoderLaLettre(lettre)
    const ecrit = bases.slice(rang * BASES_PAR_LETTRE, (rang + 1) * BASES_PAR_LETTRE)
    return {
      texte: `${lettre} (${bitsDeLaLettre(lettre)}) : ${ecrit || '…'}`,
      juste: ecrit === attendu,
      explication: `Il fallait ${attendu}.`,
    }
  })

  const justes = lignes.filter((ligne) => ligne.juste).length
  return {
    reussi: justes === mot.length,
    score: justes,
    scoreMaximum: mot.length,
    bilan: `${pluriel(justes, 'lettre')} sur ${mot.length} bien encodée${justes > 1 ? 's' : ''}.`,
    lignes,
  }
}

export const miniJeuEncodageAdn: ModuleDeMiniJeu<DonneesEncodageAdn, Secret> = {
  textes: MINI_JEU_ENCODAGE_ADN,

  commencer() {
    const mot = melanger(MINI_JEU_ENCODAGE_ADN.mots)[0]
    return { donnees: { mot, secondes: MINI_JEU_ENCODAGE_ADN.secondes }, secret: { mot } }
  },

  verifier,
}
