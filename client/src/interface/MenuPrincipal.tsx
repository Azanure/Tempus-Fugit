import { type CSSProperties, type KeyboardEvent, useEffect, useRef, useState } from 'react'
import { aCommenceLaVisite, aVecu, FIN_DU_MONDE } from '../../../shared/recit'
import type { Visiteur } from '../../../shared/types'
import { entrerDansLeMusee, ouvrirLesReglages, useEtat } from '../etat'
import { commencerUneNouvellePartie } from '../partie'
import { useMouvementsReduits } from '../reglages'
import { ChoixDeMenu, ListeDesCommandes, useDialogueAuClavier } from './Menu'

const ANNEE_DE_DEPART = 2026
const ANNEE_D_ARRIVEE = 2046
const DELAI_AVANT_LE_DEFILEMENT = 1100
const DUREE_DU_DEFILEMENT = 1400

const MOTS_DU_TITRE = ['Tempus', 'Fugit']

function useAnneeQuiDefile(): number {
  const mouvementsReduits = useMouvementsReduits()
  const [annee, setAnnee] = useState(mouvementsReduits ? ANNEE_D_ARRIVEE : ANNEE_DE_DEPART)

  useEffect(() => {
    if (mouvementsReduits) {
      setAnnee(ANNEE_D_ARRIVEE)
      return
    }

    let image = 0
    let debut = 0

    function avancer(maintenant: number) {
      if (debut === 0) {
        debut = maintenant
      }
      const progression = Math.min((maintenant - debut) / DUREE_DU_DEFILEMENT, 1)
      const adoucie = 1 - Math.pow(1 - progression, 3)
      setAnnee(Math.round(ANNEE_DE_DEPART + (ANNEE_D_ARRIVEE - ANNEE_DE_DEPART) * adoucie))
      if (progression < 1) {
        image = requestAnimationFrame(avancer)
      }
    }

    const minuterie = window.setTimeout(() => {
      image = requestAnimationFrame(avancer)
    }, DELAI_AVANT_LE_DEFILEMENT)

    return () => {
      window.clearTimeout(minuterie)
      cancelAnimationFrame(image)
    }
  }, [mouvementsReduits])

  return annee
}

function TitreAnime({ id }: { id: string }) {
  return (
    <h1 id={id} className="titre-accueil">
      <span className="visuellement-cache">{MOTS_DU_TITRE.join(' ')}</span>
      <span aria-hidden="true">
        {MOTS_DU_TITRE.map((mot, numeroDuMot) => {
          const lettresAvant = MOTS_DU_TITRE.slice(0, numeroDuMot).join('').length

          return (
            <span key={mot} className={numeroDuMot === 1 ? 'titre-mot titre-mot-italique' : 'titre-mot'}>
              {[...mot].map((lettre, position) => (
                <span
                  key={position}
                  className="titre-lettre"
                  style={{ '--rang': lettresAvant + position } as CSSProperties}
                >
                  {lettre}
                </span>
              ))}
            </span>
          )
        })}
      </span>
    </h1>
  )
}

function texteDIntroduction(visiteur: Visiteur | null): string {
  if (aVecu(visiteur, FIN_DU_MONDE)) {
    return "Vous connaissez maintenant l'histoire du musée. Ses salles restent ouvertes, aussi longtemps que vous voudrez."
  }
  if (aCommenceLaVisite(visiteur)) {
    return 'Les salles vous attendent là où vous les avez laissées.'
  }
  return (
    'Vous arrivez en 2046. Posé sur la mer, un musée blanc raconte vingt ans de réussites humaines. ' +
    "Venez voir ce que l'humanité aura accompli."
  )
}

type ProprietesDeLaConfirmation = {
  confirmer: () => void
  annuler: () => void
}

function ConfirmationDeNouvellePartie({ confirmer, annuler }: ProprietesDeLaConfirmation) {
  const refBloc = useRef<HTMLDivElement>(null)

  useEffect(() => {
    refBloc.current?.querySelector<HTMLElement>('.choix-de-menu')?.focus()
  }, [])

  return (
    <div ref={refBloc} className="confirmation-de-menu" role="group" aria-labelledby="question-nouvelle-partie">
      <p id="question-nouvelle-partie" className="confirmation-question">
        Tout recommencer ?
      </p>
      <p className="confirmation-precision">Vos billets et vos découvertes seront effacés.</p>
      <ul className="liste-de-menu" aria-label="Confirmer la nouvelle partie">
        <ChoixDeMenu principal onClick={confirmer}>
          Oui, tout recommencer
        </ChoixDeMenu>
        <ChoixDeMenu raccourci="Échap" aria-keyshortcuts="Escape" onClick={annuler}>
          Annuler
        </ChoixDeMenu>
      </ul>
    </div>
  )
}

export function MenuPrincipal() {
  const visiteur = useEtat((etat) => etat.visiteur)
  const reglagesOuverts = useEtat((etat) => etat.reglagesOuverts)
  const [commandesVisibles, setCommandesVisibles] = useState(false)
  const [confirmationVisible, setConfirmationVisible] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)
  const annee = useAnneeQuiDefile()
  const { refDialogue, auFocus, auClavier } = useDialogueAuClavier(!reglagesOuverts)

  const partieEnCours = aCommenceLaVisite(visiteur)

  function recommencer() {
    setErreur(null)
    commencerUneNouvellePartie().catch(() => setErreur('Le musée ne répond pas. Réessayez dans un instant.'))
  }

  function demanderUneNouvellePartie() {
    if (partieEnCours) {
      setConfirmationVisible(true)
    } else {
      recommencer()
    }
  }

  function fermerLaConfirmation() {
    setConfirmationVisible(false)
    window.requestAnimationFrame(() => document.getElementById('choix-nouvelle-partie')?.focus())
  }

  function continuer() {
    if (partieEnCours) {
      entrerDansLeMusee()
    }
  }

  function auClavierDuMenu(evenement: KeyboardEvent<HTMLDivElement>) {
    if (confirmationVisible && evenement.key === 'Escape') {
      evenement.preventDefault()
      fermerLaConfirmation()
      return
    }
    auClavier(evenement)
  }

  return (
    <div
      ref={refDialogue}
      className={reglagesOuverts ? 'ecran-menu menu-principal menu-en-retrait' : 'ecran-menu menu-principal'}
      role="dialog"
      aria-modal="true"
      aria-labelledby="titre-du-musee"
      inert={reglagesOuverts}
      onFocus={auFocus}
      onKeyDown={auClavierDuMenu}
    >
      <div className="menu-principal-contenu">
        <p className="sur-titre">Musée des réussites de l'humanité</p>
        <TitreAnime id="titre-du-musee" />
        <p className="dates">
          <span className="visuellement-cache">
            {ANNEE_DE_DEPART} — {ANNEE_D_ARRIVEE}
          </span>
          <span aria-hidden="true">{ANNEE_DE_DEPART}</span>
          <span className="dates-trait" aria-hidden="true" />
          <span className={annee === ANNEE_D_ARRIVEE ? 'dates-arrivee' : undefined} aria-hidden="true">
            {annee}
          </span>
        </p>

        <p className="introduction">{texteDIntroduction(visiteur)}</p>

        {confirmationVisible ? (
          <ConfirmationDeNouvellePartie confirmer={recommencer} annuler={fermerLaConfirmation} />
        ) : (
          <ul className="liste-de-menu" aria-label="Menu principal">
            <ChoixDeMenu
              principal={partieEnCours}
              aria-disabled={!partieEnCours}
              onClick={continuer}
            >
              Continuer
              {!partieEnCours && <span className="choix-precision">Aucune visite à reprendre</span>}
            </ChoixDeMenu>
            <ChoixDeMenu id="choix-nouvelle-partie" principal={!partieEnCours} onClick={demanderUneNouvellePartie}>
              {partieEnCours ? 'Nouvelle partie' : 'Commencer la visite'}
            </ChoixDeMenu>
            <ChoixDeMenu onClick={ouvrirLesReglages}>Paramètres</ChoixDeMenu>
            <ChoixDeMenu
              aria-expanded={commandesVisibles}
              aria-controls="commandes-du-menu"
              onClick={() => setCommandesVisibles((visibles) => !visibles)}
            >
              Commandes
            </ChoixDeMenu>
          </ul>
        )}

        {erreur && <p className="erreur">{erreur}</p>}

        <ListeDesCommandes id="commandes-du-menu" cachees={!commandesVisibles || confirmationVisible} />
      </div>
    </div>
  )
}
