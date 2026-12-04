import {
  MINI_JEU_DESSALEMENT,
  mesureReussie,
  type DonneesDessalement,
  type Mesure,
  type Reglage,
  type ReponseAuCoupDessalement,
} from '../../shared/miniJeux/dessalement'
import type { LigneDeBilan } from '../../shared/miniJeux/types'
import { ErreurDeVisite } from '../visiteurs'
import { lireChamp, lireNombre, melanger, nombreAuHasard } from './outils'
import type { ModuleDeMiniJeu, PartieEnCours } from './types'

const CIBLES = [40, 45, 50, 55]
const SOLUTIONS_MINIMUM = 4
const SOLUTIONS_MAXIMUM = 14

// Sous ce seuil de pression, rien ne traverse la membrane (la pression osmotique).
type Usine = {
  seuil: number
  rendement: number
}

type Essai = Reglage & Mesure & { reussi: boolean }

type Secret = {
  usine: Usine
  donnees: DonneesDessalement
  essais: Essai[]
}

function arrondir(valeur: number, decimales: number): number {
  const facteur = 10 ** decimales
  return Math.round(valeur * facteur) / facteur
}

// Le soleil chauffe l'eau (elle passe mieux, le sel aussi) et alimente la pompe.
// La pression pousse l'eau et retient le sel, mais coûte de l'énergie. Un filtre fin retient le sel et freine l'eau.
function mesurer(usine: Usine, { soleil, pression, filtre }: Reglage): Mesure {
  const poussee = Math.max(0, pression - usine.seuil)
  if (poussee === 0) {
    return { debit: 0, sel: 0, energie: arrondir(Math.max(0, 0.5 * pression - 0.3 * soleil), 1) }
  }
  const debit = usine.rendement * poussee * (1 + 0.08 * soleil) * (1 - 0.06 * filtre)
  const sel = (1 + 0.1 * soleil) * (1 - 0.09 * filtre) * (1 + 0.6 / poussee)
  const energie = Math.max(0, 0.5 * pression - 0.3 * soleil)
  return { debit: Math.round(debit), sel: arrondir(sel, 2), energie: arrondir(energie, 1) }
}

function tousLesReglages(): Reglage[] {
  const valeurs = Array.from({ length: MINI_JEU_DESSALEMENT.reglageMaximum + 1 }, (_, valeur) => valeur)
  return valeurs.flatMap((soleil) =>
    valeurs.flatMap((pression) => valeurs.map((filtre) => ({ soleil, pression, filtre }))),
  )
}

function donneesPourLaCible(cible: number): DonneesDessalement {
  const { essais, reglageMaximum, selMaximum, energieMaximum, toleranceDuDebit } = MINI_JEU_DESSALEMENT
  return {
    essais,
    reglageMaximum,
    debitMinimum: Math.round(cible * (1 - toleranceDuDebit)),
    debitMaximum: Math.round(cible * (1 + toleranceDuDebit)),
    selMaximum,
    energieMaximum,
  }
}

function nombreDeSolutions(usine: Usine, donnees: DonneesDessalement): number {
  return tousLesReglages().filter((reglage) => mesureReussie(mesurer(usine, reglage), donnees)).length
}

// Une usine et une cible qui laissent quelques bons réglages, mais pas trop.
function tirerUneUsine(): { usine: Usine; donnees: DonneesDessalement } {
  for (let essai = 0; essai < 200; essai++) {
    const usine = { seuil: nombreAuHasard(2.5, 3.5), rendement: nombreAuHasard(12, 15) }
    const donnees = donneesPourLaCible(melanger(CIBLES)[0])
    const solutions = nombreDeSolutions(usine, donnees)
    const milieu = mesureReussie(mesurer(usine, { soleil: 5, pression: 5, filtre: 5 }), donnees)
    if (solutions >= SOLUTIONS_MINIMUM && solutions <= SOLUTIONS_MAXIMUM && !milieu) {
      return { usine, donnees }
    }
  }
  return { usine: { seuil: 3, rendement: 15 }, donnees: donneesPourLaCible(45) }
}

function lireUnReglage(coup: unknown): Reglage {
  const maximum = MINI_JEU_DESSALEMENT.reglageMaximum
  const reglage = {
    soleil: lireNombre(coup, 'soleil', 0, maximum),
    pression: lireNombre(coup, 'pression', 0, maximum),
    filtre: lireNombre(coup, 'filtre', 0, maximum),
  }
  if (!Object.values(reglage).every(Number.isInteger)) {
    throw new ErreurDeVisite('Les réglages vont de cran en cran.')
  }
  return reglage
}

function jouerUnCoup(partie: PartieEnCours<Secret>, coup: unknown): ReponseAuCoupDessalement {
  const { usine, donnees, essais } = partie.secret
  const dejaReussi = essais.some((essai) => essai.reussi)
  if (dejaReussi || essais.length >= donnees.essais || lireChamp(coup, 'essai') !== essais.length) {
    throw new ErreurDeVisite("Cet essai n'est pas celui qui est attendu.")
  }

  const reglage = lireUnReglage(coup)
  const mesure = mesurer(usine, reglage)
  const reussi = mesureReussie(mesure, donnees)
  essais.push({ ...reglage, ...mesure, reussi })
  return { ...mesure, reussi }
}

function ligneDeLEssai(essai: Essai, rang: number): LigneDeBilan {
  const reglage = `soleil ${essai.soleil}, pression ${essai.pression}, filtre ${essai.filtre}`
  const mesure = `${essai.debit} m³/jour, ${String(essai.sel).replace('.', ',')} g/L de sel, ${String(essai.energie).replace('.', ',')} kWh/m³`
  return { texte: `Essai ${rang + 1} : ${reglage}`, juste: essai.reussi, explication: mesure }
}

function verifier(partie: PartieEnCours<Secret>) {
  const { essais, donnees } = partie.secret
  const reussite = essais.findIndex((essai) => essai.reussi)
  if (reussite === -1 && essais.length < donnees.essais) {
    throw new ErreurDeVisite("Il reste des essais : la partie n'est pas finie.")
  }

  return {
    reussi: reussite !== -1,
    score: reussite === -1 ? 0 : donnees.essais - reussite,
    scoreMaximum: donnees.essais,
    bilan:
      reussite === -1
        ? `Aucun réglage n'a atteint la cible en ${donnees.essais} essais.`
        : `Eau potable au ${reussite === 0 ? '1er' : `${reussite + 1}e`} essai.`,
    lignes: essais.map(ligneDeLEssai),
  }
}

export const miniJeuDessalement: ModuleDeMiniJeu<DonneesDessalement, Secret> = {
  textes: MINI_JEU_DESSALEMENT,

  commencer() {
    const { usine, donnees } = tirerUneUsine()
    return { donnees, secret: { usine, donnees, essais: [] } }
  },

  jouerUnCoup,
  verifier,
}
