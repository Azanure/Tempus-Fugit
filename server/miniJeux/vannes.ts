import {
  MINI_JEU_VANNES,
  NOMBRE_DE_CANAUX,
  vagueArretee,
  type DonneesVannes,
  type Fermeture,
  type Vague,
} from '../../shared/miniJeux/vannes'
import type { LigneDeBilan } from '../../shared/miniJeux/types'
import { ErreurDeVisite } from '../visiteurs'
import { exigerUneDureeMinimale, lireChamp, lireListe, melanger, nombreAuHasard, pluriel } from './outils'
import type { ModuleDeMiniJeu, PartieEnCours } from './types'

const PREMIERE_ARRIVEE = 2.6
const ECART_AU_DEBUT = 1.25
const ECART_A_LA_FIN = 0.75
const ECART_MINIMAL_SUR_UN_CANAL = 1.4

type Secret = {
  vagues: Vague[]
}

function arrondir(instant: number): number {
  return Math.round(instant * 100) / 100
}

function canalAuHasard(dernieresArrivees: number[], instant: number): number {
  const libres = dernieresArrivees
    .map((arrivee, canal) => ({ arrivee, canal }))
    .filter(({ arrivee }) => instant - arrivee >= ECART_MINIMAL_SUR_UN_CANAL)
  return melanger(libres)[0].canal
}

function tirerLesVagues(): Vague[] {
  const { nombreDeVagues } = MINI_JEU_VANNES
  const dernieresArrivees = Array.from({ length: NOMBRE_DE_CANAUX }, () => -Infinity)
  const vagues: Vague[] = []
  let instant = PREMIERE_ARRIVEE

  for (let rang = 0; rang < nombreDeVagues; rang++) {
    const canal = canalAuHasard(dernieresArrivees, instant)
    vagues.push({ canal, arrivee: arrondir(instant) })
    dernieresArrivees[canal] = instant

    const avancement = rang / (nombreDeVagues - 1)
    const ecart = ECART_AU_DEBUT + (ECART_A_LA_FIN - ECART_AU_DEBUT) * avancement
    instant += ecart + nombreAuHasard(0, 0.15)
  }
  return vagues
}

function lireUneFermeture(valeur: unknown, instantMaximal: number): Fermeture {
  const canal = lireChamp(valeur, 'canal')
  const instant = lireChamp(valeur, 'instant')
  const canalValide = typeof canal === 'number' && Number.isInteger(canal) && canal >= 0 && canal < NOMBRE_DE_CANAUX
  const instantValide = typeof instant === 'number' && instant >= 0 && instant <= instantMaximal
  if (!canalValide || !instantValide) {
    throw new ErreurDeVisite('Cette partie a envoyé une fermeture impossible.')
  }
  return { canal, instant }
}

function exigerLeRechargement(fermetures: Fermeture[]) {
  for (let canal = 0; canal < NOMBRE_DE_CANAUX; canal++) {
    const instants = fermetures
      .filter((fermeture) => fermeture.canal === canal)
      .map((fermeture) => fermeture.instant)
      .sort((a, b) => a - b)
    for (let rang = 1; rang < instants.length; rang++) {
      if (instants[rang] - instants[rang - 1] < MINI_JEU_VANNES.rechargement - 0.02) {
        throw new ErreurDeVisite('Une vanne ne peut pas se refermer aussi vite.')
      }
    }
  }
}

function lireFermetures(reponse: unknown, vagues: Vague[]): Fermeture[] {
  const instantMaximal = vagues[vagues.length - 1].arrivee + 2
  const liste = lireListe(reponse, 'fermetures', vagues.length * 4)
  const fermetures = liste.map((valeur) => lireUneFermeture(valeur, instantMaximal))
  exigerLeRechargement(fermetures)
  return fermetures
}

function raisonDuPassage(vague: Vague, fermetures: Fermeture[]): string {
  const proches = fermetures.filter(
    (fermeture) => fermeture.canal === vague.canal && Math.abs(fermeture.instant - vague.arrivee) <= 1,
  )
  if (proches.length === 0) {
    return 'passée, vanne restée ouverte'
  }
  return proches[0].instant < vague.arrivee ? 'passée, vanne fermée trop tôt' : 'passée, vanne fermée trop tard'
}

function verifier(partie: PartieEnCours<Secret>, reponse: unknown) {
  const { vaguesPermises, dureeFermee, retardPermis } = MINI_JEU_VANNES
  const { vagues } = partie.secret
  const fermetures = lireFermetures(reponse, vagues)

  const lignes: LigneDeBilan[] = []
  let passees = 0
  let instantDeFin = vagues[vagues.length - 1].arrivee

  for (const [rang, vague] of vagues.entries()) {
    const arretee = vagueArretee(vague, fermetures, dureeFermee, retardPermis)
    const verdict = arretee ? 'arrêtée' : raisonDuPassage(vague, fermetures)
    lignes.push({ texte: `Vague ${rang + 1}, chenal ${vague.canal + 1} : ${verdict}`, juste: arretee })
    if (!arretee) {
      passees++
    }
    if (passees > vaguesPermises) {
      instantDeFin = vague.arrivee
      break
    }
  }

  exigerUneDureeMinimale(partie, instantDeFin * 1000)

  const arretees = lignes.length - passees
  const inondee = passees > vaguesPermises
  const bilan = inondee
    ? `La ville est inondée à la vague ${lignes.length} : ${pluriel(passees, 'vague')} passées.`
    : `${pluriel(arretees, 'vague')} arrêtée${arretees > 1 ? 's' : ''} sur ${vagues.length}, ${passees} passée${passees > 1 ? 's' : ''}.`

  return {
    reussi: !inondee,
    score: arretees,
    scoreMaximum: vagues.length,
    bilan,
    lignes,
  }
}

export const miniJeuVannes: ModuleDeMiniJeu<DonneesVannes, Secret> = {
  textes: MINI_JEU_VANNES,

  commencer() {
    const { titre, consigne, explication, ...reglesDuJeu } = MINI_JEU_VANNES
    const vagues = tirerLesVagues()
    return { donnees: { ...reglesDuJeu, vagues }, secret: { vagues } }
  },

  verifier,
}
