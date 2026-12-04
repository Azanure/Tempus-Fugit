import fs from 'node:fs'
import path from 'node:path'
import { OEUVRES, trouverOeuvre } from '../shared/oeuvres'
import type { Visiteur } from '../shared/types'
import { ErreurDeVisite } from './visiteurs'

// Les coups de cœur du public : le seul état partagé par tous les visiteurs, quel que soit le mode
// (site 3D, terminal, MCP). Ils sont écrits dans un fichier pour survivre aux redémarrages.
// En ligne, DOSSIER_DES_DONNEES doit pointer vers un disque persistant.

const DOSSIER_DES_DONNEES = process.env.DOSSIER_DES_DONNEES ?? path.resolve('donnees')
const FICHIER_DES_COEURS = path.join(DOSSIER_DES_DONNEES, 'coeurs.json')

const COEURS_PAR_ADRESSE_ET_PAR_HEURE = 20
const UNE_HEURE = 60 * 60 * 1000

const coeurs = new Map<string, number>()
const coeursDonnes = new Set<string>()
const coeursRecentsParAdresse = new Map<string, number[]>()

function chargerLesCoeurs() {
  try {
    const contenu = JSON.parse(fs.readFileSync(FICHIER_DES_COEURS, 'utf8')) as Record<string, unknown>
    for (const [idOeuvre, nombre] of Object.entries(contenu)) {
      if (trouverOeuvre(idOeuvre) && typeof nombre === 'number' && Number.isInteger(nombre) && nombre > 0) {
        coeurs.set(idOeuvre, nombre)
      }
    }
  } catch {
    // Pas encore de fichier : personne n'a encore donné de coup de cœur.
  }
}

function enregistrerLesCoeurs() {
  fs.mkdirSync(DOSSIER_DES_DONNEES, { recursive: true })
  const fichierTemporaire = FICHIER_DES_COEURS + '.tmp'
  fs.writeFileSync(fichierTemporaire, JSON.stringify(Object.fromEntries(coeurs), null, 2))
  fs.renameSync(fichierTemporaire, FICHIER_DES_COEURS)
}

chargerLesCoeurs()

export function coeursDeLOeuvre(idOeuvre: string): number {
  return coeurs.get(idOeuvre) ?? 0
}

export function aDonneSonCoeur(visiteur: Visiteur | undefined, idOeuvre: string): boolean {
  return visiteur ? coeursDonnes.has(`${visiteur.code}:${idOeuvre}`) : false
}

export type CoupDeCoeur = {
  oeuvre: string
  titre: string
  annee: number
  coeurs: number
}

export function classementDesCoeurs(): CoupDeCoeur[] {
  return OEUVRES.map((oeuvre) => ({
    oeuvre: oeuvre.id,
    titre: oeuvre.titre,
    annee: oeuvre.annee,
    coeurs: coeursDeLOeuvre(oeuvre.id),
  })).sort((a, b) => b.coeurs - a.coeurs || a.annee - b.annee)
}

function limiterParAdresse(adresse: string) {
  const maintenant = Date.now()
  const recents = (coeursRecentsParAdresse.get(adresse) ?? []).filter((instant) => maintenant - instant < UNE_HEURE)
  if (recents.length >= COEURS_PAR_ADRESSE_ET_PAR_HEURE) {
    throw new ErreurDeVisite('Beaucoup de coups de cœur en peu de temps : revenez dans un moment.')
  }
  recents.push(maintenant)
  coeursRecentsParAdresse.set(adresse, recents)
}

// Un visiteur ne donne qu'un coup de cœur par œuvre, et seulement à une œuvre qu'il a pu lire.
export function donnerUnCoupDeCoeur(visiteur: Visiteur, idOeuvre: string, adresse: string): number {
  const oeuvre = trouverOeuvre(idOeuvre)
  if (!oeuvre) {
    throw new ErreurDeVisite("Cette œuvre n'existe pas.")
  }
  if (!visiteur.activitesReussies.includes(oeuvre.id)) {
    throw new ErreurDeVisite("Découvrez d'abord cette œuvre pour lui donner votre coup de cœur.")
  }
  if (aDonneSonCoeur(visiteur, oeuvre.id)) {
    throw new ErreurDeVisite('Vous avez déjà donné votre coup de cœur à cette œuvre.')
  }

  limiterParAdresse(adresse)
  coeursDonnes.add(`${visiteur.code}:${oeuvre.id}`)
  coeurs.set(oeuvre.id, coeursDeLOeuvre(oeuvre.id) + 1)
  enregistrerLesCoeurs()
  return coeursDeLOeuvre(oeuvre.id)
}
