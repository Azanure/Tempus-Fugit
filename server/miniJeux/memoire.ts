import { randomInt } from 'node:crypto'
import {
  DERNIERE_ANNEE,
  MINI_JEU_MEMOIRE,
  NOMS_DES_FORMES,
  PREMIERE_ANNEE,
  type Changement,
  type DonneesMemoire,
  type Forme,
  type ReglageDeManche,
  type ReponseDesigner,
  type ReponseRecomposer,
  type SorteDeChangement,
  type Vitrine,
} from '../../shared/miniJeux/memoire'
import type { LigneDeBilan } from '../../shared/miniJeux/types'
import { ErreurDeVisite } from '../visiteurs'
import { lireChamp, melanger, pluriel } from './outils'
import type { ModuleDeMiniJeu, PartieEnCours } from './types'

type MancheSecrete = {
  avant: Vitrine
  apres: Vitrine
  changements: Changement[]
  recomposee: boolean
  designes: number[]
}

type Secret = {
  manches: MancheSecrete[]
  mancheEnCours: number
}

const FORMES = Object.keys(NOMS_DES_FORMES) as Forme[]

function auHasardParmi<T>(elements: T[]): T | undefined {
  return elements.length > 0 ? elements[randomInt(elements.length)] : undefined
}

function anneeAuHasard(): number {
  return PREMIERE_ANNEE + randomInt(DERNIERE_ANNEE - PREMIERE_ANNEE + 1)
}

// 2036 devient 2063 : une date que ce musée ne peut pas porter.
function anneeInversee(annee: number): number {
  const dizaines = Math.floor(annee / 10) % 10
  const unites = annee % 10
  return annee - dizaines * 10 - unites + unites * 10 + dizaines
}

function anneeQuiDetonne(annee: number): boolean {
  const inversee = anneeInversee(annee)
  return inversee < PREMIERE_ANNEE || inversee > DERNIERE_ANNEE
}

function anneeQuiPeutDetonner(): number {
  for (;;) {
    const annee = anneeAuHasard()
    if (anneeQuiDetonne(annee)) {
      return annee
    }
  }
}

function avecMajuscule(texte: string): string {
  return texte.charAt(0).toUpperCase() + texte.slice(1)
}

function formeAbsente(vitrines: Vitrine[]): Forme | undefined {
  const presentes = vitrines.flat().map((objet) => objet?.forme)
  return auHasardParmi(FORMES.filter((forme) => !presentes.includes(forme)))
}

function remplirUneVitrine(reglage: ReglageDeManche): Vitrine {
  const vitrine: Vitrine = Array.from({ length: MINI_JEU_MEMOIRE.emplacements }, () => null)
  const emplacements = melanger(vitrine.map((_, rang) => rang)).slice(0, reglage.objets)
  const formes = melanger(FORMES)
  emplacements.forEach((emplacement, rang) => {
    vitrine[emplacement] = { forme: formes[rang], annee: anneeAuHasard() }
  })
  return vitrine
}

// Change la vitrine « apres » (et, pour une date, choisit dans « avant » une année qui détonnera).
function changer(sorte: SorteDeChangement, avant: Vitrine, apres: Vitrine, libres: number[]): Changement | null {
  const occupes = libres.filter((emplacement) => avant[emplacement] !== null)
  const vides = libres.filter((emplacement) => avant[emplacement] === null)

  if (sorte === 'ajoute') {
    const emplacement = auHasardParmi(vides)
    const forme = formeAbsente([avant, apres])
    if (emplacement === undefined || !forme) {
      return null
    }
    apres[emplacement] = { forme, annee: anneeAuHasard() }
    return { emplacement, texte: `Case vide : ARCHIVE y avait ajouté ${NOMS_DES_FORMES[forme]}.` }
  }

  const emplacement = auHasardParmi(occupes)
  const objet = emplacement === undefined ? null : avant[emplacement]
  if (emplacement === undefined || !objet) {
    return null
  }
  const nom = NOMS_DES_FORMES[objet.forme]

  if (sorte === 'disparu') {
    apres[emplacement] = null
    return { emplacement, texte: `${avecMajuscule(nom)} (${objet.annee}) avait disparu.` }
  }

  if (sorte === 'remplace') {
    const forme = formeAbsente([avant, apres])
    if (!forme) {
      return null
    }
    apres[emplacement] = { ...objet, forme }
    return { emplacement, texte: `ARCHIVE avait remplacé ${nom} par ${NOMS_DES_FORMES[forme]}.` }
  }

  if (!anneeQuiDetonne(objet.annee)) {
    objet.annee = anneeQuiPeutDetonner()
  }
  const fausse = anneeInversee(objet.annee)
  apres[emplacement] = { ...objet, annee: fausse }
  return { emplacement, texte: `Cartel faux : ${fausse} au lieu de ${objet.annee}, sous ${nom}.` }
}

function preparerUneManche(reglage: ReglageDeManche): MancheSecrete {
  const avant = remplirUneVitrine(reglage)
  const apres = avant.map((objet) => (objet ? { ...objet } : null))
  const changements: Changement[] = []

  while (changements.length < reglage.changements) {
    const dejaChanges = changements.map((changement) => changement.emplacement)
    const libres = avant.map((_, rang) => rang).filter((rang) => !dejaChanges.includes(rang))
    const sorte = auHasardParmi(reglage.sortes) ?? 'disparu'
    const changement = changer(sorte, avant, apres, libres)
    if (changement) {
      changements.push(changement)
    }
  }

  return { avant, apres, changements, recomposee: false, designes: [] }
}

function lireLaManche(partie: PartieEnCours<Secret>, coup: unknown): MancheSecrete {
  const { manches, mancheEnCours } = partie.secret
  if (lireChamp(coup, 'manche') !== mancheEnCours || mancheEnCours >= manches.length) {
    throw new ErreurDeVisite("Cette vitrine n'est pas celle qui est en jeu.")
  }
  return manches[mancheEnCours]
}

function recomposer(manche: MancheSecrete): ReponseRecomposer {
  if (manche.recomposee) {
    throw new ErreurDeVisite('Cette vitrine a déjà été recomposée.')
  }
  manche.recomposee = true
  return { vitrine: manche.apres }
}

function designer(partie: PartieEnCours<Secret>, manche: MancheSecrete, coup: unknown): ReponseDesigner {
  const emplacement = lireChamp(coup, 'emplacement')
  const valide =
    Number.isInteger(emplacement) &&
    (emplacement as number) >= 0 &&
    (emplacement as number) < MINI_JEU_MEMOIRE.emplacements &&
    !manche.designes.includes(emplacement as number)
  if (!manche.recomposee || !valide) {
    throw new ErreurDeVisite('Cet emplacement ne peut pas être désigné.')
  }

  manche.designes.push(emplacement as number)
  const juste = manche.changements.some((changement) => changement.emplacement === emplacement)
  const mancheFinie = manche.designes.length >= manche.changements.length
  if (mancheFinie) {
    partie.secret.mancheEnCours++
  }
  return { juste, changements: mancheFinie ? manche.changements : null }
}

function jouerUnCoup(partie: PartieEnCours<Secret>, coup: unknown): ReponseRecomposer | ReponseDesigner {
  const manche = lireLaManche(partie, coup)
  const type = lireChamp(coup, 'type')
  if (type === 'recomposer') {
    return recomposer(manche)
  }
  if (type === 'designer') {
    return designer(partie, manche, coup)
  }
  throw new ErreurDeVisite("Ce coup n'existe pas dans ce jeu.")
}

function trouves(manche: MancheSecrete): number {
  return manche.changements.filter((changement) => manche.designes.includes(changement.emplacement)).length
}

function verifier(partie: PartieEnCours<Secret>) {
  const { manches, mancheEnCours } = partie.secret
  if (mancheEnCours < manches.length) {
    throw new ErreurDeVisite("Toutes les vitrines n'ont pas encore été vues.")
  }

  const lignes: LigneDeBilan[] = manches.map((manche, rang) => {
    const nombre = trouves(manche)
    const s = nombre > 1 ? 's' : ''
    return {
      texte: `Vitrine ${rang + 1} : ${nombre} changement${s} trouvé${s} sur ${manche.changements.length}`,
      juste: nombre === manche.changements.length,
      explication: manche.changements.map((changement) => changement.texte).join(' '),
    }
  })
  const total = manches.reduce((somme, manche) => somme + manche.changements.length, 0)
  const score = manches.reduce((somme, manche) => somme + trouves(manche), 0)

  return {
    reussi: total - score <= MINI_JEU_MEMOIRE.erreursPermises,
    score,
    scoreMaximum: total,
    bilan: `${pluriel(score, 'changement')} repéré${score > 1 ? 's' : ''} sur ${total}.`,
    lignes,
  }
}

export const miniJeuMemoire: ModuleDeMiniJeu<DonneesMemoire, Secret> = {
  textes: MINI_JEU_MEMOIRE,

  commencer() {
    const { emplacements, erreursPermises } = MINI_JEU_MEMOIRE
    const manches = MINI_JEU_MEMOIRE.manches.map(preparerUneManche)
    const donnees: DonneesMemoire = {
      emplacements,
      erreursPermises,
      manches: manches.map((manche, rang) => ({
        vitrine: manche.avant,
        secondes: MINI_JEU_MEMOIRE.manches[rang].secondes,
        changements: manche.changements.length,
      })),
    }
    return { donnees, secret: { manches, mancheEnCours: 0 } }
  },

  jouerUnCoup,
  verifier,
}
