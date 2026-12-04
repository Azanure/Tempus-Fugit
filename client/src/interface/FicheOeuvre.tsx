import { useState } from 'react'
import { aDecouvrirAvant } from '../../../shared/progression'
import { PRIX_DEVOILEMENT } from '../../../shared/regles'
import { trouverSalle } from '../../../shared/salles'
import type { OeuvreVue } from '../../../shared/types'
import { api } from '../api'
import { useEtat } from '../etat'
import { ActiviteDeLOeuvre } from './Activite'
import { Panneau } from './Panneau'

export function FicheOeuvre({ idOeuvre }: { idOeuvre: string }) {
  const oeuvre = useEtat((etat) => etat.oeuvres.find((o) => o.id === idOeuvre))
  const visiteur = useEtat((etat) => etat.visiteur)
  const remplacerOeuvre = useEtat((etat) => etat.remplacerOeuvre)
  const definirVisiteur = useEtat((etat) => etat.definirVisiteur)

  const [erreur, setErreur] = useState<string | null>(null)
  const [enCours, setEnCours] = useState(false)

  if (!oeuvre) {
    return null
  }

  const salle = trouverSalle(oeuvre.salle)
  const nomDeLaSalle = salle ? `Salle ${salle.numero} · ${salle.nom}` : ''

  async function devoiler() {
    setEnCours(true)
    setErreur(null)
    try {
      const reponse = await api.devoiler(idOeuvre)
      remplacerOeuvre(reponse.oeuvre)
      definirVisiteur(reponse.visiteur)
    } catch (probleme) {
      setErreur((probleme as Error).message)
    } finally {
      setEnCours(false)
    }
  }

  const aDecouvrir = aDecouvrirAvant(visiteur, idOeuvre)
  if (aDecouvrir) {
    return <FicheVerrouillee annee={oeuvre.annee} nomDeLaSalle={nomDeLaSalle} aDecouvrir={aDecouvrir} />
  }

  if (oeuvre.cachee || !oeuvre.details) {
    const assezDeBillets = (visiteur?.billets ?? 0) >= PRIX_DEVOILEMENT

    return (
      <Panneau>
        <p className="sur-titre">{nomDeLaSalle}</p>
        <h2>Œuvre voilée</h2>
        <div className="fiche-voile" aria-hidden="true">
          <span className="fiche-voile-annee">{oeuvre.annee}</span>
        </div>
        <p className="texte">
          Une étoffe blanche recouvre l'œuvre. La fiche ne donne qu'une année : {oeuvre.annee}.
        </p>

        <button className="bouton bouton-principal" onClick={devoiler} disabled={!assezDeBillets || enCours}>
          Dévoiler l'œuvre ({PRIX_DEVOILEMENT} billet)
        </button>

        {!assezDeBillets && (
          <p className="remarque">
            Vous n'avez plus de billet. Le gardien, à l'accueil, pourra peut-être vous aider.
          </p>
        )}
        {erreur && <p className="erreur">{erreur}</p>}
      </Panneau>
    )
  }

  const details = oeuvre.details

  return (
    <Panneau>
      <div className="fiche">
        <div className="panneau-colonne fiche-texte">
          <p className="sur-titre">
            {nomDeLaSalle} · {oeuvre.annee}
          </p>
          <h2>{details.titre}</h2>
          <p className="resume">{details.resume}</p>
          <p className="texte fiche-histoire">{details.histoire}</p>
          {details.lieu && (
            <p className="lieu">
              <span className="lieu-etiquette">Lieu</span> {details.lieu}
            </p>
          )}
          <CoupDeCoeur oeuvre={oeuvre} />
        </div>
        <ActiviteDeLOeuvre key={idOeuvre} idOeuvre={idOeuvre} />
      </div>
    </Panneau>
  )
}

// Les coups de cœur sont partagés par tous les visiteurs, y compris ceux du terminal et du serveur MCP.
function CoupDeCoeur({ oeuvre }: { oeuvre: OeuvreVue }) {
  const decouverte = useEtat((etat) => etat.visiteur?.activitesReussies.includes(oeuvre.id) ?? false)
  const remplacerOeuvre = useEtat((etat) => etat.remplacerOeuvre)
  const [erreur, setErreur] = useState<string | null>(null)
  const [enCours, setEnCours] = useState(false)

  async function donner() {
    setEnCours(true)
    setErreur(null)
    try {
      remplacerOeuvre(await api.donnerUnCoupDeCoeur(oeuvre.id))
    } catch (probleme) {
      setErreur((probleme as Error).message)
    } finally {
      setEnCours(false)
    }
  }

  const nombre = `${oeuvre.coeurs} coup${oeuvre.coeurs > 1 ? 's' : ''} de cœur du public`

  return (
    <div className="fiche-coeurs">
      <p className="fiche-coeurs-nombre">
        <span aria-hidden="true">♥ </span>
        {nombre}
      </p>
      {oeuvre.coeurDonne && <p className="remarque">Vous lui avez donné le vôtre.</p>}
      {!oeuvre.coeurDonne && decouverte && (
        <button className="bouton" onClick={donner} disabled={enCours}>
          Donner mon coup de cœur
        </button>
      )}
      {!oeuvre.coeurDonne && !decouverte && (
        <p className="remarque">Découvrez-la d'abord, par son mini-jeu, pour lui donner votre coup de cœur.</p>
      )}
      {erreur && <p className="erreur">{erreur}</p>}
    </div>
  )
}

type ProprietesDeLaFicheVerrouillee = {
  annee: number
  nomDeLaSalle: string
  aDecouvrir: string
}

function FicheVerrouillee({ annee, nomDeLaSalle, aDecouvrir }: ProprietesDeLaFicheVerrouillee) {
  return (
    <Panneau>
      <p className="sur-titre">{nomDeLaSalle}</p>
      <h2>À découvrir</h2>
      <div className="fiche-voile" aria-hidden="true">
        <span className="fiche-voile-annee">{annee}</span>
      </div>
      <p className="texte">
        Cette œuvre attend encore derrière son rideau. Les découvertes se font dans l'ordre des années.
      </p>
      <p className="texte">
        Découvrez d'abord <strong>{aDecouvrir}</strong>.
      </p>
    </Panneau>
  )
}
