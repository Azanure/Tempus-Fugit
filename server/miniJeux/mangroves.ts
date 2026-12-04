import {
  MINI_JEU_MANGROVES,
  enForce,
  forceApresLaForet,
  maisonALAbri,
  mangrovesDeLaColonne,
  type DonneesMangroves,
  type Plantation,
} from '../../shared/miniJeux/mangroves'
import type { LigneDeBilan } from '../../shared/miniJeux/types'
import { ErreurDeVisite } from '../visiteurs'
import { lireChamp, lireListe, melanger, pluriel } from './outils'
import type { ModuleDeMiniJeu, PartieEnCours } from './types'

const MAISONS = 5

// Les vagues qui frappent les maisons. Il faut une mangrove pour une vague de force 2,
// deux pour une vague de force 3 ou 4 : la vague de force 3 est le piège.
const VAGUES_DEVANT_LES_MAISONS = [
  [4, 3, 3, 2, 1],
  [4, 3, 2, 2, 1],
  [4, 4, 3, 2, 1],
  [3, 3, 2, 2, 1],
]

const VAGUES_SANS_MAISON = [2, 3, 4]

type Secret = Pick<DonneesMangroves, 'vagues' | 'maisons' | 'mangroves'>

function mangrovesNecessaires(force: number): number {
  let mangroves = 0
  while (!maisonALAbri(forceApresLaForet(force, mangroves), MINI_JEU_MANGROVES.forceSupportee)) {
    mangroves++
  }
  return mangroves
}

function tirerLaCote(): Secret {
  const { colonnes } = MINI_JEU_MANGROVES
  const colonnesDesMaisons = melanger([...Array(colonnes).keys()]).slice(0, MAISONS)
  const vaguesDesMaisons = melanger(melanger(VAGUES_DEVANT_LES_MAISONS)[0])

  const maisons: boolean[] = []
  const vagues: number[] = []
  for (let colonne = 0; colonne < colonnes; colonne++) {
    const maison = colonnesDesMaisons.includes(colonne)
    maisons.push(maison)
    vagues.push(maison ? vaguesDesMaisons.pop() ?? 1 : melanger(VAGUES_SANS_MAISON)[0])
  }

  const mangroves = vagues
    .filter((_, colonne) => maisons[colonne])
    .reduce((total, force) => total + mangrovesNecessaires(force), 0)
  return { vagues, maisons, mangroves }
}

function estUnRang(valeur: unknown, nombre: number): valeur is number {
  return typeof valeur === 'number' && Number.isInteger(valeur) && valeur >= 0 && valeur < nombre
}

function lirePlantation(valeur: unknown): Plantation {
  const colonne = lireChamp(valeur, 'colonne')
  const rangee = lireChamp(valeur, 'rangee')
  if (!estUnRang(colonne, MINI_JEU_MANGROVES.colonnes) || !estUnRang(rangee, MINI_JEU_MANGROVES.rangees)) {
    throw new ErreurDeVisite('Une mangrove a été plantée hors de la vasière.')
  }
  return { colonne, rangee }
}

function lirePlantations(reponse: unknown, mangroves: number): Plantation[] {
  const plantations = lireListe(reponse, 'plantations', mangroves).map(lirePlantation)
  const cases = new Set(plantations.map((plantation) => `${plantation.colonne}:${plantation.rangee}`))
  if (cases.size !== plantations.length) {
    throw new ErreurDeVisite('Deux mangroves ont été plantées au même endroit.')
  }
  return plantations
}

function verifier(partie: PartieEnCours<Secret>, reponse: unknown) {
  const { vagues, maisons, mangroves } = partie.secret
  const plantations = lirePlantations(reponse, mangroves)
  const lignes: LigneDeBilan[] = []

  vagues.forEach((force, colonne) => {
    if (!maisons[colonne]) {
      return
    }
    const arbres = mangrovesDeLaColonne(plantations, colonne)
    const forceFinale = forceApresLaForet(force, arbres)
    const aLAbri = maisonALAbri(forceFinale, MINI_JEU_MANGROVES.forceSupportee)
    lignes.push({
      texte:
        `Maison ${lignes.length + 1} : vague de force ${force}, ${pluriel(arbres, 'mangrove')}, ` +
        `force ${enForce(forceFinale)} à l'arrivée.`,
      juste: aLAbri,
      explication: aLAbri ? undefined : `Il fallait ${pluriel(mangrovesNecessaires(force), 'mangrove')} devant elle.`,
    })
  })

  const protegees = lignes.filter((ligne) => ligne.juste).length
  return {
    reussi: protegees === lignes.length,
    score: protegees,
    scoreMaximum: lignes.length,
    bilan: `${pluriel(protegees, 'maison')} sur ${lignes.length} à l'abri.`,
    lignes,
  }
}

export const miniJeuMangroves: ModuleDeMiniJeu<DonneesMangroves, Secret> = {
  textes: MINI_JEU_MANGROVES,

  commencer() {
    const { titre, consigne, explication, ...reglesDuJeu } = MINI_JEU_MANGROVES
    const cote = tirerLaCote()
    return { donnees: { ...reglesDuJeu, ...cote }, secret: cote }
  },

  verifier,
}
