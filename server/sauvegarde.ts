import { ARTICLES, PREFIXE_DES_INDICES } from '../shared/boutique'
import { trouverOeuvre } from '../shared/oeuvres'
import { MOMENTS_DU_RECIT } from '../shared/recit'
import { ARTICLES_DE_STYLE } from '../shared/styleDuMusee'
import type { Visiteur } from '../shared/types'
import { creerVisiteur } from './visiteurs'

// Le navigateur garde une copie de la visite (localStorage). Si le serveur a redémarré entre-temps,
// il ne connaît plus le visiteur : on recrée la visite à partir de cette copie.
// La copie vient du navigateur, donc on ne garde que ce qui existe vraiment dans le musée.

const BILLETS_MAXIMUM = 10000
const ECHECS_MAXIMUM = 1000

const IDENTIFIANTS_DES_ARTICLES = new Set([
  ...ARTICLES.map((article) => article.id),
  ...ARTICLES_DE_STYLE.map((article) => article.id),
])
const IDENTIFIANTS_DU_STYLE = new Set(ARTICLES_DE_STYLE.map((article) => article.id))

function champ(sauvegarde: unknown, nom: string): unknown {
  if (typeof sauvegarde !== 'object' || sauvegarde === null) {
    return undefined
  }
  return (sauvegarde as Record<string, unknown>)[nom]
}

function listeFiltree(valeur: unknown, estValide: (texte: string) => boolean): string[] {
  if (!Array.isArray(valeur)) {
    return []
  }
  const textes = valeur.filter((element): element is string => typeof element === 'string' && estValide(element))
  return [...new Set(textes)]
}

function nombreEntier(valeur: unknown, maximum: number): number {
  if (typeof valeur !== 'number' || !Number.isInteger(valeur)) {
    return 0
  }
  return Math.min(Math.max(valeur, 0), maximum)
}

function echecsValides(valeur: unknown): Record<string, number> {
  const echecs: Record<string, number> = {}
  if (typeof valeur !== 'object' || valeur === null) {
    return echecs
  }
  for (const [idOeuvre, nombre] of Object.entries(valeur)) {
    if (trouverOeuvre(idOeuvre)) {
      echecs[idOeuvre] = nombreEntier(nombre, ECHECS_MAXIMUM)
    }
  }
  return echecs
}

function estUneOeuvre(id: string): boolean {
  return trouverOeuvre(id) !== undefined
}

function estUneAmelioration(id: string): boolean {
  return IDENTIFIANTS_DES_ARTICLES.has(id) || id.startsWith(PREFIXE_DES_INDICES)
}

export function restaurerVisiteur(sauvegarde: unknown): Visiteur {
  const visiteur = creerVisiteur()

  visiteur.billets = nombreEntier(champ(sauvegarde, 'billets'), BILLETS_MAXIMUM)
  visiteur.oeuvresDevoilees = listeFiltree(champ(sauvegarde, 'oeuvresDevoilees'), estUneOeuvre)
  visiteur.momentsDuRecit = listeFiltree(champ(sauvegarde, 'momentsDuRecit'), (moment) =>
    MOMENTS_DU_RECIT.includes(moment),
  )
  visiteur.activitesReussies = listeFiltree(champ(sauvegarde, 'activitesReussies'), estUneOeuvre)
  visiteur.echecsAuxMiniJeux = echecsValides(champ(sauvegarde, 'echecsAuxMiniJeux'))
  visiteur.ameliorations = listeFiltree(champ(sauvegarde, 'ameliorations'), estUneAmelioration)
  visiteur.styleEquipe = listeFiltree(champ(sauvegarde, 'styleEquipe'), (id) => IDENTIFIANTS_DU_STYLE.has(id))
  visiteur.dansLePasse = champ(sauvegarde, 'dansLePasse') === true
  visiteur.inventionsSurLaCarte = listeFiltree(champ(sauvegarde, 'inventionsSurLaCarte'), estUneOeuvre)

  return visiteur
}
