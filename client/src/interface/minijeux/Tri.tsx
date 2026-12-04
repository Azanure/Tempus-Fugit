import { type CSSProperties, useEffect, useId, useReducer, useRef, useState } from 'react'
import type { CoteDeTri, DonneesTri, ReponseAuCoupTri } from '../../../../shared/miniJeux/tri'
import { useMouvementsReduits } from '../../reglages'
import { touchesDuJeu, useBoucle, useFocusAuDemarrage } from './outils'
import type { PropsDuMiniJeu } from './types'
import './tri.css'

type Phase = 'choix' | 'attente' | 'verdict' | 'fini'

type Verdict = ReponseAuCoupTri & {
  cote: CoteDeTri | null
}

const SECONDES_APRES_UNE_BONNE_REPONSE = 1.2
const SECONDES_APRES_UNE_ERREUR = 3.5

export function Tri({ donnees, enPause, annoncer, jouerUnCoup, terminer }: PropsDuMiniJeu<DonneesTri>) {
  const { cartes, secondesParCarte, erreursPermises } = donnees

  const [rang, setRang] = useState(0)
  const [phase, setPhase] = useState<Phase>('choix')
  const [verdict, setVerdict] = useState<Verdict | null>(null)
  const [erreurs, setErreurs] = useState(0)
  const [, redessiner] = useReducer((image: number) => image + 1, 0)

  const minuteur = useRef(secondesParCarte)
  const zone = useFocusAuDemarrage<HTMLDivElement>()
  const idDeLAide = useId()
  const reduits = useMouvementsReduits()

  const texte = cartes[rang]

  useEffect(() => {
    annoncer(`Carte ${rang + 1} sur ${cartes.length} : ${texte}`)
  }, [rang])

  function avancer(secondes: number) {
    minuteur.current -= secondes
    if (minuteur.current <= 0) {
      minuteur.current = Infinity
      if (phase === 'choix') {
        ranger(null)
      } else {
        carteSuivante()
      }
    }
    redessiner()
  }

  useBoucle(avancer, !enPause && (phase === 'choix' || phase === 'verdict'))

  function libelle(cote: CoteDeTri): string {
    return cote === 'gauche' ? donnees.gauche : donnees.droite
  }

  function messageDuVerdict(nouveau: Verdict): string {
    if (nouveau.juste) {
      return 'Juste.'
    }
    const debut = nouveau.cote === null ? 'Temps écoulé.' : 'Erreur.'
    return `${debut} Bonne réponse : ${libelle(nouveau.bonCote)}. ${nouveau.explication}`
  }

  async function ranger(cote: CoteDeTri | null) {
    if (phase !== 'choix' || (enPause && cote !== null)) {
      return
    }
    setPhase('attente')
    minuteur.current = Infinity
    zone.current?.focus({ preventScroll: true })
    // En cas d'erreur, le cadre arrête la partie et affiche le problème.
    const reponse = await jouerUnCoup<ReponseAuCoupTri>({ position: rang, cote }).catch(() => null)
    if (!reponse) {
      return
    }
    const nouveau = { ...reponse, cote }
    setVerdict(nouveau)
    if (!reponse.juste) {
      setErreurs((nombre) => nombre + 1)
    }
    annoncer(messageDuVerdict(nouveau))
    minuteur.current = reponse.juste ? SECONDES_APRES_UNE_BONNE_REPONSE : SECONDES_APRES_UNE_ERREUR
    setPhase('verdict')
  }

  function carteSuivante() {
    if (phase !== 'verdict') {
      return
    }
    if (rang + 1 >= cartes.length) {
      setPhase('fini')
      terminer({})
      return
    }
    minuteur.current = secondesParCarte
    setVerdict(null)
    setRang(rang + 1)
    setPhase('choix')
  }

  const tempsRestant = phase === 'choix' ? Math.max(minuteur.current, 0) : 0
  const partDuTemps = reduits ? Math.ceil(tempsRestant) / secondesParCarte : tempsRestant / secondesParCarte

  let classeDeLaCarte = 'carte tri-carte'
  if (verdict) {
    classeDeLaCarte += verdict.juste ? ' juste' : ' faux'
    classeDeLaCarte += verdict.cote ? ` vers-${verdict.cote}` : ''
  }

  return (
    <div
      ref={zone}
      className="minijeu-zone tri"
      tabIndex={0}
      aria-describedby={idDeLAide}
      onKeyDown={touchesDuJeu({
        ArrowLeft: () => ranger('gauche'),
        ArrowRight: () => ranger('droite'),
        Enter: carteSuivante,
        ' ': carteSuivante,
      })}
    >
      <div className="minijeu-tableau">
        <span>
          Carte {rang + 1} / {cartes.length}
        </span>
        <span className={erreurs > erreursPermises ? 'tri-erreurs trop' : 'tri-erreurs'}>
          Erreurs : {erreurs} / {erreursPermises} permise{erreursPermises > 1 ? 's' : ''}
        </span>
      </div>

      <div className="tri-table">
        <button
          type="button"
          className="tri-cote tri-gauche"
          aria-disabled={phase !== 'choix'}
          onClick={() => ranger('gauche')}
        >
          <kbd aria-hidden="true">←</kbd>
          {donnees.gauche}
        </button>

        <div className="tri-pile">
          <div key={rang} className={classeDeLaCarte}>
            <p className="tri-texte">{texte}</p>
            {verdict && (
              <p className="tri-verdict" aria-hidden="true">
                {verdict.juste ? '✓ Juste' : `✗ ${libelle(verdict.bonCote)}`}
                {!verdict.juste && <span className="tri-explication">{verdict.explication}</span>}
              </p>
            )}
          </div>
          <span className="barre-progression tri-temps" aria-hidden="true">
            <span className="tri-temps-restant" style={{ '--part': partDuTemps } as CSSProperties} />
          </span>
        </div>

        <button
          type="button"
          className="tri-cote tri-droite"
          aria-disabled={phase !== 'choix'}
          onClick={() => ranger('droite')}
        >
          <kbd aria-hidden="true">→</kbd>
          {donnees.droite}
        </button>
      </div>

      <p id={idDeLAide} className="minijeu-aide">
        <kbd>←</kbd> {donnees.gauche} · <kbd>→</kbd> {donnees.droite}
        {phase === 'verdict' && (
          <>
            {' '}
            · <kbd>Entrée</kbd> carte suivante
          </>
        )}
      </p>
    </div>
  )
}
