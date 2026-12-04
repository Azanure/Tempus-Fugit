import {
  MINI_JEU_CODA,
  dureeDeLaPhrase,
  type DonneesCoda,
  type IdDeCoda,
  type ReponseAEcouter,
  type ReponseAuCoupCoda,
} from '../../shared/miniJeux/coda'
import type { LigneDeBilan } from '../../shared/miniJeux/types'
import { ErreurDeVisite } from '../visiteurs'
import { lireChamp, lireListe, melanger, pluriel } from './outils'
import type { ModuleDeMiniJeu, PartieEnCours } from './types'

type Secret = {
  phrase: IdDeCoda[]
  manche: number
  erreurs: number
  ecouteeA: number | null
  lignes: LigneDeBilan[]
}

const { titre, consigne, explication, ...REGLAGES } = MINI_JEU_CODA
const IDS = REGLAGES.codas.map((coda) => coda.id)

// Jamais trois fois la même coda de suite.
function tirerLaPhrase(): IdDeCoda[] {
  const longueur = REGLAGES.longueurs[REGLAGES.longueurs.length - 1]
  const phrase: IdDeCoda[] = []
  while (phrase.length < longueur) {
    const id = melanger(IDS)[0]
    const triple = phrase.length >= 2 && phrase[phrase.length - 1] === id && phrase[phrase.length - 2] === id
    if (!triple) {
      phrase.push(id)
    }
  }
  return phrase
}

function partieFinie(secret: Secret): boolean {
  return secret.manche >= REGLAGES.longueurs.length || secret.erreurs > REGLAGES.erreursPermises
}

function phraseDeLaManche(secret: Secret): IdDeCoda[] {
  return secret.phrase.slice(0, REGLAGES.longueurs[secret.manche])
}

function ecouter(secret: Secret): ReponseAEcouter {
  secret.ecouteeA = Date.now()
  return { manche: secret.manche, phrase: phraseDeLaManche(secret) }
}

function lireLesCodas(coup: unknown): IdDeCoda[] {
  const codas = lireListe(coup, 'codas', REGLAGES.longueurs[REGLAGES.longueurs.length - 1])
  if (!codas.every((id) => IDS.includes(id as IdDeCoda))) {
    throw new ErreurDeVisite("Cette coda n'existe pas.")
  }
  return codas as IdDeCoda[]
}

function repondre(secret: Secret, coup: unknown): ReponseAuCoupCoda {
  if (secret.ecouteeA === null) {
    throw new ErreurDeVisite("Écoutez d'abord le cachalot.")
  }
  const attendu = phraseDeLaManche(secret)
  if (Date.now() - secret.ecouteeA < dureeDeLaPhrase(attendu, REGLAGES) * 1000) {
    throw new ErreurDeVisite("Le cachalot n'avait pas fini sa phrase.")
  }

  const codas = lireLesCodas(coup)
  const juste = codas.length === attendu.length && codas.every((id, rang) => id === attendu[rang])
  secret.lignes.push({
    texte: `Phrase de ${attendu.length} codas`,
    juste,
    explication: `Il fallait : ${attendu.map((id) => REGLAGES.codas.find((coda) => coda.id === id)?.nom).join(', ')}.`,
  })
  if (juste) {
    secret.manche++
  } else {
    secret.erreurs++
  }
  secret.ecouteeA = null

  return { juste, attendu, manche: secret.manche, erreurs: secret.erreurs, fini: partieFinie(secret) }
}

function jouerUnCoup(partie: PartieEnCours<Secret>, coup: unknown) {
  if (partieFinie(partie.secret)) {
    throw new ErreurDeVisite('La partie est déjà finie.')
  }
  const action = lireChamp(coup, 'action')
  if (action === 'ecouter') {
    return ecouter(partie.secret)
  }
  if (action === 'repondre') {
    return repondre(partie.secret, coup)
  }
  throw new ErreurDeVisite('Ce coup est inconnu.')
}

function verifier(partie: PartieEnCours<Secret>) {
  const { manche, lignes } = partie.secret
  if (!partieFinie(partie.secret)) {
    throw new ErreurDeVisite("La partie n'est pas finie.")
  }
  const total = REGLAGES.longueurs.length
  return {
    reussi: manche >= total,
    score: manche,
    scoreMaximum: total,
    bilan: `${pluriel(manche, 'phrase')} répétée${manche > 1 ? 's' : ''} sur ${total}.`,
    lignes,
  }
}

export const miniJeuCoda: ModuleDeMiniJeu<DonneesCoda, Secret> = {
  textes: MINI_JEU_CODA,

  commencer() {
    return {
      donnees: REGLAGES,
      secret: { phrase: tirerLaPhrase(), manche: 0, erreurs: 0, ecouteeA: null, lignes: [] },
    }
  },

  jouerUnCoup,
  verifier,
}
