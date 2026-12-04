import { OEUVRES, trouverOeuvre } from '../shared/oeuvres'
import { raisonDuVerrou } from '../shared/progression'
import { BILLETS_PAR_ACTIVITE_REUSSIE, BONUS_DE_SALLE_TERMINEE } from '../shared/regles'
import type { Oeuvre, Visiteur } from '../shared/types'
import { ErreurDeVisite } from './visiteurs'

export type Recompense = {
  billetsGagnes: number
  bonusDeSalle: number
}

// Une œuvre dont le visiteur peut faire le mini-jeu : elle existe, elle est débloquée et n'est plus voilée pour lui.
export function oeuvreDevoileePour(visiteur: Visiteur, idOeuvre: string): Oeuvre {
  const oeuvre = trouverOeuvre(idOeuvre)
  if (!oeuvre) {
    throw new ErreurDeVisite("Cette œuvre n'existe pas.")
  }

  const verrou = raisonDuVerrou(visiteur, oeuvre.id)
  if (verrou) {
    throw new ErreurDeVisite(verrou)
  }

  if (oeuvre.voilee && !visiteur.oeuvresDevoilees.includes(oeuvre.id)) {
    throw new ErreurDeVisite("Cette œuvre est encore voilée. Dévoilez-la d'abord pour découvrir son mini-jeu.")
  }
  return oeuvre
}

function salleTerminee(idSalle: string, visiteur: Visiteur): boolean {
  return OEUVRES.filter((oeuvre) => oeuvre.salle === idSalle).every((oeuvre) =>
    visiteur.activitesReussies.includes(oeuvre.id),
  )
}

// Un mini-jeu passé compte comme découvert, pour ouvrir l'œuvre suivante, mais ne rapporte rien.
export function passerUneDecouverte(visiteur: Visiteur, idOeuvre: string) {
  if (!visiteur.activitesReussies.includes(idOeuvre)) {
    visiteur.activitesReussies.push(idOeuvre)
  }
}

// Seule la première réussite d'une œuvre rapporte des billets.
export function recompenserUneReussite(visiteur: Visiteur, idOeuvre: string): Recompense {
  if (visiteur.activitesReussies.includes(idOeuvre)) {
    return { billetsGagnes: 0, bonusDeSalle: 0 }
  }

  visiteur.activitesReussies.push(idOeuvre)
  const billetsGagnes = BILLETS_PAR_ACTIVITE_REUSSIE

  let bonusDeSalle = 0
  const oeuvre = trouverOeuvre(idOeuvre)
  if (oeuvre && salleTerminee(oeuvre.salle, visiteur)) {
    bonusDeSalle = BONUS_DE_SALLE_TERMINEE
  }

  visiteur.billets += billetsGagnes + bonusDeSalle
  return { billetsGagnes, bonusDeSalle }
}
