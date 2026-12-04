import { type MouseEvent, useId, useReducer, useRef, useState } from 'react'
import {
  suivreLeFaisceau,
  type DonneesMiroirs,
  type FinDuFaisceau,
  type Orientation,
  type Position,
  type ReponseMiroirs,
} from '../../../../shared/miniJeux/miroirs'
import { touchesDuJeu, useBoucle, useFocusAuDemarrage } from './outils'
import type { PropsDuMiniJeu } from './types'
import './miroirs.css'

type Phase = 'reglage' | 'recu' | 'fini'

type Point = { x: number; y: number }

const TAILLE = 40
const GAUCHE = 100
const HAUT = 40
const Y_DE_LA_CENTRALE = 22
const Y_DU_SOL = 204
const DEMI_MIROIR = 15
const SECONDES_APRES_UN_REGLAGE = 1.3

const DESCRIPTIONS: Record<FinDuFaisceau, string> = {
  recepteur: "Le faisceau atteint le champ d'antennes.",
  'a-cote': "Le faisceau touche le sol, à côté des antennes.",
  espace: "Le faisceau part dans l'espace.",
  renvoye: 'Vu de face, ce miroir renvoie le faisceau vers la centrale.',
  debris: 'Le faisceau heurte un débris.',
}

function centreDeLaCase(position: Position, lignes: number): Point {
  const x = GAUCHE + position.colonne * TAILLE + TAILLE / 2
  if (position.ligne < 0) {
    return { x, y: Y_DE_LA_CENTRALE }
  }
  if (position.ligne >= lignes) {
    return { x, y: Y_DU_SOL }
  }
  return { x, y: HAUT + position.ligne * TAILLE + TAILLE / 2 }
}

function ordreDeLecture(miroirs: Position[]): number[] {
  return miroirs
    .map((_, rang) => rang)
    .sort((a, b) => miroirs[a].ligne - miroirs[b].ligne || miroirs[a].colonne - miroirs[b].colonne)
}

function tourner(orientation: Orientation, pas: number): Orientation {
  return ((orientation + pas + 4) % 4) as Orientation
}

export function Miroirs({ donnees, enPause, annoncer, terminer }: PropsDuMiniJeu<DonneesMiroirs>) {
  const { grilles, secondes } = donnees

  const [phase, setPhase] = useState<Phase>('reglage')
  const [rang, setRang] = useState(0)
  const [orientations, setOrientations] = useState<Orientation[]>(grilles[0].depart)
  const [selection, setSelection] = useState(0)
  const [reussies, setReussies] = useState<Orientation[][]>([])
  const [message, setMessage] = useState(DESCRIPTIONS[suivreLeFaisceau(grilles[0], grilles[0].depart).fin])
  const [, redessiner] = useReducer((image: number) => image + 1, 0)

  const tempsRestant = useRef(secondes)
  const attente = useRef(0)
  const termine = useRef(false)
  const zone = useFocusAuDemarrage<HTMLDivElement>()
  const idDeLAide = useId()

  const grille = grilles[rang]
  const ordre = ordreDeLecture(grille.miroirs)
  const miroirChoisi = ordre[selection]
  const trajet = suivreLeFaisceau(grille, orientations)

  function avancer(secondesEcoulees: number) {
    const avant = Math.ceil(tempsRestant.current)
    tempsRestant.current -= secondesEcoulees
    if (phase === 'recu') {
      attente.current -= secondesEcoulees
      if (attente.current <= 0) {
        attente.current = Infinity
        grilleSuivante()
      }
    } else if (tempsRestant.current <= 0) {
      tempsRestant.current = 0
      finir(reussies)
    }
    if (Math.ceil(tempsRestant.current) !== avant) {
      redessiner()
    }
  }

  useBoucle(avancer, !enPause && phase !== 'fini')

  function finir(grillesReussies: Orientation[][]) {
    if (termine.current) {
      return
    }
    termine.current = true
    setPhase('fini')
    const reponse: ReponseMiroirs = { orientations: grillesReussies }
    terminer(reponse)
  }

  function grilleSuivante() {
    if (rang + 1 >= grilles.length) {
      finir(reussies)
      return
    }
    const suivante = grilles[rang + 1]
    setRang(rang + 1)
    setOrientations(suivante.depart)
    setSelection(0)
    setPhase('reglage')
    const description = DESCRIPTIONS[suivreLeFaisceau(suivante, suivante.depart).fin]
    setMessage(description)
    annoncer(`Réglage ${rang + 2} sur ${grilles.length}. ${description}`)
  }

  function tournerLeMiroir(miroir: number, pas: number) {
    if (phase !== 'reglage' || enPause) {
      return
    }
    const nouvelles = orientations.map((orientation, autre) => (autre === miroir ? tourner(orientation, pas) : orientation))
    const fin = suivreLeFaisceau(grille, nouvelles).fin
    setOrientations(nouvelles)
    setMessage(DESCRIPTIONS[fin])
    const numero = ordre.indexOf(miroir) + 1
    annoncer(`Miroir ${numero} à ${nouvelles[miroir] * 45} degrés. ${DESCRIPTIONS[fin]}`)
    if (fin === 'recepteur') {
      setReussies([...reussies, nouvelles])
      attente.current = SECONDES_APRES_UN_REGLAGE
      setPhase('recu')
    }
  }

  function choisir(decalage: number) {
    if (phase !== 'reglage') {
      return
    }
    const nouvelle = (selection + decalage + ordre.length) % ordre.length
    setSelection(nouvelle)
    annoncer(`Miroir ${nouvelle + 1} sur ${ordre.length}, à ${orientations[ordre[nouvelle]] * 45} degrés.`)
  }

  function cliquerSurUnMiroir(miroir: number, evenement: MouseEvent) {
    evenement.preventDefault()
    setSelection(ordre.indexOf(miroir))
    tournerLeMiroir(miroir, evenement.type === 'contextmenu' ? -1 : 1)
  }

  const points = trajet.cases.map((position) => centreDeLaCase(position, grille.lignes))
  const recu = trajet.fin === 'recepteur'
  const source = centreDeLaCase({ colonne: grille.source, ligne: -1 }, grille.lignes)
  const antennes = centreDeLaCase({ colonne: grille.recepteur, ligne: grille.lignes }, grille.lignes)

  return (
    <div
      ref={zone}
      className="minijeu-zone miroirs"
      tabIndex={0}
      aria-describedby={idDeLAide}
      onKeyDown={touchesDuJeu({
        ArrowLeft: () => choisir(-1),
        ArrowRight: () => choisir(1),
        ArrowUp: () => tournerLeMiroir(miroirChoisi, 1),
        ArrowDown: () => tournerLeMiroir(miroirChoisi, -1),
        ' ': () => tournerLeMiroir(miroirChoisi, 1),
        Enter: () => tournerLeMiroir(miroirChoisi, 1),
      })}
    >
      <div className="minijeu-tableau">
        <span>
          Réglage {rang + 1} / {grilles.length}
        </span>
        <span className={tempsRestant.current <= 10 ? 'miroirs-temps presse' : 'miroirs-temps'}>
          Temps : {Math.ceil(tempsRestant.current)} s
        </span>
      </div>

      <svg
        className="miroirs-scene"
        viewBox="0 0 560 220"
        role="img"
        aria-label={`Grille de ${grille.miroirs.length} miroirs entre la centrale en orbite et le champ d'antennes. ${DESCRIPTIONS[trajet.fin]}`}
      >
        <rect className="miroirs-sol" x={0} y={Y_DU_SOL - 4} width={560} height={30} />
        <text className="miroirs-legende" x={GAUCHE - 12} y={Y_DE_LA_CENTRALE + 4}>
          Orbite
        </text>
        <text className="miroirs-legende" x={GAUCHE - 12} y={Y_DU_SOL + 10}>
          Sol
        </text>

        {Array.from({ length: grille.lignes * grille.colonnes }, (_, numero) => (
          <rect
            key={numero}
            className="miroirs-case"
            x={GAUCHE + (numero % grille.colonnes) * TAILLE}
            y={HAUT + Math.floor(numero / grille.colonnes) * TAILLE}
            width={TAILLE}
            height={TAILLE}
          />
        ))}

        <g className={recu ? 'miroirs-antennes allumees' : 'miroirs-antennes'}>
          {[-12, -4, 4, 12].map((ecart) => (
            <line key={ecart} x1={antennes.x + ecart} y1={Y_DU_SOL - 8} x2={antennes.x + ecart} y2={Y_DU_SOL + 6} />
          ))}
          <line x1={antennes.x - 16} y1={Y_DU_SOL + 6} x2={antennes.x + 16} y2={Y_DU_SOL + 6} />
        </g>

        {grille.debris.map((debris) => {
          const centre = centreDeLaCase(debris, grille.lignes)
          return (
            <path
              key={`${debris.colonne}-${debris.ligne}`}
              className="miroirs-debris"
              d={`M ${centre.x - 9} ${centre.y - 3} L ${centre.x - 2} ${centre.y - 10} L ${centre.x + 9} ${centre.y - 5} L ${centre.x + 6} ${centre.y + 8} L ${centre.x - 6} ${centre.y + 7} Z`}
            />
          )
        })}

        <polyline className={recu ? 'miroirs-faisceau recu' : 'miroirs-faisceau'} points={points.map((point) => `${point.x},${point.y}`).join(' ')} />
        {!recu && <circle className="miroirs-impact" cx={points[points.length - 1].x} cy={points[points.length - 1].y} r={4} />}

        <g className="miroirs-centrale">
          <rect x={source.x - 30} y={source.y - 6} width={22} height={12} />
          <rect x={source.x + 8} y={source.y - 6} width={22} height={12} />
          <circle cx={source.x} cy={source.y} r={7} />
        </g>

        {grille.miroirs.map((miroir, numero) => {
          const centre = centreDeLaCase(miroir, grille.lignes)
          const choisi = numero === miroirChoisi && phase === 'reglage'
          return (
            <g
              key={`${miroir.colonne}-${miroir.ligne}`}
              className={choisi ? 'miroirs-miroir choisi' : 'miroirs-miroir'}
              onClick={(evenement) => cliquerSurUnMiroir(numero, evenement)}
              onContextMenu={(evenement) => cliquerSurUnMiroir(numero, evenement)}
            >
              <rect className="miroirs-cible" x={centre.x - TAILLE / 2 + 2} y={centre.y - TAILLE / 2 + 2} width={TAILLE - 4} height={TAILLE - 4} />
              <line
                className="miroirs-verre"
                x1={centre.x - DEMI_MIROIR}
                y1={centre.y}
                x2={centre.x + DEMI_MIROIR}
                y2={centre.y}
                transform={`rotate(${orientations[numero] * 45} ${centre.x} ${centre.y})`}
              />
              <circle className="miroirs-pivot" cx={centre.x} cy={centre.y} r={2.5} />
            </g>
          )
        })}
      </svg>

      <p className="minijeu-message">{message}</p>

      <div className="minijeu-commandes">
        <button
          type="button"
          className="bouton bouton-principal"
          aria-disabled={phase !== 'reglage'}
          onClick={() => tournerLeMiroir(miroirChoisi, 1)}
        >
          Tourner le miroir
        </button>
        <p id={idDeLAide} className="minijeu-aide">
          <kbd>←</kbd> <kbd>→</kbd> choisir un miroir · <kbd>↑</kbd> ou <kbd>Espace</kbd> +45° · <kbd>↓</kbd> −45°. Un clic tourne
          le miroir, un clic droit dans l'autre sens.
        </p>
      </div>
    </div>
  )
}
