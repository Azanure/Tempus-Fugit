import type { Express } from 'express'
import { INVENTIONS_DANS_L_ORDRE } from '../shared/avenir'
import { OEUVRES } from '../shared/oeuvres'
import { OEUVRES_DANS_L_ORDRE } from '../shared/progression'
import { retrouverOuCreerVisiteur } from './visiteurs'

function identifiantsSaufLeDernier(liste: { id: string }[]): string[] {
  return liste.slice(0, -1).map((element) => element.id)
}

// Seulement pendant le développement : de quoi tester la carte et les fins sans tout gagner.
export function brancherLesOutilsDeTest(app: Express) {
  // Toutes les œuvres dévoilées, toutes les activités réussies sauf la dernière.
  app.post('/api/test/presque-tout-decouvrir', (req, res) => {
    const visiteur = retrouverOuCreerVisiteur(req, res)
    visiteur.oeuvresDevoilees = OEUVRES.map((oeuvre) => oeuvre.id)
    visiteur.activitesReussies = identifiantsSaufLeDernier(OEUVRES_DANS_L_ORDRE)
    res.json(visiteur)
  })

  // De retour en 2026, toutes les inventions apparues sauf la dernière.
  app.post('/api/test/presque-tout-faire-apparaitre', (req, res) => {
    const visiteur = retrouverOuCreerVisiteur(req, res)
    visiteur.dansLePasse = true
    visiteur.inventionsSurLaCarte = identifiantsSaufLeDernier(INVENTIONS_DANS_L_ORDRE)
    res.json(visiteur)
  })
}
