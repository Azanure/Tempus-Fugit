import { type PointerEvent, useId, useMemo, useRef, useState } from 'react'
import {
  ANNULER,
  RECOMMENCER,
  avancer,
  caissesALAbri,
  deroulementAuDepart,
  lireLePlan,
  rejouerLeJournal,
  type Direction,
  type DonneesMiseALAbri,
  type Reserve,
  type ReponseMiseALAbri,
} from '../../../../shared/miniJeux/miseALAbri'
import { touchesDuJeu, useBoucle, useFocusAuDemarrage } from './outils'
import type { PropsDuMiniJeu } from './types'
import './miseALAbri.css'

type Phase = 'jeu' | 'bilan' | 'fini'

const TUILE = 34
const SECONDES_AVANT_LE_RESULTAT = 1.6

// Les cases que le gardien peut atteindre, sans compter les caisses : le reste est hors de la réserve.
function casesInterieures(reserve: Reserve, depart: number): Set<number> {
  const vues = new Set([depart])
  const aVisiter = [depart]
  while (aVisiter.length > 0) {
    const cellule = aVisiter.pop() as number
    const voisines = [cellule - 1, cellule + 1, cellule - reserve.largeur, cellule + reserve.largeur]
    for (const voisine of voisines) {
      const dansLaReserve = voisine >= 0 && voisine < reserve.roches.length
      if (dansLaReserve && !reserve.roches[voisine] && !vues.has(voisine)) {
        vues.add(voisine)
        aVisiter.push(voisine)
      }
    }
  }
  return vues
}

function coordonnees(cellule: number, reserve: Reserve) {
  return { x: (cellule % reserve.largeur) * TUILE, y: Math.floor(cellule / reserve.largeur) * TUILE }
}

function enMots(cellule: number, reserve: Reserve): string {
  return `ligne ${Math.floor(cellule / reserve.largeur) + 1}, colonne ${(cellule % reserve.largeur) + 1}`
}

function directionVers(dx: number, dy: number): Direction | null {
  if (dx === 0 && dy === 0) {
    return null
  }
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx > 0 ? 'd' : 'g'
  }
  return dy > 0 ? 'b' : 'h'
}

function Caisse({ x, y, rangee }: { x: number; y: number; rangee: boolean }) {
  return (
    <g className={rangee ? 'abri-caisse rangee' : 'abri-caisse'} transform={`translate(${x} ${y})`}>
      <rect x="5" y="5" width="24" height="24" rx="2" />
      <path className="abri-sangle" d="M5 14 H29" />
      <path className="abri-pousse" d="M17 25 V18 M17 20 q -6 -1 -7 -6 q 6 0 7 6 M17 19 q 5 -1 6 -5 q -5 0 -6 5" />
    </g>
  )
}

export function MiseALAbri({ donnees, enPause, annoncer, terminer }: PropsDuMiniJeu<DonneesMiseALAbri>) {
  const { reserve, depart } = useMemo(() => lireLePlan(donnees.plan), [donnees.plan])
  const interieur = useMemo(() => casesInterieures(reserve, depart.gardien), [reserve, depart])

  const [journal, setJournal] = useState('')
  const [phase, setPhase] = useState<Phase>('jeu')
  const [message, setMessage] = useState('')
  const minuteur = useRef(Infinity)
  const scene = useRef<SVGSVGElement>(null)
  const zone = useFocusAuDemarrage<HTMLDivElement>()
  const idDeLAide = useId()

  const deroulement = rejouerLeJournal(reserve, depart, journal) ?? deroulementAuDepart(depart)
  const { positions, pas } = deroulement
  const aLAbri = caissesALAbri(reserve, positions)
  const caisses = positions.caisses.length

  function avancerLeMinuteur(secondes: number) {
    minuteur.current -= secondes
    if (minuteur.current <= 0) {
      minuteur.current = Infinity
      setPhase('fini')
      const reponse: ReponseMiseALAbri = { journal }
      terminer(reponse)
    }
  }

  useBoucle(avancerLeMinuteur, !enPause && phase === 'bilan')

  function finirBientot(texte: string) {
    setMessage(texte)
    annoncer(texte)
    minuteur.current = SECONDES_AVANT_LE_RESULTAT
    setPhase('bilan')
  }

  function marcher(direction: Direction) {
    if (phase !== 'jeu' || enPause) {
      return
    }
    const suivantes = avancer(reserve, positions, direction)
    if (!suivantes) {
      setMessage('Impossible : la roche ou une autre caisse bloque le passage.')
      return
    }
    const nouveauxPas = pas + 1
    const nouvellementALAbri = caissesALAbri(reserve, suivantes)
    const compte = `${nouvellementALAbri} caisse${nouvellementALAbri > 1 ? 's' : ''} sur ${caisses} à l'abri.`
    setJournal(journal + direction)

    if (nouvellementALAbri === caisses) {
      finirBientot(`Toutes les semences sont à l'abri, en ${nouveauxPas} pas.`)
    } else if (nouveauxPas >= donnees.pasMaximum) {
      finirBientot(`Plus de pas possible : ${compte}`)
    } else if (nouvellementALAbri !== aLAbri) {
      setMessage(compte)
      annoncer(compte)
    } else if (suivantes.caisses !== positions.caisses) {
      setMessage('')
      annoncer('Caisse poussée.')
    } else {
      setMessage('')
    }
  }

  function annulerUnPas() {
    if (phase !== 'jeu' || deroulement.precedentes.length === 0) {
      return
    }
    setJournal(journal + ANNULER)
    setMessage('Pas annulé. Il ne vous est pas rendu.')
    annoncer('Pas annulé.')
  }

  function recommencer() {
    if (phase !== 'jeu' || deroulement.precedentes.length === 0) {
      return
    }
    setJournal(journal + RECOMMENCER)
    setMessage('Les caisses reviennent à leur place. Les pas déjà faits restent comptés.')
    annoncer('Retour au départ.')
  }

  function pointer(evenement: PointerEvent<SVGSVGElement>) {
    const matrice = scene.current?.getScreenCTM()?.inverse()
    if (!matrice) {
      return
    }
    const point = new DOMPoint(evenement.clientX, evenement.clientY).matrixTransform(matrice)
    const gardien = coordonnees(positions.gardien, reserve)
    const direction = directionVers(
      Math.round((point.x - gardien.x - TUILE / 2) / TUILE),
      Math.round((point.y - gardien.y - TUILE / 2) / TUILE),
    )
    if (direction) {
      marcher(direction)
    }
  }

  const gardien = coordonnees(positions.gardien, reserve)
  const description =
    `Gardien en ${enMots(positions.gardien, reserve)}. ` +
    `Caisses en ${positions.caisses.map((caisse) => enMots(caisse, reserve)).join(' ; ')}. ` +
    `Niches en ${[...interieur]
      .filter((cellule) => reserve.niches[cellule])
      .map((cellule) => enMots(cellule, reserve))
      .join(' ; ')}.`

  return (
    <div
      ref={zone}
      className="minijeu-zone abri"
      tabIndex={0}
      aria-describedby={idDeLAide}
      onKeyDown={touchesDuJeu({
        ArrowUp: () => marcher('h'),
        ArrowDown: () => marcher('b'),
        ArrowLeft: () => marcher('g'),
        ArrowRight: () => marcher('d'),
        z: annulerUnPas,
        Z: annulerUnPas,
        Backspace: annulerUnPas,
        r: recommencer,
        R: recommencer,
      })}
    >
      <div className="minijeu-tableau">
        <span>
          Caisses à l'abri : {aLAbri} / {caisses}
        </span>
        <span className={donnees.pasMaximum - pas <= 10 ? 'abri-pas peu' : 'abri-pas'}>
          Pas : {pas} / {donnees.pasMaximum}
        </span>
      </div>

      <svg
        ref={scene}
        className="abri-scene"
        viewBox={`0 0 ${reserve.largeur * TUILE} ${reserve.hauteur * TUILE}`}
        role="img"
        aria-label={description}
        onPointerDown={pointer}
      >
        {reserve.roches.map((roche, cellule) => {
          const { x, y } = coordonnees(cellule, reserve)
          if (roche) {
            return <rect key={cellule} className="abri-roche" x={x} y={y} width={TUILE} height={TUILE} />
          }
          if (!interieur.has(cellule)) {
            return null
          }
          return (
            <g key={cellule}>
              <rect className="abri-sol" x={x} y={y} width={TUILE} height={TUILE} />
              {reserve.niches[cellule] && (
                <rect className="abri-niche" x={x + 4} y={y + 4} width={TUILE - 8} height={TUILE - 8} rx="3" />
              )}
            </g>
          )
        })}

        {positions.caisses.map((caisse, rang) => {
          const { x, y } = coordonnees(caisse, reserve)
          return <Caisse key={rang} x={x} y={y} rangee={reserve.niches[caisse]} />
        })}

        <g className="abri-gardien" transform={`translate(${gardien.x} ${gardien.y})`}>
          <circle cx="17" cy="11" r="5" />
          <path d="M9 28 Q17 10 25 28 Z" />
        </g>
      </svg>

      <p className="minijeu-message">{message}</p>

      <div className="minijeu-commandes">
        <button
          type="button"
          className="bouton bouton-discret"
          aria-disabled={phase !== 'jeu' || deroulement.precedentes.length === 0}
          onClick={annulerUnPas}
        >
          Annuler
        </button>
        <button
          type="button"
          className="bouton bouton-discret"
          aria-disabled={phase !== 'jeu' || deroulement.precedentes.length === 0}
          onClick={recommencer}
        >
          Recommencer
        </button>
        <p id={idDeLAide} className="minijeu-aide">
          <kbd>←</kbd> <kbd>↑</kbd> <kbd>→</kbd> <kbd>↓</kbd> ou un clic vers où aller. <kbd>Z</kbd> annule,{' '}
          <kbd>R</kbd> recommence.
        </p>
      </div>
    </div>
  )
}
