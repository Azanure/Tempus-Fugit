import type { Visiteur } from '../../shared/types'
import { api, appeler } from './api'
import { entrerDansLeMusee, useEtat } from './etat'
import { NIVEAU_DE_L_EAU, POINT_REGARDE_AU_DEPART, POSITION_DE_DEPART } from './monde/agencement'
import { tempsDuMonde, useCinematique, useFin } from './monde/temps'
import { useTutoriel } from './tutoriel'

function remettreLeMondeAuPresent() {
  useFin.getState().definirEtape('aucune')
  useCinematique.getState().terminer()
  tempsDuMonde.niveauDeLEau = NIVEAU_DE_L_EAU
  tempsDuMonde.fonteDesGlaciers = 1
}

// Le serveur donne un nouveau code visiteur : billets, œuvres, tables de jeu et fiches lues repartent de zéro.
export async function commencerUneNouvellePartie() {
  const visiteur = await appeler<Visiteur>('/visiteur/nouvelle-partie', 'POST')
  const oeuvres = await api.oeuvres()

  remettreLeMondeAuPresent()
  useTutoriel.getState().recommencer()
  useEtat.setState({
    visiteur,
    oeuvres,
    panneau: null,
    cible: null,
    tirage: null,
    teleportation: {
      position: [POSITION_DE_DEPART[0], POSITION_DE_DEPART[2]],
      regard: [POINT_REGARDE_AU_DEPART[0], POINT_REGARDE_AU_DEPART[2]],
    },
  })
  entrerDansLeMusee()
}
