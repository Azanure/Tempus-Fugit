import {
  MINI_JEU_CROISEMENT_DE_CORAUX,
  colonieReussie,
  enCentimetres,
  enDegres,
  type Colonie,
  type DonneesCroisementDeCoraux,
  type ReponseAuCoupCroisementDeCoraux,
} from '../../shared/miniJeux/croisementDeCoraux'
import type { LigneDeBilan } from '../../shared/miniJeux/types'
import { ErreurDeVisite } from '../visiteurs'
import { lireListe, melanger, nombreAuHasard, pluriel } from './outils'
import type { ModuleDeMiniJeu, PartieEnCours } from './types'

// Les petits s'étalent autour de la moyenne des parents : le plus chaud gagne environ 0,7 °C.
const ECARTS_DE_CHALEUR = [-1, -0.6, -0.2, 0.2, 0.6, 1]
const VARIATION_DE_CHALEUR = 0.75
const VARIATION_DE_CROISSANCE = 0.35

type Croisement = {
  parents: [Colonie, Colonie]
  meilleur: Colonie
}

type Secret = {
  generation: Colonie[]
  croisements: Croisement[]
  reussie: boolean
}

function arrondir(valeur: number, minimum: number, maximum: number): number {
  return Math.round(Math.min(Math.max(valeur, minimum), maximum) * 10) / 10
}

function colonie(chaleur: number, croissance: number): Colonie {
  const { chaleurMaximale, croissanceMaximale } = MINI_JEU_CROISEMENT_DE_CORAUX
  return {
    chaleur: arrondir(chaleur, 0, chaleurMaximale),
    croissance: arrondir(croissance, 0.5, croissanceMaximale),
  }
}

// Une loi normale centrée réduite (méthode de Box-Muller).
function hasardNormal(): number {
  const u = nombreAuHasard(0.000001, 1)
  const v = nombreAuHasard(0, 1)
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

// Trois colonies résistantes mais lentes, trois rapides mais fragiles.
function premiereGeneration(): Colonie[] {
  const colonies: Colonie[] = []
  for (let rang = 0; rang < 3; rang++) {
    colonies.push(colonie(nombreAuHasard(1.6, 2.2), nombreAuHasard(1.2, 2)))
    colonies.push(colonie(nombreAuHasard(0.6, 1.2), nombreAuHasard(4.2, 5.4)))
  }
  return melanger(colonies)
}

function petits(mere: Colonie, pere: Colonie): Colonie[] {
  const chaleurMoyenne = (mere.chaleur + pere.chaleur) / 2
  const croissanceMoyenne = (mere.croissance + pere.croissance) / 2
  return melanger(ECARTS_DE_CHALEUR).map((ecart) =>
    colonie(
      chaleurMoyenne + (ecart + hasardNormal() * 0.15) * VARIATION_DE_CHALEUR,
      croissanceMoyenne + hasardNormal() * VARIATION_DE_CROISSANCE,
    ),
  )
}

function meilleurPetit(generation: Colonie[]): Colonie {
  const { chaleurVisee, croissanceMinimale } = MINI_JEU_CROISEMENT_DE_CORAUX
  const reussi = generation.find((petit) => colonieReussie(petit, chaleurVisee, croissanceMinimale))
  if (reussi) {
    return reussi
  }
  const assezRapides = generation.filter((petit) => petit.croissance >= croissanceMinimale)
  const candidats = assezRapides.length > 0 ? assezRapides : generation
  return candidats.reduce((meilleur, petit) => (petit.chaleur > meilleur.chaleur ? petit : meilleur))
}

function estUnRang(valeur: unknown, nombre: number): valeur is number {
  return typeof valeur === 'number' && Number.isInteger(valeur) && valeur >= 0 && valeur < nombre
}

function lireLesParents(coup: unknown, generation: Colonie[]): [number, number] {
  const [mere, pere] = lireListe(coup, 'parents', 2)
  if (!estUnRang(mere, generation.length) || !estUnRang(pere, generation.length) || mere === pere) {
    throw new ErreurDeVisite('Choisissez deux colonies différentes.')
  }
  return [mere, pere]
}

function jouerUnCoup(partie: PartieEnCours<Secret>, coup: unknown): ReponseAuCoupCroisementDeCoraux {
  const secret = partie.secret
  if (secret.reussie || secret.croisements.length >= MINI_JEU_CROISEMENT_DE_CORAUX.croisements) {
    throw new ErreurDeVisite('Il ne reste plus de croisement à faire.')
  }

  const [mere, pere] = lireLesParents(coup, secret.generation)
  const parents: [Colonie, Colonie] = [secret.generation[mere], secret.generation[pere]]
  const generation = petits(...parents)
  const meilleur = meilleurPetit(generation)
  const { chaleurVisee, croissanceMinimale } = MINI_JEU_CROISEMENT_DE_CORAUX

  secret.generation = generation
  secret.croisements.push({ parents, meilleur })
  secret.reussie = colonieReussie(meilleur, chaleurVisee, croissanceMinimale)
  return { generation, reussie: secret.reussie }
}

function decrire(colonie: Colonie): string {
  return `${enDegres(colonie.chaleur)}, ${enCentimetres(colonie.croissance)}`
}

// Un bon croisement donne un petit plus résistant que ses parents, qui pousse encore assez vite.
function progres(croisement: Croisement): boolean {
  const { meilleur, parents } = croisement
  const plusChaud = meilleur.chaleur > Math.max(parents[0].chaleur, parents[1].chaleur)
  return plusChaud && meilleur.croissance >= MINI_JEU_CROISEMENT_DE_CORAUX.croissanceMinimale
}

function verifier(partie: PartieEnCours<Secret>) {
  const { croisements, reussie } = partie.secret
  const nombreMaximum = MINI_JEU_CROISEMENT_DE_CORAUX.croisements
  if (!reussie && croisements.length < nombreMaximum) {
    throw new ErreurDeVisite("La sélection n'est pas terminée.")
  }

  const lignes: LigneDeBilan[] = croisements.map((croisement, rang) => ({
    texte:
      `Croisement ${rang + 1} : (${decrire(croisement.parents[0])}) × (${decrire(croisement.parents[1])}). ` +
      `Meilleur petit : ${decrire(croisement.meilleur)}.`,
    juste: progres(croisement),
  }))

  return {
    reussi: reussie,
    score: reussie ? 1 : 0,
    scoreMaximum: 1,
    bilan: reussie
      ? `Corail résistant obtenu en ${pluriel(croisements.length, 'croisement')}.`
      : `Aucun petit ne réunit chaleur et croissance après ${pluriel(croisements.length, 'croisement')}.`,
    lignes,
  }
}

export const miniJeuCroisementDeCoraux: ModuleDeMiniJeu<DonneesCroisementDeCoraux, Secret> = {
  textes: MINI_JEU_CROISEMENT_DE_CORAUX,

  commencer() {
    const { titre, consigne, explication, ...reglesDuJeu } = MINI_JEU_CROISEMENT_DE_CORAUX
    const generation = premiereGeneration()
    return {
      donnees: { ...reglesDuJeu, premiereGeneration: generation },
      secret: { generation, croisements: [], reussie: false },
    }
  },

  jouerUnCoup,
  verifier,
}
