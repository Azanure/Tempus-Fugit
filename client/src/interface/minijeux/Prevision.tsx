import { type CSSProperties, useId, useReducer, useRef, useState } from 'react'
import {
  NOMS_DES_DIRECTIONS,
  estSurTerre,
  memeCase,
  nomDeLaCase,
  type Case,
  type Direction,
  type DonneesPrevision,
  type ReponseAuCoupPrevision,
} from '../../../../shared/miniJeux/prevision'
import { useMouvementsReduits } from '../../reglages'
import { touchesDuJeu, useBoucle, useFocusAuDemarrage } from './outils'
import type { PropsDuMiniJeu } from './types'
import './prevision.css'

type Phase = 'observation' | 'choix' | 'attente' | 'verdict' | 'fini'

type Verdict = ReponseAuCoupPrevision & {
  choix: Case | null
}

const COTE = 44
const GAUCHE = 38
const HAUT = 2

const SECONDES_PAR_JOUR_OBSERVE = 0.6
const SECONDES_PAR_JOUR_REVELE = 0.45
const SECONDES_APRES_LE_VERDICT = 3.5

const ANGLES: Record<Direction, number> = { e: 0, se: 45, s: 90, so: 135, o: 180, no: 225, n: 270, ne: 315 }

function centre(position: Case) {
  return { x: GAUCHE + (position.colonne + 0.5) * COTE, y: HAUT + (position.ligne + 0.5) * COTE }
}

function enLigne(positions: Case[]): string {
  return positions.map((position) => `${centre(position).x},${centre(position).y}`).join(' ')
}

function bornee(valeur: number, maximum: number): number {
  return Math.min(Math.max(valeur, 0), maximum)
}

function Tempete({ position, classe }: { position: Case; classe: string }) {
  const { x, y } = centre(position)
  return (
    <g className={classe} transform={`translate(${x} ${y})`}>
      <circle r="11" />
      <path d="M -5 -6 A 7 7 0 1 1 -7 2 M 5 6 A 7 7 0 1 1 7 -2" />
    </g>
  )
}

export function Prevision({ donnees, enPause, annoncer, jouerUnCoup, terminer }: PropsDuMiniJeu<DonneesPrevision>) {
  const { colonnes, lignes, debutDeLaTerre, villes, manches, secondesParManche, reussitesNecessaires } = donnees

  const [rang, setRang] = useState(0)
  const [phase, setPhase] = useState<Phase>('observation')
  const [curseur, setCurseur] = useState<Case>(manches[0].observees[manches[0].observees.length - 1])
  const [verdict, setVerdict] = useState<Verdict | null>(null)
  const [justes, setJustes] = useState(0)
  const [message, setMessage] = useState('Observez la tempête.')
  const [, redessiner] = useReducer((image: number) => image + 1, 0)

  const horloge = useRef(0)
  const minuteur = useRef(secondesParManche)
  const zone = useFocusAuDemarrage<HTMLDivElement>()
  const idDeLAide = useId()
  const reduits = useMouvementsReduits()

  const manche = manches[rang]
  const aujourdhui = manche.observees[manche.observees.length - 1]
  const secondesParJourObserve = reduits ? 0 : SECONDES_PAR_JOUR_OBSERVE
  const secondesParJourRevele = reduits ? 0 : SECONDES_PAR_JOUR_REVELE

  function description(position: Case): string {
    const nom = nomDeLaCase(position)
    if (estSurTerre(position, debutDeLaTerre)) {
      const ville = villes.some((autre) => memeCase(autre, position))
      return `${nom} : la côte${ville ? ', une ville' : ''}.`
    }
    const direction = manche.vents[position.ligne][position.colonne]
    const tempete = memeCase(position, aujourdhui) ? " La tempête y est aujourd'hui." : ''
    return `${nom} : vent vers ${direction ? NOMS_DES_DIRECTIONS[direction] : 'nulle part'}.${tempete}`
  }

  function commencerLeChoix() {
    horloge.current = -Infinity
    minuteur.current = secondesParManche
    setCurseur(aujourdhui)
    setPhase('choix')
    const question = `La tempête est en ${nomDeLaCase(aujourdhui)}. Où sera-t-elle dans ${manche.jours} jours ?`
    setMessage(question)
    annoncer(`${question} Déplacez le repère avec les flèches.`)
  }

  function avancer(secondes: number) {
    horloge.current += secondes
    if (phase === 'observation' && horloge.current >= manche.observees.length * secondesParJourObserve + 0.6) {
      commencerLeChoix()
    } else if (phase === 'choix') {
      minuteur.current -= secondes
      if (minuteur.current <= 0) {
        minuteur.current = Infinity
        valider(null)
      }
    } else if (phase === 'verdict' && verdict) {
      const fin = verdict.trajectoire.length * secondesParJourRevele + SECONDES_APRES_LE_VERDICT
      if (horloge.current >= fin) {
        horloge.current = -Infinity
        suivante()
      }
    }
    redessiner()
  }

  useBoucle(avancer, !enPause && (phase === 'observation' || phase === 'choix' || phase === 'verdict'))

  function messageDuVerdict(nouveau: Verdict): string {
    const arrivee = nouveau.trajectoire[nouveau.trajectoire.length - 1]
    const lieu = estSurTerre(arrivee, debutDeLaTerre)
      ? `frappe la côte en ${nomDeLaCase(arrivee)}`
      : `arrive en ${nomDeLaCase(arrivee)}`
    if (nouveau.juste) {
      return `Juste : la tempête ${lieu}.`
    }
    const debut = nouveau.choix ? `Raté (vous : ${nomDeLaCase(nouveau.choix)})` : 'Temps écoulé'
    return `${debut}. La tempête ${lieu}.`
  }

  async function valider(choix: Case | null) {
    if (phase !== 'choix' || (enPause && choix !== null)) {
      return
    }
    setPhase('attente')
    minuteur.current = Infinity
    const reponse = await jouerUnCoup<ReponseAuCoupPrevision>({ manche: rang, case: choix }).catch(() => null)
    if (!reponse) {
      return
    }
    const nouveau = { ...reponse, choix }
    if (reponse.juste) {
      setJustes((nombre) => nombre + 1)
    }
    horloge.current = 0
    setVerdict(nouveau)
    setMessage(messageDuVerdict(nouveau))
    annoncer(messageDuVerdict(nouveau))
    setPhase('verdict')
  }

  function suivante() {
    if (phase !== 'verdict') {
      return
    }
    if (rang + 1 >= manches.length) {
      setPhase('fini')
      terminer({})
      return
    }
    const prochaine = manches[rang + 1]
    horloge.current = 0
    setRang(rang + 1)
    setVerdict(null)
    setCurseur(prochaine.observees[prochaine.observees.length - 1])
    setMessage('Observez la tempête.')
    annoncer(`Prévision ${rang + 2} sur ${manches.length}. Observez la tempête.`)
    setPhase('observation')
  }

  function deplacer(versLaDroite: number, versLeBas: number) {
    if (phase !== 'choix') {
      return
    }
    const nouveau = {
      colonne: bornee(curseur.colonne + versLaDroite, colonnes - 1),
      ligne: bornee(curseur.ligne + versLeBas, lignes - 1),
    }
    setCurseur(nouveau)
    annoncer(description(nouveau))
  }

  function choisir(position: Case) {
    if (phase !== 'choix') {
      return
    }
    setCurseur(position)
    annoncer(description(position))
  }

  function agir() {
    if (phase === 'choix') {
      valider(curseur)
    } else if (phase === 'verdict') {
      suivante()
    }
  }

  const joursVisibles =
    phase === 'observation'
      ? Math.min(Math.floor(horloge.current / Math.max(secondesParJourObserve, 0.001)) + 1, manche.observees.length)
      : manche.observees.length
  const observees = manche.observees.slice(0, Math.max(joursVisibles, 1))
  const revelees = verdict
    ? verdict.trajectoire.slice(
        0,
        Math.min(Math.floor(horloge.current / Math.max(secondesParJourRevele, 0.001)) + 1, verdict.trajectoire.length),
      )
    : []
  const tempete = revelees.length > 0 ? revelees[revelees.length - 1] : observees[observees.length - 1]
  const partDuTemps = phase === 'choix' ? bornee(minuteur.current, secondesParManche) / secondesParManche : 0
  const partAffichee = reduits ? Math.ceil(partDuTemps * secondesParManche) / secondesParManche : partDuTemps

  const cases: Case[] = []
  for (let ligne = 0; ligne < lignes; ligne++) {
    for (let colonne = 0; colonne < colonnes; colonne++) {
      cases.push({ colonne, ligne })
    }
  }

  let libelleDuBouton = 'Prévoir ici'
  if (phase === 'verdict') {
    libelleDuBouton = rang + 1 >= manches.length ? 'Voir le résultat' : 'Prévision suivante'
  }

  return (
    <div
      ref={zone}
      className="minijeu-zone prevision"
      tabIndex={0}
      aria-describedby={idDeLAide}
      onKeyDown={touchesDuJeu({
        ArrowLeft: () => deplacer(-1, 0),
        ArrowRight: () => deplacer(1, 0),
        ArrowUp: () => deplacer(0, -1),
        ArrowDown: () => deplacer(0, 1),
        Enter: agir,
        ' ': agir,
      })}
    >
      <div className="minijeu-tableau">
        <span>
          Prévision {rang + 1} / {manches.length} · dans {manche.jours} jours
        </span>
        <span>
          Justes : {justes} / {reussitesNecessaires} nécessaires
        </span>
      </div>

      <svg
        className="prevision-scene"
        viewBox="0 0 560 224"
        role="img"
        aria-label="Une carte de la mer découpée en cases, avec une flèche de vent dans chaque case de mer et la côte à droite."
      >
        {cases.map((position) => {
          const { x, y } = centre(position)
          const terre = estSurTerre(position, debutDeLaTerre)
          const direction = manche.vents[position.ligne][position.colonne]
          const ville = villes.some((autre) => memeCase(autre, position))
          return (
            <g key={`${position.colonne}-${position.ligne}`} className="prevision-case" onPointerDown={() => choisir(position)}>
              <rect
                className={terre ? 'prevision-terre' : 'prevision-mer'}
                x={x - COTE / 2}
                y={y - COTE / 2}
                width={COTE}
                height={COTE}
              />
              {direction && (
                <path className="prevision-vent" d="M -11 0 L 9 0 M 4 -5 L 10 0 L 4 5" transform={`translate(${x} ${y}) rotate(${ANGLES[direction]})`} />
              )}
              {ville && <path className="prevision-ville" d={`M ${x - 8} ${y + 9} v -10 l 8 -7 l 8 7 v 10 Z`} />}
            </g>
          )
        })}

        <polyline className="prevision-trace" points={enLigne(observees)} />
        {observees.slice(0, -1).map((position, jour) => (
          <circle key={jour} className="prevision-jour" cx={centre(position).x} cy={centre(position).y} r="3" />
        ))}
        {revelees.length > 0 && <polyline className="prevision-trace revelee" points={enLigne([aujourdhui, ...revelees])} />}

        {verdict?.choix && (
          <rect
            className="prevision-choix"
            x={centre(verdict.choix).x - COTE / 2 + 3}
            y={centre(verdict.choix).y - COTE / 2 + 3}
            width={COTE - 6}
            height={COTE - 6}
          />
        )}

        <Tempete position={tempete} classe={verdict ? 'prevision-tempete arrivee' : 'prevision-tempete'} />

        {phase === 'choix' && (
          <rect
            className="prevision-curseur"
            x={centre(curseur).x - COTE / 2 + 2}
            y={centre(curseur).y - COTE / 2 + 2}
            width={COTE - 4}
            height={COTE - 4}
          />
        )}
      </svg>

      <span className="barre-progression prevision-temps" aria-hidden="true">
        <span className="prevision-temps-restant" style={{ '--part': partAffichee } as CSSProperties} />
      </span>

      <p className="minijeu-message">{message}</p>

      <div className="minijeu-commandes">
        <button
          type="button"
          className="bouton bouton-principal"
          aria-disabled={phase !== 'choix' && phase !== 'verdict'}
          onClick={agir}
        >
          {libelleDuBouton}
        </button>
        <p id={idDeLAide} className="minijeu-aide">
          <kbd>←</kbd> <kbd>↑</kbd> <kbd>→</kbd> <kbd>↓</kbd> ou un clic pour placer le repère, <kbd>Entrée</kbd> pour
          valider.
        </p>
      </div>
    </div>
  )
}
