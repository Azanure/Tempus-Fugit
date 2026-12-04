import { fermerLesReglages } from '../etat'
import { useDialogueAuClavier } from './Menu'
import { Reglages } from './Reglages'

export function EcranReglages() {
  const { refDialogue, auFocus, auClavier } = useDialogueAuClavier(true)

  return (
    <div
      ref={refDialogue}
      className="ecran-menu ecran-reglages"
      role="dialog"
      aria-modal="true"
      aria-labelledby="titre-des-reglages"
      onFocus={auFocus}
      onKeyDown={auClavier}
    >
      <div className="carte-menu carte-reglages">
        <button
          className="bouton bouton-discret bouton-retour"
          aria-keyshortcuts="Escape"
          onClick={fermerLesReglages}
        >
          <span className="bouton-retour-fleche" aria-hidden="true">
            ←
          </span>
          Retour
          <kbd aria-hidden="true">Échap</kbd>
        </button>

        <p className="sur-titre">Tempus Fugit</p>
        <h2 id="titre-des-reglages">Paramètres</h2>

        <Reglages />
      </div>
    </div>
  )
}
