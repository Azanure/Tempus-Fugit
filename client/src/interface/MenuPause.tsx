import { type KeyboardEvent, useEffect, useRef, useState } from 'react'
import { entrerDansLeMusee, ouvrirLesReglages, revenirAuMenuPrincipal, useEtat } from '../etat'
import { CONSEILS, useTutoriel } from '../tutoriel'
import { ChoixDeMenu, ListeDesCommandes, useDialogueAuClavier } from './Menu'
import { situationActuelle } from './Tutoriel'

function reprendreAvecLesConseils() {
  useTutoriel.getState().recommencer()
  entrerDansLeMusee()
}

function GuideDeLaVisite({ fermer }: { fermer: () => void }) {
  const refBloc = useRef<HTMLDivElement>(null)
  const situation = situationActuelle()

  useEffect(() => {
    refBloc.current?.querySelector<HTMLElement>('button')?.focus()
  }, [])

  return (
    <div ref={refBloc} className="guide-de-la-visite">
      <button className="bouton bouton-discret bouton-retour" aria-keyshortcuts="Escape" onClick={fermer}>
        <span className="bouton-retour-fleche" aria-hidden="true">
          ←
        </span>
        Retour
        <kbd aria-hidden="true">Échap</kbd>
      </button>

      <p className="sur-titre">Tutoriel</p>
      <h2 id="titre-du-guide">Guide de la visite</h2>

      <dl className="guide-conseils">
        {CONSEILS.map((conseil) => (
          <div key={conseil.id} className="guide-conseil">
            <dt>{conseil.theme}</dt>
            <dd>{conseil.texte(situation)}</dd>
          </div>
        ))}
      </dl>

      <ul className="liste-de-menu" aria-label="Après le guide">
        <ChoixDeMenu principal onClick={reprendreAvecLesConseils}>
          Reprendre, avec les conseils
        </ChoixDeMenu>
      </ul>
    </div>
  )
}

export function MenuPause() {
  const reglagesOuverts = useEtat((etat) => etat.reglagesOuverts)
  const [guideOuvert, setGuideOuvert] = useState(false)
  const { refDialogue, auFocus, auClavier } = useDialogueAuClavier(!reglagesOuverts)

  function fermerLeGuide() {
    setGuideOuvert(false)
    window.requestAnimationFrame(() => document.getElementById('choix-revoir-le-tutoriel')?.focus())
  }

  // Échap ferme d'abord le guide, sans reprendre la visite.
  function auClavierDeLaPause(evenement: KeyboardEvent<HTMLDivElement>) {
    if (guideOuvert && evenement.key === 'Escape') {
      evenement.stopPropagation()
      fermerLeGuide()
      return
    }
    auClavier(evenement)
  }

  return (
    <div
      ref={refDialogue}
      className={reglagesOuverts ? 'ecran-menu menu-pause menu-en-retrait' : 'ecran-menu menu-pause'}
      role="dialog"
      aria-modal="true"
      aria-labelledby={guideOuvert ? 'titre-du-guide' : 'titre-de-la-pause'}
      inert={reglagesOuverts}
      onFocus={auFocus}
      onKeyDown={auClavierDeLaPause}
    >
      <div className={guideOuvert ? 'carte-menu carte-du-guide' : 'carte-menu'}>
        {guideOuvert ? (
          <GuideDeLaVisite fermer={fermerLeGuide} />
        ) : (
          <>
            <p id="titre-de-la-pause" className="sur-titre">
              Visite en pause
            </p>
            <h2>Ô temps, suspends ton vol</h2>

            <ul className="liste-de-menu" aria-label="Menu de pause">
              <ChoixDeMenu principal raccourci="Échap" aria-keyshortcuts="Escape" onClick={entrerDansLeMusee}>
                Reprendre
              </ChoixDeMenu>
              <ChoixDeMenu onClick={ouvrirLesReglages}>Paramètres</ChoixDeMenu>
              <ChoixDeMenu id="choix-revoir-le-tutoriel" onClick={() => setGuideOuvert(true)}>
                Revoir le tutoriel
              </ChoixDeMenu>
              <ChoixDeMenu onClick={revenirAuMenuPrincipal}>Menu principal</ChoixDeMenu>
            </ul>

            <ListeDesCommandes compactes />
          </>
        )}
      </div>
    </div>
  )
}
