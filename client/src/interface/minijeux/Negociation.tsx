import { type CSSProperties, useEffect, useId, useRef, useState } from 'react'
import {
  SATISFACTION_MAXIMALE,
  appliquerUneProposition,
  satisfactionsDeDepart,
  type DonneesNegociation,
  type Proposition,
  type ReponseNegociation,
} from '../../../../shared/miniJeux/negociation'
import { touchesDuJeu, useBoucle, useFocusAuDemarrage } from './outils'
import type { PropsDuMiniJeu } from './types'
import './negociation.css'

type Phase = 'seance' | 'signature' | 'fini'

const SECONDES_AVANT_LA_SIGNATURE = 1.8

function enSigne(effet: number): string {
  if (effet > 0) {
    return `+${effet}`
  }
  return effet < 0 ? `−${-effet}` : '0'
}

function enPourcentage(valeur: number): string {
  return `${(valeur / SATISFACTION_MAXIMALE) * 100}%`
}

export function Negociation({ donnees, enPause, annoncer, terminer }: PropsDuMiniJeu<DonneesNegociation>) {
  const { delegations, seances, seuil } = donnees

  const [rangDeLaSeance, setRangDeLaSeance] = useState(0)
  const [satisfactions, setSatisfactions] = useState(() => satisfactionsDeDepart(delegations))
  const [choix, setChoix] = useState<string[]>([])
  const [apercu, setApercu] = useState<Proposition | null>(null)
  const [phase, setPhase] = useState<Phase>('seance')
  const [message, setMessage] = useState('')

  const attente = useRef(SECONDES_AVANT_LA_SIGNATURE)
  const boutons = useRef<(HTMLButtonElement | null)[]>([])
  const zone = useFocusAuDemarrage<HTMLDivElement>()
  const idDeLAide = useId()

  const seance = seances[Math.min(rangDeLaSeance, seances.length - 1)]
  const apresLApercu = apercu ? appliquerUneProposition(satisfactions, apercu) : satisfactions

  useEffect(() => {
    if (phase === 'seance') {
      annoncer(`Séance ${rangDeLaSeance + 1} sur ${seances.length} : ${seance.sujet}. Trois propositions.`)
    }
  }, [rangDeLaSeance])

  function avancer(secondes: number) {
    attente.current -= secondes
    if (attente.current <= 0) {
      attente.current = Infinity
      setPhase('fini')
      const reponse: ReponseNegociation = { choix }
      terminer(reponse)
    }
  }

  useBoucle(avancer, !enPause && phase === 'signature')

  function decrireLesSatisfactions(valeurs: number[]): string {
    return delegations.map((delegation, rang) => `${delegation.nom} ${valeurs[rang]}`).join(', ')
  }

  function decrireLesEffets(proposition: Proposition): string {
    return delegations.map((delegation, rang) => `${delegation.nom} ${enSigne(proposition.effets[rang])}`).join(', ')
  }

  function retenir(proposition: Proposition) {
    if (phase !== 'seance' || enPause) {
      return
    }
    const nouvelles = appliquerUneProposition(satisfactions, proposition)
    const nouveauxChoix = [...choix, proposition.id]
    setSatisfactions(nouvelles)
    setChoix(nouveauxChoix)
    setApercu(null)

    const texte = `Retenu : ${proposition.texte}. ${decrireLesSatisfactions(nouvelles)}.`
    setMessage(`Retenu : ${proposition.texte}.`)
    annoncer(texte)

    if (nouveauxChoix.length >= seances.length) {
      setPhase('signature')
      setMessage('Le texte est soumis à la signature…')
      return
    }
    setRangDeLaSeance(rangDeLaSeance + 1)
    zone.current?.focus({ preventScroll: true })
  }

  function deplacerLeFocus(sens: number) {
    const actif = boutons.current.findIndex((bouton) => bouton === document.activeElement)
    const nombre = seance.propositions.length
    const suivant = actif < 0 ? (sens > 0 ? 0 : nombre - 1) : (actif + sens + nombre) % nombre
    boutons.current[suivant]?.focus()
  }

  function retenirLeNumero(numero: number) {
    const proposition = seance.propositions[numero]
    if (proposition) {
      retenir(proposition)
    }
  }

  function classeDeLEffet(effet: number): string {
    if (effet > 0) {
      return 'negociation-effet gain'
    }
    return effet < 0 ? 'negociation-effet perte' : 'negociation-effet'
  }

  function dessinerUneJauge(rang: number) {
    const actuelle = satisfactions[rang]
    const future = apresLApercu[rang]
    const signe = future >= seuil
    const bas = Math.min(actuelle, future)
    const ecart = Math.abs(future - actuelle)
    const delegation = delegations[rang]
    return (
      <li key={delegation.id} className={signe ? 'negociation-delegation signe' : 'negociation-delegation'}>
        <span className="negociation-nom">{delegation.nom}</span>
        <span className="negociation-jauge" aria-hidden="true">
          <span className="negociation-rempli" style={{ width: enPourcentage(bas) }} />
          {ecart > 0 && (
            <span
              className={future > actuelle ? 'negociation-variation gain' : 'negociation-variation perte'}
              style={{ left: enPourcentage(bas), width: enPourcentage(ecart) }}
            />
          )}
          <span className="negociation-seuil" style={{ '--seuil': enPourcentage(seuil) } as CSSProperties} />
        </span>
        <span className="negociation-valeur">
          {future !== actuelle && <span className="negociation-avant">{actuelle} → </span>}
          {future}
          <span className="negociation-marque" aria-hidden="true">
            {signe ? ' ✓' : ''}
          </span>
        </span>
      </li>
    )
  }

  return (
    <div
      ref={zone}
      className="minijeu-zone negociation"
      tabIndex={0}
      aria-describedby={idDeLAide}
      onKeyDown={touchesDuJeu({
        ArrowDown: () => deplacerLeFocus(1),
        ArrowUp: () => deplacerLeFocus(-1),
        '1': () => retenirLeNumero(0),
        '2': () => retenirLeNumero(1),
        '3': () => retenirLeNumero(2),
      })}
    >
      <div className="minijeu-tableau">
        <span>
          Séance {Math.min(rangDeLaSeance + 1, seances.length)} / {seances.length} · {seance.sujet}
        </span>
        <span>Seuil de signature : {seuil}</span>
      </div>

      <ul className="negociation-delegations" aria-label={`Satisfaction : ${decrireLesSatisfactions(satisfactions)}`}>
        {delegations.map((_, rang) => dessinerUneJauge(rang))}
      </ul>

      {phase === 'seance' && (
        <ol key={rangDeLaSeance} className="negociation-propositions">
          {seance.propositions.map((proposition, numero) => (
            <li key={proposition.id}>
              <button
                ref={(bouton) => {
                  boutons.current[numero] = bouton
                }}
                type="button"
                className="negociation-proposition"
                aria-disabled={enPause}
                aria-label={`${numero + 1}. ${proposition.texte}. ${decrireLesEffets(proposition)}.`}
                onClick={() => retenir(proposition)}
                onFocus={() => setApercu(proposition)}
                onBlur={() => setApercu(null)}
                onPointerEnter={() => setApercu(proposition)}
                onPointerLeave={() => setApercu(null)}
              >
                <kbd>{numero + 1}</kbd>
                <span className="negociation-texte">{proposition.texte}</span>
                <span className="negociation-effets">
                  {proposition.effets.map((effet, rang) => (
                    <span key={rang} className={classeDeLEffet(effet)}>
                      {delegations[rang].nomCourt} {enSigne(effet)}
                    </span>
                  ))}
                </span>
              </button>
            </li>
          ))}
        </ol>
      )}

      <p className="minijeu-message">{message}</p>

      <p id={idDeLAide} className="minijeu-aide">
        Survolez ou parcourez avec <kbd>↑</kbd> <kbd>↓</kbd> pour voir l'effet ; un clic, <kbd>Entrée</kbd> ou{' '}
        <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> pour retenir.
      </p>
    </div>
  )
}
