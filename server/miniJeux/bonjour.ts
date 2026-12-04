import {
  MINI_JEU_BONJOUR,
  type DonneesBonjour,
  type Famille,
  type ReponseAuCoupBonjour,
  type Salutation,
} from '../../shared/miniJeux/bonjour'
import { ErreurDeVisite } from '../visiteurs'
import { lireNombre, melanger, pluriel } from './outils'
import type { ModuleDeMiniJeu, PartieEnCours } from './types'

const FAMILLES: Famille[] = ['proche', 'ecriture', 'lointaine']

type Secret = {
  salutations: Salutation[]
  // Pour chaque langue affichée, le rang de sa salutation.
  langues: number[]
  trouvees: boolean[]
  erreurs: number
}

function tirerLesSalutations(): Salutation[] {
  const { salutations, parFamille } = MINI_JEU_BONJOUR
  const tirees = FAMILLES.flatMap((famille) =>
    melanger(salutations.filter((salutation) => salutation.famille === famille)).slice(0, parFamille),
  )
  return melanger(tirees)
}

function partieFinie(secret: Secret): boolean {
  return secret.erreurs > MINI_JEU_BONJOUR.erreursPermises || secret.trouvees.every(Boolean)
}

function lireUnRang(coup: unknown, nom: string, nombre: number): number {
  const rang = lireNombre(coup, nom, 0, nombre - 1)
  if (!Number.isInteger(rang)) {
    throw new ErreurDeVisite('Cette partie a envoyé une valeur impossible.')
  }
  return rang
}

function jouerUnCoup(partie: PartieEnCours<Secret>, coup: unknown): ReponseAuCoupBonjour {
  const secret = partie.secret
  if (partieFinie(secret)) {
    throw new ErreurDeVisite('Cette partie est déjà finie.')
  }

  const phrase = lireUnRang(coup, 'phrase', secret.salutations.length)
  const langue = lireUnRang(coup, 'langue', secret.langues.length)
  const salutationDeLaLangue = secret.langues[langue]
  if (secret.trouvees[phrase] || secret.trouvees[salutationDeLaLangue]) {
    throw new ErreurDeVisite('Cette paire est déjà trouvée.')
  }

  if (salutationDeLaLangue !== phrase) {
    secret.erreurs++
    return { juste: false }
  }
  secret.trouvees[phrase] = true
  return { juste: true, note: secret.salutations[phrase].note }
}

function verifier(partie: PartieEnCours<Secret>) {
  const { salutations, trouvees, erreurs } = partie.secret
  const justes = trouvees.filter(Boolean).length
  const toutes = justes === salutations.length

  const lignes = salutations.map((salutation, rang) => ({
    texte: `${salutation.texte} : ${salutation.langue.toLowerCase()}`,
    juste: trouvees[rang],
    explication: salutation.note,
  }))

  return {
    reussi: toutes && erreurs <= MINI_JEU_BONJOUR.erreursPermises,
    score: justes,
    scoreMaximum: salutations.length,
    bilan: `${pluriel(justes, 'paire')} trouvée${justes > 1 ? 's' : ''} sur ${salutations.length}, ${pluriel(erreurs, 'erreur')}.`,
    lignes,
  }
}

export const miniJeuBonjour: ModuleDeMiniJeu<DonneesBonjour, Secret> = {
  textes: MINI_JEU_BONJOUR,

  commencer() {
    const salutations = tirerLesSalutations()
    const langues = melanger(salutations.map((_, rang) => rang))
    const donnees: DonneesBonjour = {
      phrases: salutations.map(({ texte, transcription }) => ({ texte, transcription })),
      langues: langues.map((rang) => salutations[rang].langue),
      secondes: MINI_JEU_BONJOUR.secondes,
      erreursPermises: MINI_JEU_BONJOUR.erreursPermises,
    }
    return {
      donnees,
      secret: { salutations, langues, trouvees: salutations.map(() => false), erreurs: 0 },
    }
  },

  jouerUnCoup,
  verifier,
}
