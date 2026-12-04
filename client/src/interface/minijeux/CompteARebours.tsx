import { type CSSProperties, useId, useReducer, useRef, useState } from 'react'
import {
  FLECHES,
  type DonneesCompteARebours,
  type Fleche,
  type ReponseAuControle,
  type ReponseCompteARebours,
} from '../../../../shared/miniJeux/compteARebours'
import { useMouvementsReduits } from '../../reglages'
import { touchesDuJeu, useBoucle, useFocusAuDemarrage } from './outils'
import type { PropsDuMiniJeu } from './types'
import './compteARebours.css'

type Phase = 'pause' | 'controle' | 'depart' | 'fini'

const SECONDES_ENTRE_DEUX_CONTROLES = 0.6
const SECONDES_DU_DEPART = 2

const SYMBOLES: Record<Fleche, string> = { gauche: '←', haut: '↑', bas: '↓', droite: '→' }
const NOMS: Record<Fleche, string> = { gauche: 'gauche', haut: 'haut', bas: 'bas', droite: 'droite' }

export function CompteARebours({ donnees, enPause, annoncer, terminer }: PropsDuMiniJeu<DonneesCompteARebours>) {
  const { controles, erreursPermises } = donnees

  const [phase, setPhase] = useState<Phase>('pause')
  const [rang, setRang] = useState(0)
  const [reponses, setReponses] = useState<ReponseAuControle[]>([])
  const [message, setMessage] = useState('Procédure de départ engagée.')
  const [, redessiner] = useReducer((image: number) => image + 1, 0)

  const minuteur = useRef(SECONDES_ENTRE_DEUX_CONTROLES)
  const ecoule = useRef(0)
  const zone = useFocusAuDemarrage<HTMLDivElement>()
  const idDeLAide = useId()
  const reduits = useMouvementsReduits()

  const controle = controles[Math.min(rang, controles.length - 1)]
  const ecarts = reponses.filter((reponse, numero) => reponse.fleche !== controles[numero].fleche).length

  function avancer(secondes: number) {
    minuteur.current -= secondes
    if (phase === 'controle') {
      ecoule.current += secondes
    }
    if (minuteur.current <= 0) {
      minuteur.current = Infinity
      if (phase === 'pause') {
        ouvrirLeControle()
      } else if (phase === 'controle') {
        repondre(null)
      } else if (phase === 'depart') {
        setPhase('fini')
        const reponse: ReponseCompteARebours = { reponses }
        terminer(reponse)
      }
    }
    redessiner()
  }

  useBoucle(avancer, !enPause && phase !== 'fini')

  function ouvrirLeControle() {
    ecoule.current = 0
    minuteur.current = controle.secondes
    setPhase('controle')
    annoncer(`T moins ${controles.length - rang}. ${controle.libelle} : flèche ${NOMS[controle.fleche]}.`)
  }

  function repondre(fleche: Fleche | null) {
    if (phase !== 'controle' || (enPause && fleche !== null)) {
      return
    }
    const delai = Math.round(Math.min(ecoule.current, controle.secondes) * 1000)
    const nouvelles = [...reponses, { fleche, delai }]
    let suite = donnees.messageJuste
    if (fleche === null) {
      suite = donnees.messageTempsEcoule
    } else if (fleche !== controle.fleche) {
      suite = donnees.messageErreur
    }
    const texte = `${controle.libelle} : ${suite}`
    setReponses(nouvelles)
    setMessage(texte)
    annoncer(texte)

    if (rang + 1 >= controles.length) {
      partir(nouvelles)
      return
    }
    setRang(rang + 1)
    minuteur.current = SECONDES_ENTRE_DEUX_CONTROLES
    setPhase('pause')
  }

  function partir(toutes: ReponseAuControle[]) {
    const ecartsFinaux = toutes.filter((reponse, numero) => reponse.fleche !== controles[numero].fleche).length
    const texte =
      ecartsFinaux <= erreursPermises
        ? 'Départ nominal. Bon voyage vers Nova !'
        : 'Départ reporté au prochain créneau. Tout reste sous contrôle.'
    setRang(controles.length)
    setMessage(texte)
    annoncer(texte)
    minuteur.current = SECONDES_DU_DEPART
    setPhase('depart')
  }

  const touches: Record<string, () => void> = {
    ArrowLeft: () => repondre('gauche'),
    ArrowUp: () => repondre('haut'),
    ArrowDown: () => repondre('bas'),
    ArrowRight: () => repondre('droite'),
  }

  const tempsRestant = phase === 'controle' ? Math.max(minuteur.current, 0) : 0
  const exact = tempsRestant / controle.secondes
  const partDuTemps = reduits ? Math.ceil(exact * 4) / 4 : exact
  const decollage = phase === 'depart' || phase === 'fini'
  const reussiteDuDepart = ecarts <= erreursPermises

  function classeDuControle(numero: number): string {
    if (numero < reponses.length) {
      return reponses[numero].fleche === controles[numero].fleche ? 'compte-controle vert' : 'compte-controle ecart'
    }
    return numero === rang ? 'compte-controle en-cours' : 'compte-controle'
  }

  return (
    <div
      ref={zone}
      className="minijeu-zone compte"
      tabIndex={0}
      aria-describedby={idDeLAide}
      onKeyDown={touchesDuJeu(touches)}
    >
      <div className="minijeu-tableau">
        <span>
          Contrôle {Math.min(rang + 1, controles.length)} / {controles.length}
        </span>
        <span className={ecarts > erreursPermises ? 'compte-ecarts trop' : 'compte-ecarts'}>
          Écarts : {ecarts} / {erreursPermises} tolérés
        </span>
      </div>

      <div className="compte-table">
        <svg className="compte-fusee" viewBox="0 0 90 220" aria-hidden="true">
          <line className="compte-tour" x1={14} y1={40} x2={14} y2={204} />
          <line className="compte-tour" x1={14} y1={80} x2={30} y2={80} />
          <line className="compte-tour" x1={14} y1={130} x2={30} y2={130} />
          <rect className="compte-pas-de-tir" x={4} y={204} width={82} height={10} />
          <g className={decollage && reussiteDuDepart ? 'compte-vaisseau parti' : 'compte-vaisseau'}>
            {decollage && reussiteDuDepart && <path className="compte-flamme" d="M 46 192 L 54 218 L 62 192 Z" />}
            <path className="compte-coque" d="M 54 40 C 66 58 68 80 68 100 L 68 182 L 40 182 L 40 100 C 40 80 42 58 54 40 Z" />
            <circle className="compte-hublot" cx={54} cy={96} r={6} />
            <path className="compte-aileron" d="M 40 160 L 30 192 L 40 186 Z" />
            <path className="compte-aileron" d="M 68 160 L 78 192 L 68 186 Z" />
            <rect className="compte-tuyere" x={46} y={182} width={16} height={10} />
          </g>
        </svg>

        <div className="compte-centre">
          <p className="compte-t">{decollage ? 'Départ' : `T − ${controles.length - rang}`}</p>
          {phase === 'controle' ? (
            <>
              <p className="compte-libelle">{controle.libelle}</p>
              <p className="compte-fleche" aria-hidden="true">
                <kbd>{SYMBOLES[controle.fleche]}</kbd>
              </p>
            </>
          ) : (
            <p className="compte-libelle attente">{decollage ? '' : 'Contrôle suivant…'}</p>
          )}
          <span className="barre-progression compte-temps" aria-hidden="true">
            <span className="compte-temps-restant" style={{ '--part': partDuTemps } as CSSProperties} />
          </span>
        </div>

        <ol className="compte-liste">
          {controles.map((autre, numero) => (
            <li key={autre.libelle} className={classeDuControle(numero)}>
              <span className="compte-marque" aria-hidden="true" />
              {autre.libelle}
            </li>
          ))}
        </ol>
      </div>

      <p className="minijeu-message">{message}</p>

      <div className="minijeu-commandes">
        <div className="compte-pave">
          {FLECHES.map((fleche) => (
            <button
              key={fleche}
              type="button"
              className="bouton compte-touche"
              aria-label={`Flèche ${NOMS[fleche]}`}
              aria-disabled={phase !== 'controle'}
              onClick={() => repondre(fleche)}
            >
              {SYMBOLES[fleche]}
            </button>
          ))}
        </div>
        <p id={idDeLAide} className="minijeu-aide">
          Les flèches du clavier, ou un clic sur la flèche demandée, avant la fin du créneau.
        </p>
      </div>
    </div>
  )
}
