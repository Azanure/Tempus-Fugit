import { type CSSProperties, useEffect, useId, useRef, useState } from 'react'
import { BILLETS_PAR_ACTIVITE_REUSSIE, BONUS_DE_SALLE_TERMINEE } from '../../../shared/regles'
import { useEtat } from '../etat'
import { billets } from './CocheAnimee'
import { MiniJeuDeLOeuvre } from './minijeux/MiniJeu'
import './activites.css'

export function ActiviteDeLOeuvre({ idOeuvre }: { idOeuvre: string }) {
  const oeuvres = useEtat((etat) => etat.oeuvres)
  const visiteur = useEtat((etat) => etat.visiteur)

  const [ouverte, setOuverte] = useState(false)
  const [dejaOuverte, setDejaOuverte] = useState(false)

  const blocRef = useRef<HTMLDivElement>(null)
  const idDuContenu = useId()

  useEffect(() => {
    if (ouverte) {
      blocRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    }
  }, [ouverte])

  const oeuvre = oeuvres.find((o) => o.id === idOeuvre)
  if (!oeuvre || oeuvre.cachee) {
    return null
  }

  const reussies = visiteur?.activitesReussies ?? []
  const dejaReussie = reussies.includes(idOeuvre)
  const oeuvresDeLaSalle = oeuvres.filter((o) => o.salle === oeuvre.salle)
  const reussiesDansLaSalle = oeuvresDeLaSalle.filter((o) => reussies.includes(o.id)).length

  function basculer() {
    setOuverte(!ouverte)
    setDejaOuverte(true)
  }

  const libelleDuBouton = dejaReussie
    ? 'Mini-jeu · déjà réussi'
    : `Mini-jeu · +${billets(BILLETS_PAR_ACTIVITE_REUSSIE)}`

  return (
    <div className="activite" ref={blocRef}>
      <button
        type="button"
        className="bouton activite-ouvrir"
        aria-expanded={ouverte}
        aria-controls={idDuContenu}
        onClick={basculer}
      >
        <span>{libelleDuBouton}</span>
        <span className="activite-signe" aria-hidden="true" />
      </button>

      <div id={idDuContenu} hidden={!ouverte} className="activite-contenu">
        <p className="remarque activite-etat">
          {dejaReussie
            ? 'Vous avez déjà réussi cette découverte. Vous pouvez rejouer, sans gagner de billet.'
            : `Réussissez pour gagner ${billets(BILLETS_PAR_ACTIVITE_REUSSIE)}. Vous pouvez réessayer autant de fois que nécessaire.`}
          <br />
          Dans cette salle : {reussiesDansLaSalle} / {oeuvresDeLaSalle.length} découvertes réussies.
          {reussiesDansLaSalle < oeuvresDeLaSalle.length &&
            ` Terminez-les toutes pour ${billets(BONUS_DE_SALLE_TERMINEE)} de bonus.`}
        </p>
        <span className="barre-progression activite-jauge" aria-hidden="true">
          <span
            className="barre-progression-remplie"
            style={{ '--part': reussiesDansLaSalle / oeuvresDeLaSalle.length } as CSSProperties}
          />
        </span>

        {dejaOuverte && <MiniJeuDeLOeuvre idOeuvre={idOeuvre} />}
      </div>
    </div>
  )
}
