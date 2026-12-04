import { Suspense, useEffect, useId, useRef, useState, useSyncExternalStore } from 'react'
import type { PartieMiniJeu, PresentationMiniJeu, ResultatMiniJeu } from '../../../../shared/miniJeux/types'
import { echecsAuMiniJeu } from '../../../../shared/progression'
import { ECHECS_AVANT_DE_POUVOIR_PASSER } from '../../../../shared/regles'
import type { Visiteur } from '../../../../shared/types'
import { appeler } from '../../api'
import { useEtat } from '../../etat'
import { CocheAnimee, billets } from '../CocheAnimee'
import { COMPOSANTS_DES_MINI_JEUX } from './registre'
import './minijeux.css'

function suivreLOnglet(prevenir: () => void) {
  document.addEventListener('visibilitychange', prevenir)
  return () => document.removeEventListener('visibilitychange', prevenir)
}

function ongletCache() {
  return document.hidden
}

function useEnPause(): boolean {
  const ecran = useEtat((etat) => etat.ecran)
  const cache = useSyncExternalStore(suivreLOnglet, ongletCache)
  return ecran !== 'visite' || cache
}

function messageDuResultat(resultat: ResultatMiniJeu): string {
  if (resultat.reussi && resultat.billetsGagnes > 0) {
    return `Bravo ! +${billets(resultat.billetsGagnes)}`
  }
  if (resultat.reussi) {
    return 'Bravo ! Déjà réussi : pas de nouveau billet cette fois.'
  }
  return "Pas cette fois. Lisez ce qu'il faut retenir, puis réessayez."
}

export function MiniJeuDeLOeuvre({ idOeuvre }: { idOeuvre: string }) {
  const [presentation, setPresentation] = useState<PresentationMiniJeu | null>(null)
  const [partie, setPartie] = useState<PartieMiniJeu | null>(null)
  const [resultat, setResultat] = useState<ResultatMiniJeu | null>(null)
  const [enCours, setEnCours] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)
  const [annonce, setAnnonce] = useState('')
  const [passe, setPasse] = useState(false)
  const enPause = useEnPause()
  const idDuTitre = useId()
  const dejaReussi = useEtat((etat) => etat.visiteur?.activitesReussies.includes(idOeuvre) ?? false)
  const echecs = useEtat((etat) => echecsAuMiniJeu(etat.visiteur, idOeuvre))

  useEffect(() => {
    appeler<PresentationMiniJeu>(`/minijeux/${idOeuvre}`)
      .then((nouvellePresentation) => {
        COMPOSANTS_DES_MINI_JEUX[nouvellePresentation.moteur].precharger()
        setPresentation(nouvellePresentation)
      })
      .catch((probleme: Error) => setErreur(probleme.message))
  }, [idOeuvre])

  async function jouer() {
    setEnCours(true)
    setErreur(null)
    try {
      const nouvellePartie = await appeler<PartieMiniJeu>(`/minijeux/${idOeuvre}/parties`, 'POST')
      setResultat(null)
      setPartie(nouvellePartie)
      setAnnonce('La partie commence.')
    } catch (probleme) {
      setErreur((probleme as Error).message)
    } finally {
      setEnCours(false)
    }
  }

  async function jouerUnCoup<Reponse>(coup: unknown): Promise<Reponse> {
    try {
      return await appeler<Reponse>(`/minijeux/parties/${partie?.idPartie}/coups`, 'POST', { coup })
    } catch (probleme) {
      setErreur((probleme as Error).message)
      setPartie(null)
      throw probleme
    }
  }

  async function terminer(reponse: unknown) {
    setEnCours(true)
    try {
      const nouveauResultat = await appeler<ResultatMiniJeu>(`/minijeux/parties/${partie?.idPartie}/fin`, 'POST', {
        reponse,
      })
      useEtat.getState().definirVisiteur(nouveauResultat.visiteur)
      setResultat(nouveauResultat)
      setAnnonce(`${messageDuResultat(nouveauResultat)} ${nouveauResultat.bilan}`)
    } catch (probleme) {
      setErreur((probleme as Error).message)
    } finally {
      setPartie(null)
      setEnCours(false)
    }
  }

  async function passer() {
    setEnCours(true)
    setErreur(null)
    try {
      const visiteurApres = await appeler<Visiteur>(`/minijeux/${idOeuvre}/passer`, 'POST')
      useEtat.getState().definirVisiteur(visiteurApres)
      setPartie(null)
      setResultat(null)
      setPasse(true)
      setAnnonce("Mini-jeu passé. L'œuvre suivante est ouverte.")
    } catch (probleme) {
      setErreur((probleme as Error).message)
    } finally {
      setEnCours(false)
    }
  }

  if (!presentation) {
    return erreur ? (
      <p className="erreur" role="alert">
        {erreur}
      </p>
    ) : (
      <p className="remarque">Chargement du jeu…</p>
    )
  }

  const Jeu = COMPOSANTS_DES_MINI_JEUX[presentation.moteur].Composant

  return (
    <section className="minijeu" aria-labelledby={idDuTitre}>
      <h3 id={idDuTitre} className="minijeu-titre">
        {presentation.titre}
      </h3>

      {!partie && !resultat && (
        <div className="apparait">
          <p className="texte minijeu-consigne">{presentation.consigne}</p>
          <button type="button" className="bouton bouton-principal" onClick={jouer} disabled={enCours}>
            Jouer
          </button>
        </div>
      )}

      {partie && (
        <Suspense fallback={<p className="remarque">Chargement du jeu…</p>}>
          <Jeu
            key={partie.idPartie}
            donnees={partie.donnees}
            enPause={enPause}
            annoncer={setAnnonce}
            jouerUnCoup={jouerUnCoup}
            terminer={terminer}
          />
        </Suspense>
      )}

      {resultat && <ResultatDuMiniJeu resultat={resultat} rejouer={jouer} enCours={enCours} />}

      {passe && <p className="minijeu-passe">Mini-jeu passé : l'œuvre suivante est ouverte.</p>}
      {!dejaReussi && <BoutonPourPasser echecs={echecs} enCours={enCours} passer={passer} />}

      <p className="visuellement-cache" aria-live="polite">
        {annonce}
      </p>
      {erreur && (
        <p className="erreur" role="alert">
          {erreur}
        </p>
      )}
    </section>
  )
}

type PropsDuBoutonPourPasser = {
  echecs: number
  enCours: boolean
  passer: () => void
}

// Toujours visible, mais grisé tant que le visiteur n'a pas assez essayé.
function BoutonPourPasser({ echecs, enCours, passer }: PropsDuBoutonPourPasser) {
  const possible = echecs >= ECHECS_AVANT_DE_POUVOIR_PASSER
  const idDeLAide = useId()

  return (
    <div className="minijeu-passer">
      <button
        type="button"
        className="bouton"
        onClick={passer}
        disabled={!possible || enCours}
        aria-describedby={idDeLAide}
      >
        Passer ce mini-jeu
      </button>
      <span id={idDeLAide} className="minijeu-passer-aide">
        {possible
          ? "L'œuvre suivante s'ouvrira, sans billet gagné."
          : `Possible après ${ECHECS_AVANT_DE_POUVOIR_PASSER} essais ratés (${echecs} / ${ECHECS_AVANT_DE_POUVOIR_PASSER}).`}
      </span>
    </div>
  )
}

type PropsDuResultat = {
  resultat: ResultatMiniJeu
  rejouer: () => void
  enCours: boolean
}

function ResultatDuMiniJeu({ resultat, rejouer, enCours }: PropsDuResultat) {
  const titreRef = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    titreRef.current?.focus({ preventScroll: true })
  }, [])

  return (
    <div className="minijeu-resultat">
      <div className={resultat.reussi ? 'activite-verdict-final reussi' : 'activite-verdict-final'}>
        {resultat.reussi && <CocheAnimee />}
        <p ref={titreRef} tabIndex={-1} className={resultat.reussi ? 'gagne' : 'perdu secoue'}>
          {messageDuResultat(resultat)}
        </p>
        {resultat.bonusDeSalle > 0 && (
          <p className="gagne activite-bonus pastille pastille-verte">
            Salle terminée ! +{billets(resultat.bonusDeSalle)} de bonus
          </p>
        )}
      </div>

      {resultat.lignes.length === 0 && <p className="minijeu-bilan">{resultat.bilan}</p>}

      {resultat.lignes.length > 0 && (
        <details className="panneau-repli minijeu-detail">
          <summary>
            <span className="minijeu-bilan">{resultat.bilan}</span>
            <span className="minijeu-detail-ouvrir">Détail</span>
          </summary>
          <ol className="minijeu-lignes">
            {resultat.lignes.map((ligne, rang) => (
              <li key={rang} className={ligne.juste ? 'juste' : 'faux'}>
                <span className="minijeu-ligne-verdict" aria-hidden="true">
                  {ligne.juste ? '✓' : '✗'}
                </span>
                <span className="visuellement-cache">{ligne.juste ? 'Juste :' : 'Erreur :'}</span> {ligne.texte}
                {ligne.explication && !ligne.juste && (
                  <span className="minijeu-ligne-explication"> {ligne.explication}</span>
                )}
              </li>
            ))}
          </ol>
        </details>
      )}

      <div className="minijeu-a-retenir">
        <p className="etiquette">À retenir</p>
        <p>{resultat.explication}</p>
      </div>

      <button type="button" className="bouton bouton-principal" onClick={rejouer} disabled={enCours}>
        {resultat.reussi ? 'Rejouer' : 'Réessayer'}
      </button>
    </div>
  )
}
