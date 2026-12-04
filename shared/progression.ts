import { OEUVRES } from './oeuvres'
import { trouverSalle } from './salles'
import type { Oeuvre, Visiteur } from './types'

// L'ordre de tout le jeu : le musée, le Pupitre de l'Avenir, le carnet.
// Par année ; à année égale, dans l'ordre où les œuvres sont écrites dans oeuvres.ts.
export const OEUVRES_DANS_L_ORDRE: Oeuvre[] = [...OEUVRES].sort((a, b) => a.annee - b.annee)

type VisiteurOuPersonne = Visiteur | null | undefined

export function rangDeLOeuvre(idOeuvre: string): number {
  return OEUVRES_DANS_L_ORDRE.findIndex((oeuvre) => oeuvre.id === idOeuvre)
}

function oeuvreAvant(idOeuvre: string): Oeuvre | undefined {
  const rang = rangDeLOeuvre(idOeuvre)
  return rang > 0 ? OEUVRES_DANS_L_ORDRE[rang - 1] : undefined
}

// Une œuvre est découverte quand son mini-jeu est réussi.
export function estDecouverte(visiteur: VisiteurOuPersonne, idOeuvre: string): boolean {
  return visiteur?.activitesReussies.includes(idOeuvre) ?? false
}

export function echecsAuMiniJeu(visiteur: VisiteurOuPersonne, idOeuvre: string): number {
  return visiteur?.echecsAuxMiniJeux?.[idOeuvre] ?? 0
}

// Les œuvres se débloquent une par une : la première dès l'arrivée, puis chacune quand la précédente est découverte.
export function estDebloquee(visiteur: VisiteurOuPersonne, idOeuvre: string): boolean {
  if (estDecouverte(visiteur, idOeuvre)) {
    return true
  }
  const precedente = oeuvreAvant(idOeuvre)
  return !precedente || estDecouverte(visiteur, precedente.id)
}

export function prochaineDecouverte(visiteur: VisiteurOuPersonne): Oeuvre | undefined {
  return OEUVRES_DANS_L_ORDRE.find((oeuvre) => !estDecouverte(visiteur, oeuvre.id))
}

export function nomDeLaSalle(oeuvre: Oeuvre): string {
  const salle = trouverSalle(oeuvre.salle)
  return salle ? `salle ${salle.numero}` : 'le musée'
}

// Le titre d'une œuvre, tel que le visiteur a le droit de le connaître.
export function designationDeLOeuvre(visiteur: VisiteurOuPersonne, oeuvre: Oeuvre): string {
  const devoilee = !oeuvre.voilee || (visiteur?.oeuvresDevoilees.includes(oeuvre.id) ?? false)
  return devoilee ? `« ${oeuvre.titre} »` : `l'œuvre voilée de ${oeuvre.annee}`
}

// Ce qu'il reste à découvrir avant de pouvoir ouvrir cette œuvre, ou null si elle est déjà accessible.
export function aDecouvrirAvant(visiteur: VisiteurOuPersonne, idOeuvre: string): string | null {
  const prochaine = prochaineDecouverte(visiteur)
  if (!prochaine || estDebloquee(visiteur, idOeuvre)) {
    return null
  }
  return `${designationDeLOeuvre(visiteur, prochaine)} (${nomDeLaSalle(prochaine)})`
}

export function raisonDuVerrou(visiteur: VisiteurOuPersonne, idOeuvre: string): string | null {
  const aDecouvrir = aDecouvrirAvant(visiteur, idOeuvre)
  return aDecouvrir ? `Cette œuvre n'est pas encore accessible. Découvrez d'abord ${aDecouvrir}.` : null
}
