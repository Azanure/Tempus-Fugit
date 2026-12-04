import { useState } from 'react'
import {
  anneeSurLaCarte,
  INVENTIONS_DANS_L_ORDRE,
  inventionADecouvrirDAbord,
  prixDeLInvention,
  prochaineInvention,
  toutesLesInventionsSontApparues,
} from '../../../shared/avenir'
import type { Visiteur } from '../../../shared/types'
import { appeler } from '../api'
import { useEtat } from '../etat'
import { lancerLaFinale } from '../finale'
import { useCinematique, useFin } from '../monde/temps'
import './avenir.css'
import { Panneau } from './Panneau'

export function PanneauAvenir() {
  const visiteur = useEtat((etat) => etat.visiteur)
  const oeuvres = useEtat((etat) => etat.oeuvres)
  const etape = useFin((fin) => fin.etape)
  const inventionFilmee = useCinematique((cinematique) => cinematique.invention)

  const [erreur, setErreur] = useState<string | null>(null)
  const [enCours, setEnCours] = useState(false)

  // Pendant la fin, la cinématique et son texte prennent toute la place (interface/Finale.tsx).
  if (!visiteur || etape !== 'aucune') {
    return null
  }

  async function demander(chemin: string, avantLaMiseAJour?: (reponse: Visiteur) => void) {
    setEnCours(true)
    setErreur(null)
    try {
      const reponse = await appeler<Visiteur>(chemin, 'POST')
      avantLaMiseAJour?.(reponse)
      useEtat.getState().definirVisiteur(reponse)
      return reponse
    } catch (probleme) {
      setErreur((probleme as Error).message)
      return null
    } finally {
      setEnCours(false)
    }
  }

  async function faireApparaitre() {
    const dejaApparues = visiteur?.inventionsSurLaCarte ?? []

    // La caméra part filmer la nouvelle invention, sauf la dernière : elle a sa propre fin.
    const reponse = await demander('/avenir/invention', (nouveauVisiteur) => {
      const apparue = nouveauVisiteur.inventionsSurLaCarte.find((id) => !dejaApparues.includes(id))
      if (apparue && !toutesLesInventionsSontApparues(nouveauVisiteur)) {
        useCinematique.getState().lancer(apparue)
      }
    })
    if (reponse && toutesLesInventionsSontApparues(reponse)) {
      lancerLaFinale().catch((probleme) => setErreur((probleme as Error).message))
    }
  }

  if (inventionFilmee) {
    const filmee = INVENTIONS_DANS_L_ORDRE.find((candidate) => candidate.id === inventionFilmee)
    const voileeAussi = oeuvres.find((oeuvre) => oeuvre.id === inventionFilmee)?.cachee
    return (
      <div className="avenir-legende" role="status">
        {filmee && (
          <>
            <span className="sur-titre">{filmee.annee}</span> {voileeAussi ? 'Invention voilée' : filmee.titre}
          </>
        )}
      </div>
    )
  }

  const nombreApparues = visiteur.inventionsSurLaCarte.length
  const total = INVENTIONS_DANS_L_ORDRE.length

  if (!visiteur.dansLePasse) {
    const fini = toutesLesInventionsSontApparues(visiteur)

    return (
      <Panneau cote>
        <p className="sur-titre">Casino</p>
        <h2>Le Pupitre de l'Avenir</h2>
        <p className="texte">
          {fini
            ? "Tu as déjà joué l'avenir jusqu'au bout. Tu veux revoir le monde d'avant ?"
            : "Tu veux voir comment on en est arrivés là ? Je peux rembobiner le monde jusqu'en 2026. " +
              'Ensuite, chaque invention que tu feras apparaître te coûtera des billets… et un peu de mer.'}
        </p>
        {nombreApparues > 0 && !fini && (
          <p className="remarque">
            {nombreApparues} / {total} inventions déjà apparues. Tu reprendras en {anneeSurLaCarte(visiteur)}.
          </p>
        )}

        <button className="bouton bouton-principal" onClick={() => demander('/avenir/rembobiner')} disabled={enCours}>
          {nombreApparues > 0 && !fini ? 'Reprendre le voyage' : 'Rembobiner jusqu’en 2026'}
        </button>
        {erreur && <p className="erreur">{erreur}</p>}
      </Panneau>
    )
  }

  const invention = prochaineInvention(visiteur)
  const aDecouvrir = invention ? inventionADecouvrirDAbord(visiteur, invention) : null
  const prix = invention ? prixDeLInvention(invention) : 0
  const assezDeBillets = visiteur.billets >= prix

  return (
    <Panneau cote>
      <p className="sur-titre">Le Pupitre de l'Avenir</p>
      <h2>Nous sommes en {anneeSurLaCarte(visiteur)}</h2>

      <div className="avenir-progression" aria-label={`${nombreApparues} inventions sur ${total}`}>
        <div className="avenir-progression-barre" style={{ width: `${(nombreApparues / total) * 100}%` }} />
      </div>
      <p className="remarque">
        {nombreApparues} / {total} inventions. À chaque invention, les glaciers fondent et la mer monte un peu.
      </p>

      {invention && (
        <div className="avenir-carte">
          <p className="sur-titre">Prochaine invention · {invention.annee}</p>
          <h3>{aDecouvrir ? 'Invention à découvrir' : invention.titre}</h3>
          {aDecouvrir ? (
            <p className="texte">
              Le temps ne va pas plus loin que les découvertes du musée. {aDecouvrir}
            </p>
          ) : (
            <p className="texte">{invention.resume}</p>
          )}
          <button
            className="bouton bouton-principal"
            onClick={faireApparaitre}
            disabled={enCours || !!aDecouvrir || !assezDeBillets}
          >
            Faire apparaître ({prix} billet{prix > 1 ? 's' : ''})
          </button>
          {!aDecouvrir && !assezDeBillets && (
            <p className="remarque">
              Pas assez de billets. Les tables du casino en rapportent, et le gardien en redonne à qui n'en a plus.
            </p>
          )}
        </div>
      )}

      <p className="remarque">Regarde par les baies du hall : les inventions apparaissent à l'est.</p>

      <button className="bouton bouton-discret" onClick={() => demander('/avenir/present')} disabled={enCours}>
        Revenir au présent
      </button>
      {erreur && <p className="erreur">{erreur}</p>}
    </Panneau>
  )
}
