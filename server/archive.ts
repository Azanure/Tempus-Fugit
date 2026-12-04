import { Router } from 'express'
import {
  AFFIRMATIONS,
  type Affirmation,
  type ChoixALaTable,
  type EstimationDeSalle,
  type GenreDAffirmation,
  type IssueDeManche,
  type MancheALaTable,
  type PenseeDArchive,
  type ReponseDeLaTable,
} from '../shared/affirmations'
import { INDICES } from '../shared/indices'
import { trouverOeuvre } from '../shared/oeuvres'
import { estDecouverte } from '../shared/progression'
import { MISE_MAXIMUM, MISE_MINIMUM, billetsRendusEnSeCouchant, gainSiJuste } from '../shared/regles'
import { SALLES } from '../shared/salles'
import type { Visiteur } from '../shared/types'
import { lireMise } from './casino'
import { ErreurDeVisite, retrouverOuCreerVisiteur } from './visiteurs'

export const routesArchive = Router()

const BLUFF_MINIMUM = 0.25
const BLUFF_MAXIMUM = 0.75
const CHANCE_DE_CHOISIR_UNE_SALLE_AU_HASARD = 0.15
const POIDS_D_UNE_ACTIVITE_REUSSIE = 0.5
const CHANCE_DE_MURMURER_UN_INDICE = 0.3
const AFFIRMATIONS_A_NE_PAS_REPETER = 15
const REPONSES_RETENUES = 12
const MANCHES_AVANT_DE_TE_JUGER = 3
const PART_DE_VERIFICATIONS_POUR_CORSER = 0.4

const POIDS_QUAND_TU_VERIFIES: Record<GenreDAffirmation, number> = {
  comparaison: 6,
  detail: 2,
  annee: 1,
  lieu: 1,
}

// Variance d'une loi Beta(1, 1) : celle d'une salle dont ARCHIVE ne sait encore rien.
const VARIANCE_MAXIMUM = 1 / 12

type Connaissance = {
  reussites: number
  echecs: number
}

type Souvenir = {
  choix: Exclude<ChoixALaTable, 'verifier'>
  verifiee: boolean
}

type Habitudes = {
  reponses: number
  suivis: number
  denonciations: number
  verifications: number
  couchers: number
}

type MancheOuverte = {
  affirmation: Affirmation
  bluff: boolean
  mise: number
  verifiee: boolean
  raison: string
}

type Table = {
  connaissances: Record<string, Connaissance>
  souvenirs: Souvenir[]
  activitesComptees: string[]
  dernieresAffirmations: string[]
  indicesMurmures: string[]
  manche: MancheOuverte | null
}

const tables = new Map<string, Table>()

function creerTable(): Table {
  const connaissances: Record<string, Connaissance> = {}
  for (const salle of SALLES) {
    connaissances[salle.id] = { reussites: 0, echecs: 0 }
  }

  return {
    connaissances,
    souvenirs: [],
    activitesComptees: [],
    dernieresAffirmations: [],
    indicesMurmures: [],
    manche: null,
  }
}

function tableDu(visiteur: Visiteur): Table {
  let table = tables.get(visiteur.code)
  if (!table) {
    table = creerTable()
    tables.set(visiteur.code, table)
  }
  compterLesActivitesReussies(table, visiteur)
  return table
}

function compterLesActivitesReussies(table: Table, visiteur: Visiteur) {
  for (const idOeuvre of visiteur.activitesReussies) {
    if (table.activitesComptees.includes(idOeuvre)) {
      continue
    }
    table.activitesComptees.push(idOeuvre)

    const oeuvre = trouverOeuvre(idOeuvre)
    if (oeuvre) {
      table.connaissances[oeuvre.salle].reussites += POIDS_D_UNE_ACTIVITE_REUSSIE
    }
  }
}

// Loi Beta(réussites + 1, échecs + 1)

function moyenne(connaissance: Connaissance): number {
  const alpha = connaissance.reussites + 1
  const beta = connaissance.echecs + 1
  return alpha / (alpha + beta)
}

function variance(connaissance: Connaissance): number {
  const alpha = connaissance.reussites + 1
  const beta = connaissance.echecs + 1
  const somme = alpha + beta
  return (alpha * beta) / (somme * somme * (somme + 1))
}

function certitude(connaissance: Connaissance): EstimationDeSalle['certitude'] {
  const incertitude = variance(connaissance) / VARIANCE_MAXIMUM
  if (incertitude > 0.6) {
    return 'faible'
  }
  if (incertitude > 0.3) {
    return 'moyenne'
  }
  return 'bonne'
}

function auHasard<T>(elements: T[]): T {
  return elements[Math.floor(Math.random() * elements.length)]
}

// ARCHIVE ne parle que des œuvres que le visiteur a déjà découvertes : rien n'est dévoilé à l'avance.
function affirmationsConnuesDu(visiteur: Visiteur): Affirmation[] {
  return AFFIRMATIONS.filter(
    (affirmation) =>
      estDecouverte(visiteur, affirmation.oeuvre) &&
      (!affirmation.autreOeuvre || estDecouverte(visiteur, affirmation.autreOeuvre)),
  )
}

function sallesDesAffirmations(affirmations: Affirmation[]) {
  return SALLES.filter((salle) =>
    affirmations.some((affirmation) => trouverOeuvre(affirmation.oeuvre)?.salle === salle.id),
  )
}

function choisirLaSalle(table: Table, salles: typeof SALLES): { salle: string; raison: string } {
  if (Math.random() < CHANCE_DE_CHOISIR_UNE_SALLE_AU_HASARD) {
    const salle = auHasard(salles)
    return { salle: salle.id, raison: `Salle ${salle.numero}, tirée au hasard : je ne veux pas être prévisible.` }
  }

  let meilleureSalle = salles[0]
  let meilleurScore = -1
  for (const salle of salles) {
    const connaissance = table.connaissances[salle.id]
    const incertitude = variance(connaissance) / VARIANCE_MAXIMUM
    const lacune = 1 - moyenne(connaissance)
    const score = incertitude + lacune + Math.random() * 0.15
    if (score > meilleurScore) {
      meilleurScore = score
      meilleureSalle = salle
    }
  }

  const connaissance = table.connaissances[meilleureSalle.id]
  const nom = `Salle ${meilleureSalle.numero}, ${meilleureSalle.nom.toLowerCase()}`
  if (connaissance.reussites + connaissance.echecs === 0) {
    return { salle: meilleureSalle.id, raison: `${nom} : je ne sais encore rien de ce que tu en as retenu.` }
  }
  if (moyenne(connaissance) < 0.5) {
    return { salle: meilleureSalle.id, raison: `${nom} : c'est là que tu te trompes le plus.` }
  }
  return { salle: meilleureSalle.id, raison: `${nom} : c'est là que j'ai le plus de doutes sur toi.` }
}

// ARCHIVE ne juge que sur les dernières réponses : un visiteur qui change de tactique est vite démasqué.
function habitudesDu(table: Table): Habitudes {
  const habitudes = { reponses: 0, suivis: 0, denonciations: 0, verifications: 0, couchers: 0 }
  for (const souvenir of table.souvenirs) {
    habitudes.reponses += 1
    if (souvenir.choix === 'suivre') {
      habitudes.suivis += 1
    }
    if (souvenir.choix === 'denoncer') {
      habitudes.denonciations += 1
    }
    if (souvenir.choix === 'coucher') {
      habitudes.couchers += 1
    }
    if (souvenir.verifiee) {
      habitudes.verifications += 1
    }
  }
  return habitudes
}

// Plus le visiteur suit, plus ARCHIVE bluffe ; plus il dénonce, plus elle dit vrai.
function envieDeBluffer(habitudes: Habitudes): number {
  const partDeSuivis = (habitudes.suivis + 1) / (habitudes.suivis + habitudes.denonciations + 2)
  return BLUFF_MINIMUM + (BLUFF_MAXIMUM - BLUFF_MINIMUM) * partDeSuivis
}

function verifieSouvent(habitudes: Habitudes): boolean {
  if (habitudes.reponses < MANCHES_AVANT_DE_TE_JUGER) {
    return false
  }
  return habitudes.verifications / habitudes.reponses >= PART_DE_VERIFICATIONS_POUR_CORSER
}

function choisirLAffirmation(table: Table, salle: string, connues: Affirmation[]): Affirmation {
  const dansLaSalle = connues.filter((affirmation) => trouverOeuvre(affirmation.oeuvre)?.salle === salle)
  const pasEncoreEntendues = dansLaSalle.filter(
    (affirmation) => !table.dernieresAffirmations.includes(affirmation.id),
  )
  const candidates = pasEncoreEntendues.length > 0 ? pasEncoreEntendues : dansLaSalle

  const corser = verifieSouvent(habitudesDu(table))
  const poids = candidates.map((affirmation) => (corser ? POIDS_QUAND_TU_VERIFIES[affirmation.genre] : 1))

  const total = poids.reduce((somme, valeur) => somme + valeur, 0)
  let tirage = Math.random() * total
  for (let i = 0; i < candidates.length; i++) {
    tirage -= poids[i]
    if (tirage < 0) {
      return candidates[i]
    }
  }
  return candidates[candidates.length - 1]
}

function remarqueDArchive(habitudes: Habitudes): string {
  if (habitudes.reponses < MANCHES_AVANT_DE_TE_JUGER) {
    return "Je ne te connais pas encore. Je t'observe."
  }

  const partDeSuivis = habitudes.suivis / habitudes.reponses
  const partDeDenonciations = habitudes.denonciations / habitudes.reponses
  const partDeCouchers = habitudes.couchers / habitudes.reponses

  if (verifieSouvent(habitudes)) {
    return 'Tu vérifies souvent. Je vais te parler de détails, et de deux œuvres à la fois.'
  }
  if (partDeSuivis >= 0.7) {
    return 'Tu suis presque toujours… je vais en profiter.'
  }
  if (partDeDenonciations >= 0.7) {
    return 'Tu dénonces tout. Alors je vais te dire la vérité plus souvent.'
  }
  if (partDeCouchers >= 0.4) {
    return 'Tu te couches souvent. Prudence, ou manque de mémoire ?'
  }
  return "Tu varies tes réponses. Je n'arrive pas encore à te lire."
}

function penseeDArchive(table: Table): PenseeDArchive {
  const estimations = SALLES.map((salle) => {
    const connaissance = table.connaissances[salle.id]
    return {
      salle: salle.id,
      numero: salle.numero,
      nom: salle.nom,
      connaissance: Math.round(moyenne(connaissance) * 100),
      certitude: certitude(connaissance),
    }
  })

  const habitudes = habitudesDu(table)
  return {
    estimations,
    envieDeBluffer: Math.round(envieDeBluffer(habitudes) * 100),
    remarque: remarqueDArchive(habitudes),
  }
}

function vueDeLaManche(manche: MancheOuverte): MancheALaTable {
  const oeuvre = trouverOeuvre(manche.affirmation.oeuvre)!
  return {
    oeuvre: oeuvre.id,
    annee: oeuvre.annee,
    salle: oeuvre.salle,
    autreOeuvre: manche.affirmation.autreOeuvre ?? null,
    affirmation: manche.bluff ? manche.affirmation.fausse : manche.affirmation.vraie,
    mise: manche.mise,
    verifiee: manche.verifiee,
    raison: manche.raison,
    gainSiJuste: gainSiJuste(manche.mise, manche.verifiee),
    renduSiCouche: billetsRendusEnSeCouchant(manche.mise),
  }
}

function reponseDeLaTable(table: Table, visiteur: Visiteur, issue: IssueDeManche | null = null): ReponseDeLaTable {
  return {
    manche: table.manche ? vueDeLaManche(table.manche) : null,
    issue,
    pensee: penseeDArchive(table),
    visiteur,
  }
}

function ouvrirUneManche(table: Table, visiteur: Visiteur, mise: number) {
  if (table.manche) {
    throw new ErreurDeVisite("Une carte est déjà sur la table : réponds d'abord à ARCHIVE.")
  }
  if (mise > visiteur.billets) {
    throw new ErreurDeVisite(
      `Tu n'as que ${visiteur.billets} billet${visiteur.billets > 1 ? 's' : ''}, tu ne peux pas en miser ${mise}.`,
    )
  }

  const connues = affirmationsConnuesDu(visiteur)
  if (connues.length === 0) {
    throw new ErreurDeVisite(
      "Je ne parle que de ce que tu as déjà vu. Découvre d'abord une œuvre du musée, puis reviens me défier.",
    )
  }

  const { salle, raison } = choisirLaSalle(table, sallesDesAffirmations(connues))
  const affirmation = choisirLAffirmation(table, salle, connues)
  const bluff = Math.random() < envieDeBluffer(habitudesDu(table))

  visiteur.billets -= mise
  table.dernieresAffirmations.push(affirmation.id)
  if (table.dernieresAffirmations.length > AFFIRMATIONS_A_NE_PAS_REPETER) {
    table.dernieresAffirmations.shift()
  }
  table.manche = { affirmation, bluff, mise, verifiee: false, raison }
}

function marquerCommeVerifiee(table: Table) {
  if (table.manche && !table.manche.verifiee) {
    table.manche.verifiee = true
  }
}

function murmurerUnIndice(table: Table): string | null {
  if (Math.random() >= CHANCE_DE_MURMURER_UN_INDICE) {
    return null
  }
  const restants = INDICES.filter((indice) => !table.indicesMurmures.includes(indice.id))
  if (restants.length === 0) {
    return null
  }
  const indice = auHasard(restants)
  table.indicesMurmures.push(indice.id)
  return `ARCHIVE murmure : ${indice.ou}…`
}

function reactionDArchive(choix: ChoixALaTable, bluff: boolean, juste: boolean | null): string {
  if (choix === 'coucher') {
    return bluff ? 'Tu as bien fait de te méfier : je bluffais.' : "Dommage. C'était vrai."
  }
  if (juste) {
    return bluff ? 'Bien vu. Je bluffais.' : 'Exact. Je disais vrai.'
  }
  return bluff ? "Tu m'as fait confiance. Je bluffais." : "C'était pourtant vrai."
}

function repondre(table: Table, visiteur: Visiteur, choix: ChoixALaTable): IssueDeManche | null {
  const manche = table.manche
  if (!manche) {
    throw new ErreurDeVisite("Il n'y a pas de carte sur la table. Mise d'abord.")
  }

  if (choix === 'verifier') {
    if (manche.verifiee) {
      throw new ErreurDeVisite('Tu es déjà allé vérifier. Suis, dénonce ou couche-toi.')
    }
    marquerCommeVerifiee(table)
    return null
  }

  const oeuvre = trouverOeuvre(manche.affirmation.oeuvre)!
  const connaissance = table.connaissances[oeuvre.salle]
  let juste: boolean | null = null
  let gain = 0
  let murmure: string | null = null

  table.souvenirs.push({ choix, verifiee: manche.verifiee })
  if (table.souvenirs.length > REPONSES_RETENUES) {
    table.souvenirs.shift()
  }

  if (choix === 'coucher') {
    gain = billetsRendusEnSeCouchant(manche.mise)
    connaissance.echecs += 0.5
  } else {
    juste = choix === 'denoncer' ? manche.bluff : !manche.bluff

    if (juste) {
      gain = gainSiJuste(manche.mise, manche.verifiee)
      connaissance.reussites += manche.verifiee ? 0.5 : 1
    } else {
      connaissance.echecs += 1
    }

    if (juste && choix === 'denoncer') {
      murmure = murmurerUnIndice(table)
    }
  }

  visiteur.billets += gain
  table.manche = null

  return {
    choix,
    oeuvre: oeuvre.id,
    annee: oeuvre.annee,
    etaitVraie: !manche.bluff,
    juste,
    mise: manche.mise,
    gain,
    affirmation: manche.bluff ? manche.affirmation.fausse : manche.affirmation.vraie,
    correction: manche.affirmation.correction,
    reaction: reactionDArchive(choix, manche.bluff, juste),
    murmure,
  }
}

function lireChoix(valeur: unknown): ChoixALaTable | null {
  const texte = String(valeur ?? '').trim().toLowerCase()
  if (texte === 'suivre' || texte === 'denoncer' || texte === 'verifier' || texte === 'coucher') {
    return texte
  }
  return null
}

// Les actions de la table d'ARCHIVE, utilisées par le site 3D, la version terminal et le serveur MCP.

export function etatDeLaTable(visiteur: Visiteur): ReponseDeLaTable {
  return reponseDeLaTable(tableDu(visiteur), visiteur)
}

// Revenir à la table avec une carte encore ouverte : le visiteur a pu aller lire la fiche.
export function revenirALaTable(visiteur: Visiteur): ReponseDeLaTable {
  const table = tableDu(visiteur)
  marquerCommeVerifiee(table)
  return reponseDeLaTable(table, visiteur)
}

export function miserALaTable(visiteur: Visiteur, miseDemandee: unknown): ReponseDeLaTable {
  const mise = lireMise(miseDemandee)
  if (mise === null) {
    throw new ErreurDeVisite(`La mise doit être comprise entre ${MISE_MINIMUM} et ${MISE_MAXIMUM} billets.`)
  }

  const table = tableDu(visiteur)
  ouvrirUneManche(table, visiteur, mise)
  return reponseDeLaTable(table, visiteur)
}

export function repondreAArchive(visiteur: Visiteur, choixDemande: unknown): ReponseDeLaTable {
  const choix = lireChoix(choixDemande)
  if (choix === null) {
    throw new ErreurDeVisite('Réponse invalide : suivre, denoncer, verifier ou coucher.')
  }

  const table = tableDu(visiteur)
  const issue = repondre(table, visiteur, choix)
  return reponseDeLaTable(table, visiteur, issue)
}

routesArchive.get('/archive/etat', (req, res) => {
  res.json(etatDeLaTable(retrouverOuCreerVisiteur(req, res)))
})

routesArchive.post('/archive/retour', (req, res) => {
  res.json(revenirALaTable(retrouverOuCreerVisiteur(req, res)))
})

routesArchive.post('/archive/manche', (req, res) => {
  res.json(miserALaTable(retrouverOuCreerVisiteur(req, res), req.body?.mise))
})

routesArchive.post('/archive/reponse', (req, res) => {
  res.json(repondreAArchive(retrouverOuCreerVisiteur(req, res), req.body?.choix))
})
