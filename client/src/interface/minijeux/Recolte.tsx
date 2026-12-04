import { type CSSProperties, type PointerEvent, useId, useReducer, useRef, useState } from 'react'
import {
  avancerDUnPas,
  etatDeDepart,
  partieFinie,
  sontOpposes,
  type Accident,
  type Cap,
  type Case,
  type DonneesRecolte,
  type EtatDeLaRecolte,
  type ReponseRecolte,
  type Virage,
} from '../../../../shared/miniJeux/recolte'
import { useMouvementsReduits } from '../../reglages'
import { touchesDuJeu, useBoucle, useFocusAuDemarrage } from './outils'
import type { PropsDuMiniJeu } from './types'
import './recolte.css'

type Phase = 'attente' | 'jeu' | 'fini'

const COTE = 27
const VITESSE_SI_MOUVEMENTS_REDUITS = 0.7
const VIRAGES_EN_ATTENTE = 2

const ANGLES: Record<Cap, number> = { droite: 0, bas: 90, gauche: 180, haut: 270 }

const MESSAGES_D_ACCIDENT: Record<Accident, string> = {
  bord: 'Le bateau a quitté le champ de cordes.',
  dechet: 'Le bateau a heurté un déchet de plastique.',
  ligne: 'Le bateau a coupé sa propre ligne de bouées.',
}

const FLECHES: { cap: Cap; symbole: string; libelle: string }[] = [
  { cap: 'gauche', symbole: '←', libelle: 'Vers la gauche' },
  { cap: 'haut', symbole: '↑', libelle: 'Vers le haut' },
  { cap: 'bas', symbole: '↓', libelle: 'Vers le bas' },
  { cap: 'droite', symbole: '→', libelle: 'Vers la droite' },
]

function centreDe(position: Case) {
  return { x: position.x * COTE + COTE / 2, y: position.y * COTE + COTE / 2 }
}

function enMinutes(secondes: number): string {
  const entieres = Math.ceil(secondes)
  return `${Math.floor(entieres / 60)}:${String(entieres % 60).padStart(2, '0')}`
}

function Algue({ position }: { position: Case }) {
  const { x, y } = centreDe(position)
  return (
    <g className="recolte-algue" transform={`translate(${x} ${y})`}>
      <path d="M 0 9 C -2 3 -8 0 -6 -8" />
      <path d="M 0 9 C 1 2 3 -4 1 -10" />
      <path d="M 0 9 C 3 4 8 2 7 -6" />
    </g>
  )
}

function Dechet({ position, rang }: { position: Case; rang: number }) {
  const { x, y } = centreDe(position)
  return (
    <g className="recolte-dechet" transform={`translate(${x} ${y}) rotate(${(rang * 47) % 180})`}>
      <rect x={-8} y={-4} width={13} height={8} rx={3} />
      <rect x={5} y={-2} width={4} height={4} rx={1} />
    </g>
  )
}

export function Recolte({ donnees, enPause, annoncer, terminer }: PropsDuMiniJeu<DonneesRecolte>) {
  const { colonnes, lignes, objectif, secondesParPas, pasMaximum } = donnees

  const [phase, setPhase] = useState<Phase>('attente')
  const [message, setMessage] = useState('Appuyez sur une flèche pour larguer les amarres.')
  const [, redessiner] = useReducer((image: number) => image + 1, 0)

  const etat = useRef<EtatDeLaRecolte>(etatDeDepart(donnees))
  const pas = useRef(0)
  const virages = useRef<Virage[]>([])
  const capsDemandes = useRef<Cap[]>([])
  const tempsDuPas = useRef(0)
  const termine = useRef(false)
  const zone = useFocusAuDemarrage<HTMLDivElement>()
  const idDeLAide = useId()
  const reduits = useMouvementsReduits()

  function avancer(secondes: number) {
    const dureeDuPas = secondesParPas / (reduits ? VITESSE_SI_MOUVEMENTS_REDUITS : 1)
    tempsDuPas.current += secondes
    if (tempsDuPas.current >= dureeDuPas) {
      tempsDuPas.current -= dureeDuPas
      faireUnPas()
    }
    redessiner()
  }

  useBoucle(avancer, !enPause && phase === 'jeu')

  function faireUnPas() {
    if (termine.current) {
      return
    }
    const avant = etat.current
    const demande = capsDemandes.current.shift()
    let cap = avant.cap
    if (demande && demande !== avant.cap && !sontOpposes(demande, avant.cap)) {
      cap = demande
      virages.current.push({ pas: pas.current, cap })
    }

    etat.current = avancerDUnPas(avant, donnees, cap)
    pas.current++

    if (etat.current.recoltees > avant.recoltees) {
      const texte = `Algues récoltées : ${etat.current.recoltees} sur ${objectif}.`
      setMessage(texte)
      annoncer(texte)
    }
    if (partieFinie(etat.current, donnees, pas.current)) {
      finir()
    }
  }

  function finir() {
    termine.current = true
    const { accident, recoltees } = etat.current
    let texte = 'La journée de récolte est finie.'
    if (accident) {
      texte = MESSAGES_D_ACCIDENT[accident]
    } else if (recoltees >= objectif) {
      texte = 'Toute la récolte est à bord !'
    }
    setMessage(texte)
    annoncer(texte)
    setPhase('fini')
    const reponse: ReponseRecolte = { virages: virages.current, pas: pas.current }
    terminer(reponse)
  }

  function demander(cap: Cap) {
    if (enPause || phase === 'fini') {
      return
    }
    if (phase === 'attente') {
      setPhase('jeu')
      setMessage('')
      annoncer('Le bateau part.')
    }
    const file = capsDemandes.current
    const dernier = file[file.length - 1] ?? etat.current.cap
    if (cap !== dernier && !sontOpposes(cap, dernier) && file.length < VIRAGES_EN_ATTENTE) {
      file.push(cap)
    }
  }

  function tournerVersLePoint(evenement: PointerEvent<SVGSVGElement>) {
    const cadre = evenement.currentTarget.getBoundingClientRect()
    const x = ((evenement.clientX - cadre.left) / cadre.width) * colonnes * COTE
    const y = ((evenement.clientY - cadre.top) / cadre.height) * lignes * COTE
    const tete = centreDe(etat.current.bateau[0])
    const horizontal = etat.current.cap === 'gauche' || etat.current.cap === 'droite'
    if (horizontal) {
      demander(y < tete.y ? 'haut' : 'bas')
    } else {
      demander(x < tete.x ? 'gauche' : 'droite')
    }
  }

  const { bateau, cap, algue, recoltees, accident } = etat.current
  const tete = centreDe(bateau[0])
  const bouees = bateau.slice(1).map(centreDe)
  const cordage = [tete, ...bouees].map((point) => `${point.x},${point.y}`).join(' ')
  const secondesRestantes = (pasMaximum - pas.current) * secondesParPas
  const partDuTemps = 1 - pas.current / pasMaximum

  return (
    <div
      ref={zone}
      className="minijeu-zone recolte"
      tabIndex={0}
      aria-describedby={idDeLAide}
      onKeyDown={touchesDuJeu({
        ArrowLeft: () => demander('gauche'),
        ArrowRight: () => demander('droite'),
        ArrowUp: () => demander('haut'),
        ArrowDown: () => demander('bas'),
      })}
    >
      <div className="minijeu-tableau">
        <span>
          Algues {recoltees} / {objectif}
        </span>
        <span>Temps {enMinutes(secondesRestantes)}</span>
      </div>

      <svg
        className="recolte-scene"
        viewBox={`0 0 ${colonnes * COTE} ${lignes * COTE}`}
        role="img"
        aria-label="Le champ d'algues vu du dessus : le bateau, sa ligne de bouées, les algues à récolter et les déchets de plastique."
        onPointerDown={tournerVersLePoint}
      >
        {Array.from({ length: lignes }, (_, ligne) => (
          <line
            key={ligne}
            className="recolte-corde"
            x1={0}
            y1={ligne * COTE + COTE / 2}
            x2={colonnes * COTE}
            y2={ligne * COTE + COTE / 2}
          />
        ))}

        {donnees.dechets.map((dechet, rang) => (
          <Dechet key={rang} position={dechet} rang={rang} />
        ))}
        {algue && <Algue position={algue} />}

        <polyline className="recolte-cordage" points={cordage} />
        {bouees.map((bouee, rang) => (
          <circle key={rang} className="recolte-bouee" cx={bouee.x} cy={bouee.y} r={6} />
        ))}

        <g className="recolte-bateau" transform={`translate(${tete.x} ${tete.y}) rotate(${ANGLES[cap]})`}>
          <path d="M -11 -7 L 5 -7 L 12 0 L 5 7 L -11 7 Z" />
          <rect className="recolte-cabine" x={-7} y={-3.5} width={7} height={7} rx={1.5} />
        </g>
        {accident && <circle className="recolte-choc" cx={tete.x} cy={tete.y} r={13} />}
      </svg>

      <span className="barre-progression recolte-temps" aria-hidden="true">
        <span className="recolte-temps-restant" style={{ '--part': partDuTemps } as CSSProperties} />
      </span>

      <p className="minijeu-message">{message}</p>

      <div className="minijeu-commandes">
        <div className="recolte-fleches">
          {FLECHES.map((fleche) => (
            <button
              key={fleche.cap}
              type="button"
              className="recolte-fleche"
              aria-label={fleche.libelle}
              aria-disabled={phase === 'fini'}
              onClick={() => demander(fleche.cap)}
            >
              {fleche.symbole}
            </button>
          ))}
        </div>
        <p id={idDeLAide} className="minijeu-aide">
          <kbd>←</kbd> <kbd>↑</kbd> <kbd>→</kbd> <kbd>↓</kbd> pour tourner, ou touchez le champ du côté où virer.
        </p>
      </div>
    </div>
  )
}
