import { Router } from 'express'
import type { NextFunction, Request, Response } from 'express'
import { routesArchive } from './archive'
import { routesAvenir } from './avenir'
import { routesBoutique } from './boutique'
import { lancerLaRoue, lireMise, lirePari } from './casino'
import { routesMiniJeux } from './miniJeux/routes'
import { routesVingtAns } from './vingtAns'
import {
  ErreurDeVisite,
  commencerUneNouvellePartie,
  demanderDesBilletsAuGardien,
  devoilerOeuvre,
  noterUnMomentDuRecit,
  oeuvresVuesPar,
  retenirLeVisiteur,
  retrouverOuCreerVisiteur,
  retrouverVisiteur,
  vueDeLOeuvre,
} from './visiteurs'
import { donnerUnCoupDeCoeur } from './coeurs'
import { restaurerVisiteur } from './sauvegarde'
import { trouverOeuvre } from '../shared/oeuvres'
import { MISE_MAXIMUM, MISE_MINIMUM } from '../shared/regles'
import type { ReponseDuGardien } from '../shared/types'

export const routesApi = Router()

routesApi.get('/visiteur', (req, res) => {
  const visiteur = retrouverOuCreerVisiteur(req, res)
  res.json(visiteur)
})

routesApi.post('/visiteur/reprendre', (req, res) => {
  let visiteur = retrouverVisiteur(req)
  if (!visiteur) {
    visiteur = restaurerVisiteur(req.body?.sauvegarde)
    retenirLeVisiteur(res, visiteur)
  }
  res.json(visiteur)
})

routesApi.post('/visiteur/nouvelle-partie', (req, res) => {
  res.json(commencerUneNouvellePartie(res))
})

routesApi.post('/recit/:moment', (req, res) => {
  const visiteur = retrouverOuCreerVisiteur(req, res)
  noterUnMomentDuRecit(visiteur, req.params.moment)
  res.json(visiteur)
})

routesApi.get('/oeuvres', (req, res) => {
  const visiteur = retrouverVisiteur(req)
  res.json(oeuvresVuesPar(visiteur))
})

routesApi.post('/oeuvres/:id/devoiler', (req, res) => {
  const visiteur = retrouverOuCreerVisiteur(req, res)
  const oeuvre = devoilerOeuvre(visiteur, req.params.id)
  res.json({ oeuvre, visiteur })
})

routesApi.post('/oeuvres/:id/coeur', (req, res) => {
  const visiteur = retrouverOuCreerVisiteur(req, res)
  donnerUnCoupDeCoeur(visiteur, req.params.id, req.ip ?? 'inconnue')
  res.json(vueDeLOeuvre(trouverOeuvre(req.params.id)!, visiteur))
})

routesApi.post('/gardien/billets', (req, res) => {
  const visiteur = retrouverOuCreerVisiteur(req, res)
  const { donne, message } = demanderDesBilletsAuGardien(visiteur)
  const reponse: ReponseDuGardien = { donne, message, visiteur }
  res.json(reponse)
})

routesApi.post('/casino', (req, res) => {
  const visiteur = retrouverOuCreerVisiteur(req, res)
  const pari = lirePari(req.body?.pari)
  const mise = lireMise(req.body?.mise)

  if (pari === null) {
    throw new ErreurDeVisite('Pari invalide : choisis rouge, noir, ou un numéro de case.')
  }
  if (mise === null) {
    throw new ErreurDeVisite(`La mise doit être comprise entre ${MISE_MINIMUM} et ${MISE_MAXIMUM} billets.`)
  }

  res.json(lancerLaRoue(visiteur, pari, mise))
})

routesApi.use(routesAvenir)
routesApi.use(routesArchive)
routesApi.use(routesVingtAns)
routesApi.use(routesMiniJeux)
routesApi.use(routesBoutique)

routesApi.use((req, res) => {
  res.status(404).json({ erreur: 'Adresse inconnue.' })
})

routesApi.use((erreur: Error, req: Request, res: Response, next: NextFunction) => {
  if (erreur instanceof ErreurDeVisite) {
    res.status(400).json({ erreur: erreur.message })
    return
  }
  next(erreur)
})
