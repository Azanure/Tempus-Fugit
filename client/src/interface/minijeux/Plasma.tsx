import { type KeyboardEvent, type PointerEvent, useId, useReducer, useRef, useState } from 'react'
import { perturbation, type DonneesPlasma, type ReponsePlasma } from '../../../../shared/miniJeux/plasma'
import { mouvementsReduits } from '../../reglages'
import { touchesDuJeu, useBoucle, useFocusAuDemarrage } from './outils'
import type { PropsDuMiniJeu } from './types'
import './plasma.css'

type Phase = 'pret' | 'allume' | 'fini'

type Sens = -1 | 0 | 1

const CENTRE = 280
const DEMI_COURSE = 150
const SOUS_PAS = 0.01
const NOMBRE_DE_MAISONS = 14

function abscisse(position: number): number {
  return CENTRE + position * DEMI_COURSE
}

function Maison({ x, allumee }: { x: number; allumee: boolean }) {
  return (
    <g transform={`translate(${x} 196)`} className={allumee ? 'plasma-maison allumee' : 'plasma-maison'}>
      <path className="plasma-toit" d="M 0 8 L 10 0 L 20 8 L 20 20 L 0 20 Z" />
      <rect className="plasma-fenetre" x={7} y={11} width={6} height={6} />
    </g>
  )
}

export function Plasma({ donnees, enPause, annoncer, terminer }: PropsDuMiniJeu<DonneesPlasma>) {
  const { secondesNecessaires, secondesMaximum, zoneSure, vagues, chocs } = donnees

  const [phase, setPhase] = useState<Phase>('pret')
  const [message, setMessage] = useState('Appuyez sur une flèche pour allumer le plasma.')
  const [, redessiner] = useReducer((image: number) => image + 1, 0)

  const position = useRef(0)
  const vitesse = useRef(0)
  const temps = useRef(0)
  const reserve = useRef(0)
  const energie = useRef(0)
  const disruptions = useRef(0)
  const pause = useRef(0)
  const prochainChoc = useRef(0)
  const touches = useRef({ gauche: false, droite: false })
  const pointeur = useRef<Sens>(0)
  const quartsAnnonces = useRef(0)
  const enCours = useRef(false)

  const zone = useFocusAuDemarrage<HTMLDivElement>()
  const idDeLAide = useId()

  function commande(): Sens {
    const clavier = Number(touches.current.droite) - Number(touches.current.gauche)
    return (clavier !== 0 ? clavier : pointeur.current) as Sens
  }

  function allumer() {
    if (phase !== 'pret' || enPause) {
      return
    }
    enCours.current = true
    setPhase('allume')
    setMessage('')
    annoncer('Le plasma est allumé. Gardez-le dans la zone centrale.')
  }

  function disruption() {
    disruptions.current++
    pause.current = donnees.pauseApresDisruption
    position.current = 0
    vitesse.current = 0
    const texte = "Disruption : le plasma a touché la paroi et s'est éteint. Il se rallume au centre."
    setMessage(texte)
    annoncer(texte)
  }

  function annoncerLEnergie() {
    const quarts = Math.floor((energie.current / secondesNecessaires) * 4)
    if (quarts > quartsAnnonces.current && quarts < 4) {
      quartsAnnonces.current = quarts
      annoncer(`Jauge d'énergie à ${quarts * 25} %.`)
    }
  }

  function subirLesChocs() {
    while (prochainChoc.current < chocs.length && chocs[prochainChoc.current].temps <= temps.current) {
      vitesse.current += chocs[prochainChoc.current].force
      prochainChoc.current++
    }
  }

  function faireUnPas() {
    temps.current += SOUS_PAS
    if (pause.current > 0) {
      pause.current -= SOUS_PAS
      if (pause.current <= 0) {
        setMessage('')
      }
      return
    }
    subirLesChocs()
    const force =
      donnees.instabilite * position.current +
      perturbation(vagues, temps.current) -
      donnees.amortissement * vitesse.current +
      donnees.poussee * commande()
    vitesse.current += force * SOUS_PAS
    position.current += vitesse.current * SOUS_PAS

    if (Math.abs(position.current) >= 1) {
      disruption()
    } else if (Math.abs(position.current) <= zoneSure) {
      energie.current = Math.min(secondesNecessaires, energie.current + SOUS_PAS)
    }
  }

  function avancer(secondes: number) {
    reserve.current += secondes
    while (reserve.current >= SOUS_PAS && enCours.current) {
      reserve.current -= SOUS_PAS
      faireUnPas()
      if (energie.current >= secondesNecessaires || temps.current >= secondesMaximum) {
        finir()
      }
    }
    annoncerLEnergie()
    redessiner()
  }

  useBoucle(avancer, !enPause && phase === 'allume')

  function finir() {
    enCours.current = false
    setPhase('fini')
    const reponse: ReponsePlasma = {
      energie: Math.round(energie.current * 100) / 100,
      disruptions: disruptions.current,
    }
    terminer(reponse)
  }

  function presser(cote: 'gauche' | 'droite') {
    touches.current[cote] = true
    allumer()
  }

  function relacher(evenement: KeyboardEvent) {
    if (evenement.key === 'ArrowLeft') {
      touches.current.gauche = false
    }
    if (evenement.key === 'ArrowRight') {
      touches.current.droite = false
    }
  }

  function appuyerSurLaScene(evenement: PointerEvent<SVGSVGElement>) {
    const cadre = evenement.currentTarget.getBoundingClientRect()
    pointeur.current = evenement.clientX - cadre.left < cadre.width / 2 ? -1 : 1
    allumer()
  }

  function appuyerSurUnBouton(sens: Sens) {
    pointeur.current = sens
    allumer()
  }

  function lacher() {
    pointeur.current = 0
  }

  const sens = phase === 'allume' ? commande() : 0
  const eteint = pause.current > 0
  const x = abscisse(position.current)
  const dansLaZone = Math.abs(position.current) <= zoneSure
  const part = energie.current / secondesNecessaires
  const ondulation = mouvementsReduits() || phase !== 'allume' ? 0 : Math.sin(temps.current * 9) * 3
  const tempsRestant = Math.max(0, Math.ceil(secondesMaximum - temps.current))

  let classeDuPlasma = 'plasma-coeur'
  if (eteint) {
    classeDuPlasma += ' eteint'
  } else if (!dansLaZone) {
    classeDuPlasma += ' hors-zone'
  }

  return (
    <div
      ref={zone}
      className="minijeu-zone plasma"
      tabIndex={0}
      aria-describedby={idDeLAide}
      onKeyDown={touchesDuJeu({
        ArrowLeft: () => presser('gauche'),
        ArrowRight: () => presser('droite'),
        ' ': allumer,
        Enter: allumer,
      })}
      onKeyUp={relacher}
      onBlur={() => (touches.current = { gauche: false, droite: false })}
    >
      <div className="minijeu-tableau">
        <span className="plasma-jauge">
          Énergie
          <span className="barre-progression plasma-barre" aria-hidden="true">
            <span style={{ transform: `scaleX(${part})` }} />
          </span>
          {Math.floor(part * 100)} %
        </span>
        <span>Disruptions {disruptions.current}</span>
        <span>{tempsRestant} s</span>
      </div>

      <svg
        className="plasma-scene"
        viewBox="0 0 560 220"
        role="img"
        aria-label="Coupe du réacteur : le plasma brille entre deux parois, la zone sûre est au centre. En bas, des maisons s'allument avec l'énergie produite."
        onPointerDown={appuyerSurLaScene}
        onPointerUp={lacher}
        onPointerLeave={lacher}
        onPointerCancel={lacher}
      >
        <rect className="plasma-aimant" x={46} y={36} width={30} height={132} rx={4} />
        <rect className="plasma-aimant" x={484} y={36} width={30} height={132} rx={4} />
        <rect className="plasma-chambre" x={108} y={18} width={344} height={168} rx={60} />
        <rect
          className="plasma-zone-sure"
          x={abscisse(-zoneSure)}
          y={26}
          width={abscisse(zoneSure) - abscisse(-zoneSure)}
          height={152}
        />
        <text className="plasma-legende" x={CENTRE} y={40}>
          Zone sûre
        </text>

        <ellipse
          className={classeDuPlasma}
          cx={x}
          cy={102}
          rx={20 + ondulation * 0.4}
          ry={60 - ondulation}
        />
        {sens !== 0 && !eteint && (
          <path
            className="plasma-fleche"
            d={sens < 0 ? `M ${x - 30} 102 l 10 -8 l 0 16 Z` : `M ${x + 30} 102 l -10 -8 l 0 16 Z`}
          />
        )}

        {Array.from({ length: NOMBRE_DE_MAISONS }, (_, rang) => (
          <Maison key={rang} x={30 + rang * 36} allumee={rang < Math.floor(part * NOMBRE_DE_MAISONS + 1e-6)} />
        ))}
      </svg>

      <p className="minijeu-message">{message}</p>

      <div className="minijeu-commandes plasma-commandes">
        <button
          type="button"
          className="bouton plasma-pousser"
          tabIndex={-1}
          onPointerDown={() => appuyerSurUnBouton(-1)}
          onPointerUp={lacher}
          onPointerLeave={lacher}
          onPointerCancel={lacher}
        >
          ← Pousser
        </button>
        <p id={idDeLAide} className="minijeu-aide">
          Maintenez <kbd>←</kbd> ou <kbd>→</kbd> (ou appuyez sur un côté de la scène) pour pousser le plasma.
        </p>
        <button
          type="button"
          className="bouton plasma-pousser"
          tabIndex={-1}
          onPointerDown={() => appuyerSurUnBouton(1)}
          onPointerUp={lacher}
          onPointerLeave={lacher}
          onPointerCancel={lacher}
        >
          Pousser →
        </button>
      </div>
    </div>
  )
}
