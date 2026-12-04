import { useEffect, useId, useReducer, useRef, useState } from 'react'
import {
  BAS,
  COTES,
  DROITE,
  GAUCHE,
  HAUT,
  casesAlimentees,
  maisonsEclairees,
  tourner,
  type CaseDuCircuit,
  type DonneesCircuitAuSel,
  type ReponseCircuitAuSel,
} from '../../../../shared/miniJeux/circuitAuSel'
import { touchesDuJeu, useBoucle, useFocusAuDemarrage } from './outils'
import type { PropsDuMiniJeu } from './types'
import './circuitAuSel.css'

type Phase = 'jeu' | 'fini'

const COTE_DE_CASE = 52
const MARGE = 6
const CENTRE = COTE_DE_CASE / 2
const DELAI_AVANT_LA_FIN = 1000

const CIEL = { x: 292, y: MARGE, largeur: 256, hauteur: 208 }
const HORIZON = CIEL.y + CIEL.hauteur - 34

const BOUTS_DES_FILS: Record<number, { x: number; y: number }> = {
  [HAUT]: { x: CENTRE, y: 0 },
  [DROITE]: { x: COTE_DE_CASE, y: CENTRE },
  [BAS]: { x: CENTRE, y: COTE_DE_CASE },
  [GAUCHE]: { x: 0, y: CENTRE },
}

const ETOILES = Array.from({ length: 14 }, (_, rang) => ({
  x: CIEL.x + 12 + ((rang * 73) % (CIEL.largeur - 24)),
  y: CIEL.y + 10 + ((rang * 41) % 110),
}))

function minutesEtSecondes(secondes: number): string {
  const entieres = Math.max(0, Math.ceil(secondes))
  return `${Math.floor(entieres / 60)}:${String(entieres % 60).padStart(2, '0')}`
}

function decrireLaCase(uneCase: CaseDuCircuit, alimentee: boolean): string {
  if (uneCase.genre === 'batterie') {
    return 'la batterie'
  }
  if (uneCase.genre === 'maison') {
    return alimentee ? 'une maison éclairée' : 'une maison dans le noir'
  }
  return alimentee ? 'un fil sous tension' : 'un fil sans courant'
}

function legendeDuVillage(eclairees: number, maisons: number): string {
  const dansLeNoir = maisons - eclairees
  if (dansLeNoir === 0) {
    return 'Tout le village est éclairé'
  }
  return `Encore ${dansLeNoir} maison${dansLeNoir > 1 ? 's' : ''} dans le noir`
}

function Fils({ connexions }: { connexions: number }) {
  return (
    <>
      {COTES.filter((cote) => connexions & cote).map((cote) => (
        <line key={cote} x1={CENTRE} y1={CENTRE} x2={BOUTS_DES_FILS[cote].x} y2={BOUTS_DES_FILS[cote].y} />
      ))}
      <circle cx={CENTRE} cy={CENTRE} r={4} />
    </>
  )
}

function Batterie() {
  return (
    <g className="circuitsel-batterie">
      <rect x={CENTRE - 17} y={CENTRE - 11} width={34} height={22} rx={2} />
      <rect className="circuitsel-borne" x={CENTRE + 17} y={CENTRE - 4} width={4} height={8} />
      <text x={CENTRE} y={CENTRE + 4}>
        Na
      </text>
    </g>
  )
}

function Maison({ eclairee }: { eclairee: boolean }) {
  return (
    <g className={eclairee ? 'circuitsel-maison eclairee' : 'circuitsel-maison'}>
      <path d={`M ${CENTRE - 14} ${CENTRE - 2} L ${CENTRE} ${CENTRE - 15} L ${CENTRE + 14} ${CENTRE - 2} Z`} />
      <rect x={CENTRE - 11} y={CENTRE - 2} width={22} height={17} />
      <rect className="circuitsel-fenetre" x={CENTRE - 4} y={CENTRE + 2} width={8} height={7} />
    </g>
  )
}

export function CircuitAuSel({ donnees, enPause, annoncer, terminer }: PropsDuMiniJeu<DonneesCircuitAuSel>) {
  const { colonnes, lignes, secondes } = donnees

  const [tours, setTours] = useState<number[]>(() => donnees.cases.map(() => 0))
  const [curseur, setCurseur] = useState(() => donnees.cases.findIndex((uneCase) => uneCase.genre === 'batterie'))
  const [phase, setPhase] = useState<Phase>('jeu')
  const [message, setMessage] = useState('')
  const [, redessiner] = useReducer((image: number) => image + 1, 0)

  const tempsEcoule = useRef(0)
  const fin = useRef(0)
  const zone = useFocusAuDemarrage<HTMLDivElement>()
  const idDeLAide = useId()

  useEffect(() => () => window.clearTimeout(fin.current), [])

  const cases = donnees.cases.map((uneCase, position) => ({
    ...uneCase,
    connexions: tourner(uneCase.connexions, tours[position]),
  }))
  const alimentees = casesAlimentees(cases, colonnes, lignes)
  const maisons = cases.filter((uneCase) => uneCase.genre === 'maison').length
  const eclairees = maisonsEclairees(cases, alimentees)

  function reponse(toursFinaux: number[]): ReponseCircuitAuSel {
    return { quarts: toursFinaux.map((nombre) => nombre % 4) }
  }

  function avancer(secondesEcoulees: number) {
    const avant = tempsEcoule.current
    tempsEcoule.current = Math.min(avant + secondesEcoulees, secondes)
    if (avant < secondes && tempsEcoule.current >= secondes) {
      setPhase('fini')
      setMessage('La nuit est tombée.')
      annoncer(`La nuit est tombée. ${eclairees} maisons sur ${maisons} éclairées.`)
      terminer(reponse(tours))
    }
    redessiner()
  }

  useBoucle(avancer, !enPause && phase === 'jeu')

  function tournerLaCase(position: number) {
    if (phase !== 'jeu' || enPause) {
      return
    }
    setCurseur(position)
    if (donnees.cases[position].genre !== 'fil') {
      setMessage('La batterie et les maisons ne tournent pas : tournez les fils.')
      return
    }
    const nouveauxTours = tours.map((nombre, rang) => (rang === position ? nombre + 1 : nombre))
    setTours(nouveauxTours)

    const nouvellesCases = donnees.cases.map((uneCase, rang) => ({
      ...uneCase,
      connexions: tourner(uneCase.connexions, nouveauxTours[rang]),
    }))
    const nouvellesEclairees = maisonsEclairees(nouvellesCases, casesAlimentees(nouvellesCases, colonnes, lignes))
    if (nouvellesEclairees === eclairees) {
      setMessage('')
      return
    }
    const s = nouvellesEclairees > 1 ? 's' : ''
    const texte = `${nouvellesEclairees} maison${s} sur ${maisons} éclairée${s}.`
    annoncer(texte)
    setMessage(texte)
    if (nouvellesEclairees === maisons) {
      setPhase('fini')
      setMessage('Toutes les maisons sont éclairées.')
      fin.current = window.setTimeout(() => terminer(reponse(nouveauxTours)), DELAI_AVANT_LA_FIN)
    }
  }

  function deplacer(colonnesEnPlus: number, lignesEnPlus: number) {
    const colonne = Math.min(Math.max((curseur % colonnes) + colonnesEnPlus, 0), colonnes - 1)
    const ligne = Math.min(Math.max(Math.floor(curseur / colonnes) + lignesEnPlus, 0), lignes - 1)
    const position = ligne * colonnes + colonne
    setCurseur(position)
    annoncer(`Ligne ${ligne + 1}, colonne ${colonne + 1} : ${decrireLaCase(cases[position], alimentees[position])}.`)
  }

  const partDeLaJournee = tempsEcoule.current / secondes
  const soleil = {
    x: CIEL.x + 40 + partDeLaJournee * (CIEL.largeur - 80),
    y: CIEL.y + 40 + partDeLaJournee * (HORIZON - CIEL.y - 30),
  }

  return (
    <div
      ref={zone}
      className="minijeu-zone circuitsel"
      tabIndex={0}
      aria-describedby={idDeLAide}
      onKeyDown={touchesDuJeu({
        ArrowUp: () => deplacer(0, -1),
        ArrowDown: () => deplacer(0, 1),
        ArrowLeft: () => deplacer(-1, 0),
        ArrowRight: () => deplacer(1, 0),
        ' ': () => tournerLaCase(curseur),
        Enter: () => tournerLaCase(curseur),
      })}
    >
      <div className="minijeu-tableau">
        <span>
          Maisons éclairées {eclairees} / {maisons}
        </span>
        <span>Nuit dans {minutesEtSecondes(secondes - tempsEcoule.current)}</span>
      </div>

      <svg
        className="circuitsel-scene"
        viewBox="0 0 560 220"
        role="img"
        aria-label={`Un circuit de ${colonnes} colonnes et ${lignes} lignes. ${eclairees} maisons sur ${maisons} sont éclairées.`}
      >
        {cases.map((uneCase, position) => {
          const x = MARGE + (position % colonnes) * COTE_DE_CASE
          const y = MARGE + Math.floor(position / colonnes) * COTE_DE_CASE
          const alimentee = alimentees[position]
          return (
            <g
              key={position}
              transform={`translate(${x} ${y})`}
              className={uneCase.genre === 'fil' ? 'circuitsel-case tournante' : 'circuitsel-case'}
              onPointerDown={() => tournerLaCase(position)}
            >
              <rect className="circuitsel-fond" width={COTE_DE_CASE} height={COTE_DE_CASE} />
              <g
                className={alimentee ? 'circuitsel-fils alimentes' : 'circuitsel-fils'}
                style={{ transform: `rotate(${tours[position] * 90}deg)` }}
              >
                <rect className="circuitsel-cadre" width={COTE_DE_CASE} height={COTE_DE_CASE} />
                <Fils connexions={donnees.cases[position].connexions} />
              </g>
              {uneCase.genre === 'batterie' && <Batterie />}
              {uneCase.genre === 'maison' && <Maison eclairee={alimentee} />}
            </g>
          )
        })}

        <rect
          className="circuitsel-curseur"
          x={MARGE + (curseur % colonnes) * COTE_DE_CASE + 2}
          y={MARGE + Math.floor(curseur / colonnes) * COTE_DE_CASE + 2}
          width={COTE_DE_CASE - 4}
          height={COTE_DE_CASE - 4}
        />

        <defs>
          <linearGradient id="circuitsel-degrade" x1="0" y1="0" x2="0" y2="1">
            <stop className="circuitsel-ciel-haut" offset="0" />
            <stop className="circuitsel-ciel-bas" offset="1" />
          </linearGradient>
        </defs>
        <rect className="circuitsel-ciel" x={CIEL.x} y={CIEL.y} width={CIEL.largeur} height={CIEL.hauteur} />
        <rect
          className="circuitsel-nuit"
          x={CIEL.x}
          y={CIEL.y}
          width={CIEL.largeur}
          height={CIEL.hauteur}
          style={{ opacity: partDeLaJournee * 0.55 }}
        />
        {partDeLaJournee > 0.6 &&
          ETOILES.map((etoile, rang) => (
            <circle key={rang} className="circuitsel-etoile" cx={etoile.x} cy={etoile.y} r={1.2} />
          ))}
        <circle className="circuitsel-soleil" cx={soleil.x} cy={soleil.y} r={16} />
        <rect
          className="circuitsel-sol"
          x={CIEL.x}
          y={HORIZON}
          width={CIEL.largeur}
          height={CIEL.y + CIEL.hauteur - HORIZON}
        />
        {Array.from({ length: maisons }, (_, rang) => {
          const xDeLaMaison = CIEL.x + ((rang + 1) * CIEL.largeur) / (maisons + 1) - CENTRE * 0.8
          return (
            <g key={rang} transform={`translate(${xDeLaMaison} ${HORIZON - 33}) scale(0.8)`}>
              <Maison eclairee={rang < eclairees} />
            </g>
          )
        })}
        <text className="circuitsel-legende" x={CIEL.x + CIEL.largeur / 2} y={HORIZON + 22}>
          {legendeDuVillage(eclairees, maisons)}
        </text>
      </svg>

      <p className="minijeu-message">{message}</p>

      <p id={idDeLAide} className="minijeu-aide">
        Un clic sur un fil le tourne d'un quart de tour. Au clavier : <kbd>←</kbd> <kbd>↑</kbd> <kbd>→</kbd> <kbd>↓</kbd>{' '}
        pour choisir une case, <kbd>Espace</kbd> pour la tourner.
      </p>
    </div>
  )
}
