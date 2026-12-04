import { useEffect } from 'react'
import { FIN_DU_MUSEE as TEXTE } from '../../../shared/fins'
import { FIN_DU_MUSEE } from '../../../shared/recit'
import { fermerLePanneau, useEtat } from '../etat'
import { POSITIONS_DES_JEUX } from '../monde/agencement'
import { noterLeMoment } from '../recit'
import { useDialogueAuClavier } from './Menu'
import './fins.css'

const DISTANCE_AU_PUPITRE = 2.4

function allerAuPupitre() {
  const [x, , z] = POSITIONS_DES_JEUX.avenir
  useEtat.getState().demanderTeleportation({
    position: [x - DISTANCE_AU_PUPITRE, z],
    regard: [x, z],
  })
  fermerLePanneau()
}

// Une fusée quitte la Terre pour une planète lointaine, entre les étoiles.
function CielDuDepart() {
  return (
    <svg className="ciel-du-depart" viewBox="0 0 400 170" aria-hidden="true">
      <circle className="etoile" cx="40" cy="30" r="1.4" />
      <circle className="etoile" cx="120" cy="18" r="1" />
      <circle className="etoile" cx="210" cy="40" r="1.2" />
      <circle className="etoile" cx="300" cy="22" r="1" />
      <circle className="etoile" cx="360" cy="70" r="1.4" />
      <circle className="etoile" cx="250" cy="120" r="1" />
      <circle className="planete-de-depart" cx="60" cy="210" r="90" />
      <circle className="planete-d-arrivee" cx="350" cy="40" r="14" />
      <path className="trajectoire" d="M 110 124 Q 210 10 336 46" />
      <circle className="convoi" r="3" />
    </svg>
  )
}

export function FinDuMusee() {
  const { refDialogue, auFocus, auClavier } = useDialogueAuClavier(true)

  useEffect(() => {
    noterLeMoment(FIN_DU_MUSEE).catch(() => {})
  }, [])

  return (
    <div
      ref={refDialogue}
      className="ecran-de-fin fin-du-musee"
      role="dialog"
      aria-modal="true"
      aria-labelledby="titre-fin-du-musee"
      onFocus={auFocus}
      onKeyDown={auClavier}
    >
      <div className="fin-contenu">
        <CielDuDepart />
        <p className="sur-titre">{TEXTE.surTitre}</p>
        <h2 id="titre-fin-du-musee">{TEXTE.titre}</h2>
        {TEXTE.paragraphes.map((paragraphe) => (
          <p key={paragraphe} className="fin-paragraphe">
            {paragraphe}
          </p>
        ))}
        <p className="fin-suite">{TEXTE.suite}</p>

        <div className="fin-actions">
          <button className="bouton bouton-principal" onClick={allerAuPupitre}>
            Continuer vers le Pupitre
          </button>
          <button className="bouton bouton-discret" onClick={fermerLePanneau}>
            Rester dans le musée <kbd>Échap</kbd>
          </button>
        </div>
      </div>
    </div>
  )
}
