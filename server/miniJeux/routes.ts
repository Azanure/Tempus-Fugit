import { randomUUID } from 'node:crypto'
import { Router } from 'express'
import { moteurDeLOeuvre } from '../../shared/miniJeux'
import type { PartieMiniJeu, PresentationMiniJeu, ResultatMiniJeu } from '../../shared/miniJeux/types'
import { echecsAuMiniJeu } from '../../shared/progression'
import { BILLETS_PAR_ACTIVITE_REUSSIE, ECHECS_AVANT_DE_POUVOIR_PASSER } from '../../shared/regles'
import type { Visiteur } from '../../shared/types'
import { oeuvreDevoileePour, passerUneDecouverte, recompenserUneReussite } from '../recompenses'
import { ErreurDeVisite, retrouverOuCreerVisiteur } from '../visiteurs'
import { MINI_JEUX } from './index'
import type { PartieEnCours } from './types'

export const routesMiniJeux = Router()

const DUREE_DE_VIE_D_UNE_PARTIE = 60 * 60 * 1000

const parties = new Map<string, PartieEnCours>()

function miniJeuDeLOeuvre(visiteur: Visiteur, idOeuvre: string) {
  oeuvreDevoileePour(visiteur, idOeuvre)
  const moteur = moteurDeLOeuvre(idOeuvre)
  if (!moteur) {
    throw new ErreurDeVisite("Cette œuvre n'a pas encore de mini-jeu.")
  }
  return { moteur, miniJeu: MINI_JEUX[moteur] }
}

// Un visiteur ne joue qu'une partie à la fois : en lancer une abandonne la précédente.
function oublierLesPartiesDe(visiteur: Visiteur) {
  const limite = Date.now() - DUREE_DE_VIE_D_UNE_PARTIE
  for (const [id, partie] of parties) {
    if (partie.codeDuVisiteur === visiteur.code || partie.debut < limite) {
      parties.delete(id)
    }
  }
}

function partieDuVisiteur(visiteur: Visiteur, idPartie: string): PartieEnCours {
  const partie = parties.get(idPartie)
  if (!partie || partie.codeDuVisiteur !== visiteur.code) {
    throw new ErreurDeVisite("Cette partie n'existe plus. Relancez le jeu.")
  }
  return partie
}

routesMiniJeux.get('/minijeux/:idOeuvre', (req, res) => {
  const visiteur = retrouverOuCreerVisiteur(req, res)
  const idOeuvre = req.params.idOeuvre
  const { moteur, miniJeu } = miniJeuDeLOeuvre(visiteur, idOeuvre)

  const presentation: PresentationMiniJeu = {
    idOeuvre,
    moteur,
    titre: miniJeu.textes.titre,
    consigne: miniJeu.textes.consigne,
    billetsAGagner: BILLETS_PAR_ACTIVITE_REUSSIE,
    dejaReussie: visiteur.activitesReussies.includes(idOeuvre),
  }
  res.json(presentation)
})

routesMiniJeux.post('/minijeux/:idOeuvre/parties', (req, res) => {
  const visiteur = retrouverOuCreerVisiteur(req, res)
  const idOeuvre = req.params.idOeuvre
  const { moteur, miniJeu } = miniJeuDeLOeuvre(visiteur, idOeuvre)

  oublierLesPartiesDe(visiteur)
  const { donnees, secret } = miniJeu.commencer()
  const partie: PartieEnCours = {
    id: randomUUID(),
    idOeuvre,
    codeDuVisiteur: visiteur.code,
    moteur,
    secret,
    debut: Date.now(),
  }
  parties.set(partie.id, partie)

  const reponse: PartieMiniJeu = { idPartie: partie.id, idOeuvre, moteur, donnees }
  res.json(reponse)
})

routesMiniJeux.post('/minijeux/parties/:idPartie/coups', (req, res) => {
  const visiteur = retrouverOuCreerVisiteur(req, res)
  const partie = partieDuVisiteur(visiteur, req.params.idPartie)
  const miniJeu = MINI_JEUX[partie.moteur]
  if (!miniJeu.jouerUnCoup) {
    throw new ErreurDeVisite('Ce jeu ne se joue pas coup par coup.')
  }
  res.json(miniJeu.jouerUnCoup(partie, req.body?.coup))
})

routesMiniJeux.post('/minijeux/parties/:idPartie/fin', (req, res) => {
  const visiteur = retrouverOuCreerVisiteur(req, res)
  const partie = partieDuVisiteur(visiteur, req.params.idPartie)
  parties.delete(partie.id)

  const miniJeu = MINI_JEUX[partie.moteur]
  const verification = miniJeu.verifier(partie, req.body?.reponse)
  const recompense = verification.reussi
    ? recompenserUneReussite(visiteur, partie.idOeuvre)
    : { billetsGagnes: 0, bonusDeSalle: 0 }

  if (!verification.reussi) {
    visiteur.echecsAuxMiniJeux[partie.idOeuvre] = echecsAuMiniJeu(visiteur, partie.idOeuvre) + 1
  }

  const resultat: ResultatMiniJeu = {
    ...verification,
    lignes: verification.lignes ?? [],
    explication: miniJeu.textes.explication,
    ...recompense,
    visiteur,
  }
  res.json(resultat)
})

routesMiniJeux.post('/minijeux/:idOeuvre/passer', (req, res) => {
  const visiteur = retrouverOuCreerVisiteur(req, res)
  const idOeuvre = req.params.idOeuvre
  miniJeuDeLOeuvre(visiteur, idOeuvre)

  if (visiteur.activitesReussies.includes(idOeuvre)) {
    throw new ErreurDeVisite('Ce mini-jeu est déjà réussi.')
  }
  if (echecsAuMiniJeu(visiteur, idOeuvre) < ECHECS_AVANT_DE_POUVOIR_PASSER) {
    throw new ErreurDeVisite(
      `On ne peut passer un mini-jeu qu'après ${ECHECS_AVANT_DE_POUVOIR_PASSER} essais ratés.`,
    )
  }

  oublierLesPartiesDe(visiteur)
  passerUneDecouverte(visiteur, idOeuvre)
  res.json(visiteur)
})
