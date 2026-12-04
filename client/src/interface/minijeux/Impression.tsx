import { type KeyboardEvent, type PointerEvent, useId, useReducer, useRef, useState } from 'react'
import {
  dansLaBande,
  distance,
  imprimerAutour,
  pourcentage,
  reperesDuContour,
  type DonneesImpression,
  type Point,
  type ReponseImpression,
} from '../../../../shared/miniJeux/impression'
import { touchesDuJeu, useBoucle, useFocusAuDemarrage } from './outils'
import type { PropsDuMiniJeu } from './types'
import './impression.css'

type Phase = 'pret' | 'impression' | 'fini'

type Fleche = 'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown'

const FLECHES: Fleche[] = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']
const SOUS_PAS_PAR_RELEVE = 10
const LARGEUR = 560
const HAUTEUR = 220
const SECONDES_AVANT_LE_RETOUR = 5
const SECONDES_ENTRE_DEUX_ALERTES = 2

function angleVers(depart: Point, arrivee: Point): number {
  return Math.atan2(arrivee.y - depart.y, arrivee.x - depart.x)
}

function ecartDAngle(cible: number, actuel: number): number {
  let ecart = (cible - actuel) % (2 * Math.PI)
  if (ecart > Math.PI) {
    ecart -= 2 * Math.PI
  }
  if (ecart < -Math.PI) {
    ecart += 2 * Math.PI
  }
  return ecart
}

function cheminFerme(points: Point[]): string {
  return `M ${points.map((point) => `${point.x} ${point.y}`).join(' L ')} Z`
}

function cheminDesSegments(trace: Point[], dedans: boolean[], voulu: boolean): string {
  let chemin = ''
  for (let rang = 1; rang < trace.length; rang++) {
    if (dedans[rang] === voulu) {
      const debut = trace[rang - 1]
      const fin = trace[rang]
      chemin += `M ${debut.x.toFixed(1)} ${debut.y.toFixed(1)} L ${fin.x.toFixed(1)} ${fin.y.toFixed(1)} `
    }
  }
  return chemin
}

function arrondir(nombre: number): number {
  return Math.round(nombre * 10) / 10
}

export function Impression({ donnees, enPause, annoncer, terminer }: PropsDuMiniJeu<DonneesImpression>) {
  const { contour, vitesse, virageParSeconde, tolerance, pasDuReleve, secondesMaximum } = donnees

  const [phase, setPhase] = useState<Phase>('pret')
  const [message, setMessage] = useState('Appuyez sur une flèche ou cliquez dans la scène pour lancer l’impression.')
  const [, redessiner] = useReducer((image: number) => image + 1, 0)

  const reperes = useRef(reperesDuContour(contour, donnees.nombreDeReperes))
  const tete = useRef<Point>({ ...contour[0] })
  const cap = useRef(angleVers(contour[0], contour[1]))
  const fleches = useRef(new Set<Fleche>())
  const pointeur = useRef<Point | null>(null)
  const reserve = useRef(0)
  const sousPas = useRef(0)
  const trace = useRef<Point[]>([{ ...contour[0] }])
  const dedans = useRef<boolean[]>([true])
  const reperesImprimes = useRef(reperes.current.map((_, rang) => rang === 0))
  const derniereAlerte = useRef(-Infinity)
  const quartsAnnonces = useRef(0)
  const enCours = useRef(false)

  const zone = useFocusAuDemarrage<HTMLDivElement>()
  const idDeLAide = useId()

  const sousPasEnSecondes = pasDuReleve / SOUS_PAS_PAR_RELEVE
  const temps = sousPas.current * sousPasEnSecondes
  const nombreDedans = dedans.current.filter(Boolean).length
  const precision = nombreDedans / dedans.current.length
  const couverture = reperesImprimes.current.filter(Boolean).length / reperes.current.length

  function demarrer() {
    if (phase !== 'pret' || enPause) {
      return
    }
    enCours.current = true
    setPhase('impression')
    setMessage('')
    annoncer("L'impression commence. Suivez le contour du rein.")
  }

  function capVoulu(): number | null {
    const dx = Number(fleches.current.has('ArrowRight')) - Number(fleches.current.has('ArrowLeft'))
    const dy = Number(fleches.current.has('ArrowDown')) - Number(fleches.current.has('ArrowUp'))
    if (dx !== 0 || dy !== 0) {
      return Math.atan2(dy, dx)
    }
    if (pointeur.current && distance(pointeur.current, tete.current) > 3) {
      return angleVers(tete.current, pointeur.current)
    }
    return null
  }

  function deplacerLaTete(secondes: number) {
    const voulu = capVoulu()
    if (voulu !== null) {
      const virageMaximum = virageParSeconde * secondes
      const ecart = ecartDAngle(voulu, cap.current)
      cap.current += Math.max(-virageMaximum, Math.min(virageMaximum, ecart))
    }
    tete.current = {
      x: tete.current.x + Math.cos(cap.current) * vitesse * secondes,
      y: tete.current.y + Math.sin(cap.current) * vitesse * secondes,
    }
  }

  function annoncerLaCouverture(couvertureActuelle: number) {
    const quarts = Math.floor(couvertureActuelle * 4)
    if (quarts > quartsAnnonces.current && quarts < 4) {
      quartsAnnonces.current = quarts
      annoncer(`Contour imprimé à ${quarts * 25} %.`)
    }
  }

  function signalerLaSortie(estDedans: boolean, tempsActuel: number) {
    const etaitDedans = dedans.current[dedans.current.length - 2]
    if (estDedans) {
      if (!etaitDedans) {
        setMessage('')
      }
      return
    }
    if (etaitDedans && tempsActuel - derniereAlerte.current > SECONDES_ENTRE_DEUX_ALERTES) {
      derniereAlerte.current = tempsActuel
      setMessage('Hors de la bande : les cellules tombent à côté. Revenez sur le contour.')
      annoncer('Hors de la bande.')
    }
  }

  function relever() {
    const point = { x: arrondir(tete.current.x), y: arrondir(tete.current.y) }
    const estDedans = dansLaBande(point, contour, tolerance)
    trace.current.push(point)
    dedans.current.push(estDedans)
    if (estDedans) {
      imprimerAutour(point, reperes.current, reperesImprimes.current, donnees.rayonDUnRepere)
    }

    const tempsActuel = sousPas.current * sousPasEnSecondes
    const couvertureActuelle = reperesImprimes.current.filter(Boolean).length / reperes.current.length
    signalerLaSortie(estDedans, tempsActuel)
    annoncerLaCouverture(couvertureActuelle)

    const toutImprime = couvertureActuelle === 1
    const revenuAuDepart =
      tempsActuel > SECONDES_AVANT_LE_RETOUR && couvertureActuelle >= 0.5 && distance(point, contour[0]) < tolerance
    const sortiDeLaScene = point.x < -20 || point.x > LARGEUR + 20 || point.y < -20 || point.y > HAUTEUR + 20
    if (toutImprime || revenuAuDepart || sortiDeLaScene || tempsActuel >= secondesMaximum - 1e-6) {
      finir()
    }
  }

  function avancer(secondes: number) {
    reserve.current += secondes
    while (reserve.current >= sousPasEnSecondes && enCours.current) {
      reserve.current -= sousPasEnSecondes
      deplacerLaTete(sousPasEnSecondes)
      sousPas.current++
      if (sousPas.current % SOUS_PAS_PAR_RELEVE === 0) {
        relever()
      }
    }
    redessiner()
  }

  useBoucle(avancer, !enPause && phase === 'impression')

  function finir() {
    enCours.current = false
    setPhase('fini')
    const reponse: ReponseImpression = { trace: trace.current.flatMap((point) => [point.x, point.y]) }
    terminer(reponse)
  }

  function presser(fleche: Fleche) {
    fleches.current.add(fleche)
    demarrer()
  }

  function relacher(evenement: KeyboardEvent) {
    if (FLECHES.includes(evenement.key as Fleche)) {
      fleches.current.delete(evenement.key as Fleche)
    }
  }

  function viser(evenement: PointerEvent<SVGSVGElement>) {
    const cadre = evenement.currentTarget.getBoundingClientRect()
    pointeur.current = {
      x: ((evenement.clientX - cadre.left) / cadre.width) * LARGEUR,
      y: ((evenement.clientY - cadre.top) / cadre.height) * HAUTEUR,
    }
  }

  function toucher(evenement: PointerEvent<SVGSVGElement>) {
    viser(evenement)
    demarrer()
  }

  const derniers = trace.current
  const enMouvement = phase === 'impression' ? [...derniers, tete.current] : derniers
  const teteDansLaBande = dansLaBande(tete.current, contour, tolerance)
  const etatsEnMouvement = phase === 'impression' ? [...dedans.current, teteDansLaBande] : dedans.current
  const angleDeLaTete = (cap.current * 180) / Math.PI

  return (
    <div
      ref={zone}
      className="minijeu-zone impression"
      tabIndex={0}
      aria-describedby={idDeLAide}
      onKeyDown={touchesDuJeu({
        ArrowLeft: () => presser('ArrowLeft'),
        ArrowRight: () => presser('ArrowRight'),
        ArrowUp: () => presser('ArrowUp'),
        ArrowDown: () => presser('ArrowDown'),
        ' ': demarrer,
        Enter: demarrer,
      })}
      onKeyUp={relacher}
      onBlur={() => fleches.current.clear()}
    >
      <div className="minijeu-tableau">
        <span>Contour {pourcentage(couverture)}</span>
        <span className={precision < donnees.precisionNecessaire ? 'impression-alerte' : undefined}>
          Dans la bande {pourcentage(precision)}
        </span>
        <span>{Math.max(0, Math.ceil(secondesMaximum - temps))} s</span>
      </div>

      <svg
        className="impression-scene"
        viewBox={`0 0 ${LARGEUR} ${HAUTEUR}`}
        role="img"
        aria-label="Le contour d'un rein, entouré d'une bande dorée. La tête d'impression avance toute seule ; on choisit sa direction."
        onPointerDown={toucher}
        onPointerMove={viser}
        onPointerLeave={() => (pointeur.current = null)}
      >
        <path className="impression-bande" d={cheminFerme(contour)} style={{ strokeWidth: tolerance * 2 }} />
        <path className="impression-contour" d={cheminFerme(contour)} />

        {reperes.current.map((repere, rang) => (
          <circle
            key={rang}
            className={reperesImprimes.current[rang] ? 'impression-repere imprime' : 'impression-repere'}
            cx={repere.x}
            cy={repere.y}
            r={2.6}
          />
        ))}

        <path className="impression-trace hors" d={cheminDesSegments(enMouvement, etatsEnMouvement, false)} />
        <path className="impression-trace" d={cheminDesSegments(enMouvement, etatsEnMouvement, true)} />

        <g transform={`translate(${tete.current.x} ${tete.current.y}) rotate(${angleDeLaTete})`}>
          <path className="impression-buse" d="M 11 0 L -5 -7 L -2 0 L -5 7 Z" />
          <circle className="impression-goutte" r={3} />
        </g>

        {phase === 'pret' && (
          <text className="impression-legende" x={contour[0].x + 14} y={contour[0].y + 4}>
            Départ
          </text>
        )}
      </svg>

      <p className="minijeu-message">{message}</p>

      <div className="minijeu-commandes">
        <button type="button" className="bouton bouton-principal" aria-disabled={phase !== 'pret'} onClick={demarrer}>
          Imprimer
        </button>
        <p id={idDeLAide} className="minijeu-aide">
          Les flèches <kbd>←</kbd> <kbd>↑</kbd> <kbd>→</kbd> <kbd>↓</kbd> orientent la tête, ou la souris : elle se tourne
          vers le pointeur.
        </p>
      </div>
    </div>
  )
}
