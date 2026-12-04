import { useId, useReducer, useRef, useState } from 'react'
import {
  TOLERANCE_APRES_LA_DISPARITION,
  compterLesPoints,
  estVisible,
  type Bestiole,
  type DonneesMoustiquaire,
  type Prise,
  type ReponseMoustiquaire,
} from '../../../../shared/miniJeux/moustiquaire'
import { touchesDuJeu, useBoucle, useFocusAuDemarrage } from './outils'
import type { PropsDuMiniJeu } from './types'
import './moustiquaire.css'

type Phase = 'nuit' | 'fini'

type Point = { x: number; y: number }

type DernierCoup = {
  cachette: number
  instant: number
  juste: boolean
}

const CACHETTES: Point[] = [60, 120, 180].flatMap((y) => [130, 280, 430].map((x) => ({ x, y })))

// La touche 1 de la rangée du haut donne « & » sur un clavier français.
const TOUCHES_DES_CACHETTES = ['1&', '2é', '3"', "4'", '5(', '6-', '7è', '8_', '9ç']

const DUREE_DU_FILET = 0.45

const NOMS: Record<Bestiole, string> = {
  anophele: 'un anophèle',
  abeille: 'une abeille',
  coccinelle: 'une coccinelle',
}

function minutesEtSecondes(secondes: number): string {
  const entieres = Math.max(0, Math.ceil(secondes))
  return `${Math.floor(entieres / 60)}:${String(entieres % 60).padStart(2, '0')}`
}

function Anophele() {
  return (
    <g className="moustiquaire-anophele">
      <path className="moustiquaire-aile" d="M -2 -2 Q -16 -18 -4 -16 Z M 2 -4 Q 8 -22 10 -12 Z" />
      <line className="moustiquaire-corps" x1={-9} y1={9} x2={9} y2={-9} />
      <line x1={-9} y1={9} x2={-15} y2={15} />
      <path className="moustiquaire-pattes" d="M -2 2 L -12 4 L -18 12 M 0 0 L -4 10 L -6 18 M 2 -2 L 6 8 L 10 16" />
    </g>
  )
}

function Abeille() {
  return (
    <g className="moustiquaire-abeille">
      <ellipse className="moustiquaire-aile" cx={-4} cy={-10} rx={6} ry={9} transform="rotate(-20 -4 -10)" />
      <ellipse className="moustiquaire-aile" cx={5} cy={-10} rx={6} ry={9} transform="rotate(20 5 -10)" />
      <ellipse className="moustiquaire-abdomen" cx={0} cy={2} rx={14} ry={10} />
      <path className="moustiquaire-rayures" d="M -5 -7 L -5 11 M 3 -8 L 3 12" />
      <circle className="moustiquaire-tete" cx={-15} cy={1} r={5} />
    </g>
  )
}

function Coccinelle() {
  return (
    <g className="moustiquaire-coccinelle">
      <circle className="moustiquaire-tete" cx={0} cy={-12} r={6} />
      <circle className="moustiquaire-elytres" cx={0} cy={2} r={13} />
      <line className="moustiquaire-separation" x1={0} y1={-11} x2={0} y2={15} />
      <circle className="moustiquaire-point" cx={-6} cy={-2} r={2.6} />
      <circle className="moustiquaire-point" cx={6} cy={-2} r={2.6} />
      <circle className="moustiquaire-point" cx={-5} cy={8} r={2.2} />
      <circle className="moustiquaire-point" cx={5} cy={8} r={2.2} />
    </g>
  )
}

function Insecte({ bestiole }: { bestiole: Bestiole }) {
  if (bestiole === 'anophele') {
    return <Anophele />
  }
  return bestiole === 'abeille' ? <Abeille /> : <Coccinelle />
}

function Village() {
  return (
    <g className="moustiquaire-village" aria-hidden="true">
      <path className="moustiquaire-colline" d="M 0 176 Q 140 150 280 170 T 560 160 L 560 220 L 0 220 Z" />
      {[40, 340, 500].map((x) => (
        <g key={x} transform={`translate(${x} 150)`}>
          <rect x={-16} y={8} width={32} height={22} />
          <path d="M -22 10 L 0 -8 L 22 10 Z" />
        </g>
      ))}
      <path className="moustiquaire-arbre" d="M 210 200 L 210 160 M 196 168 Q 210 130 224 168 Z" />
    </g>
  )
}

export function Moustiquaire({ donnees, enPause, annoncer, terminer }: PropsDuMiniJeu<DonneesMoustiquaire>) {
  const { apparitions, secondes, objectif, penalite } = donnees

  const [phase, setPhase] = useState<Phase>('nuit')
  const [prises, setPrises] = useState<Prise[]>([])
  const [message, setMessage] = useState('')
  const [, redessiner] = useReducer((image: number) => image + 1, 0)

  const instant = useRef(0)
  const dernierCoup = useRef<DernierCoup | null>(null)
  const zone = useFocusAuDemarrage<HTMLDivElement>()
  const idDeLAide = useId()

  const points = compterLesPoints(apparitions, prises, penalite)

  function avancer(secondesEcoulees: number) {
    const avant = instant.current
    instant.current = Math.min(avant + secondesEcoulees, secondes)
    if (avant < secondes && instant.current >= secondes) {
      setPhase('fini')
      setMessage('Le jour se lève.')
      annoncer(`Le jour se lève. ${points} points sur ${objectif}.`)
      const reponse: ReponseMoustiquaire = { prises }
      terminer(reponse)
    }
    redessiner()
  }

  useBoucle(avancer, !enPause && phase === 'nuit')

  function dejaPrise(rang: number): boolean {
    return prises.some((prise) => prise.rang === rang)
  }

  function visibleOuJusteParti(rang: number): boolean {
    const apparition = apparitions[rang]
    const fin = apparition.debut + apparition.duree + TOLERANCE_APRES_LA_DISPARITION
    return instant.current >= apparition.debut && instant.current <= fin
  }

  function attraper(cachette: number) {
    if (phase !== 'nuit' || enPause) {
      return
    }
    const rang = apparitions.findIndex(
      (apparition, position) =>
        apparition.cachette === cachette && !dejaPrise(position) && visibleOuJusteParti(position),
    )
    if (rang === -1) {
      dernierCoup.current = { cachette, instant: instant.current, juste: false }
      setMessage("Raté : il n'y a rien ici.")
      return
    }

    const nouvellesPrises = [...prises, { rang, instant: instant.current }]
    const nouveauxPoints = compterLesPoints(apparitions, nouvellesPrises, penalite)
    const bestiole = apparitions[rang].bestiole
    const juste = bestiole === 'anophele'
    dernierCoup.current = { cachette, instant: instant.current, juste }
    setPrises(nouvellesPrises)

    const texte = juste
      ? `Anophèle attrapé : ${nouveauxPoints} sur ${objectif}.`
      : `C'était ${NOMS[bestiole]}, à épargner : −${penalite} points.`
    setMessage(texte)
    annoncer(texte)
  }

  const touches: Record<string, () => void> = {}
  TOUCHES_DES_CACHETTES.forEach((paire, cachette) => {
    for (const touche of paire) {
      touches[touche] = () => attraper(cachette)
    }
  })

  const visibles = apparitions
    .map((apparition, rang) => ({ apparition, rang }))
    .filter(({ apparition, rang }) => estVisible(apparition, instant.current) && !dejaPrise(rang))
  const coup = dernierCoup.current
  const filet = coup && instant.current - coup.instant < DUREE_DU_FILET ? coup : null
  const partDeLaNuit = instant.current / secondes

  return (
    <div
      ref={zone}
      className="minijeu-zone moustiquaire"
      tabIndex={0}
      aria-describedby={idDeLAide}
      onKeyDown={touchesDuJeu(touches)}
    >
      <div className="minijeu-tableau">
        <span>
          Points {points} / {objectif}
        </span>
        <span>Lever du jour dans {minutesEtSecondes(secondes - instant.current)}</span>
      </div>

      <svg
        className="moustiquaire-scene"
        viewBox="0 0 560 220"
        role="img"
        aria-label="Un village la nuit, avec neuf cachettes numérotées de 1 à 9 où des insectes se montrent un instant."
      >
        <rect className="moustiquaire-nuit" width={560} height={220} style={{ opacity: 0.35 * (1 - partDeLaNuit) }} />
        <circle className="moustiquaire-lune" cx={40 + partDeLaNuit * 480} cy={26} r={10} />
        <Village />

        {CACHETTES.map((point, cachette) => (
          <g
            key={cachette}
            className="moustiquaire-cachette"
            transform={`translate(${point.x} ${point.y})`}
            onPointerDown={() => attraper(cachette)}
          >
            <circle className="moustiquaire-cible" r={27} />
            <text className="moustiquaire-touche" x={30} y={-16}>
              {cachette + 1}
            </text>
          </g>
        ))}

        {visibles.map(({ apparition, rang }) => {
          const point = CACHETTES[apparition.cachette]
          return (
            <g key={rang} className="moustiquaire-insecte" transform={`translate(${point.x} ${point.y})`}>
              <g className="moustiquaire-apparition">
                <Insecte bestiole={apparition.bestiole} />
              </g>
            </g>
          )
        })}

        {filet && (
          <g
            className={filet.juste ? 'moustiquaire-filet' : 'moustiquaire-filet vide'}
            transform={`translate(${CACHETTES[filet.cachette].x} ${CACHETTES[filet.cachette].y})`}
          >
            <circle r={24} />
            <path d="M -17 -17 L 17 17 M -24 0 L 0 24 M 0 -24 L 24 0 M 17 -17 L -17 17 M 0 -24 L -24 0 M 24 0 L 0 24" />
          </g>
        )}
      </svg>

      <p className="minijeu-message">{message}</p>

      <p id={idDeLAide} className="minijeu-aide">
        Un clic sur l'insecte, ou la touche de sa cachette (<kbd>1</kbd> à <kbd>9</kbd>). L'anophèle a le corps penché.
      </p>
    </div>
  )
}
