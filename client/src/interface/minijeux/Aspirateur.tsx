import { type KeyboardEvent, type PointerEvent, useId, useReducer, useRef, useState } from 'react'
import {
  NOMS_DES_ESPECES,
  arriveeDe,
  demiLargeurDeCapture,
  pointsDe,
  type DonneesAspirateur,
  type Espece,
  type Molecule,
  type ReponseAspirateur,
} from '../../../../shared/miniJeux/aspirateur'
import { touchesDuJeu, useBoucle, useFocusAuDemarrage } from './outils'
import type { PropsDuMiniJeu } from './types'
import './aspirateur.css'

type Statut = 'attente' | 'capturee' | 'passee'

type Retour = {
  x: number
  texte: string
  bon: boolean
  temps: number
}

const LARGEUR = 560
const HAUTEUR = 220
const HAUT_DE_LA_CHUTE = -14
const LIGNE_DU_CAPTEUR = 170
const SOUS_PAS = 0.01
const DUREE_D_UN_RETOUR = 0.8

const NOMS_COMPLETS: Record<Espece, string> = {
  co2: 'CO₂',
  o2: 'Oxygène',
  n2: 'Azote',
}

function hauteurDe(molecule: Molecule, temps: number, dureeDeChute: number): number {
  return HAUT_DE_LA_CHUTE + ((LIGNE_DU_CAPTEUR - HAUT_DE_LA_CHUTE) * (temps - molecule.depart)) / dureeDeChute
}

function Atomes({ espece }: { espece: Espece }) {
  if (espece === 'co2') {
    return (
      <>
        <circle className="aspirateur-atome oxygene" cx={-10} r={4.5} />
        <circle className="aspirateur-atome carbone" r={5.2} />
        <circle className="aspirateur-atome oxygene" cx={10} r={4.5} />
      </>
    )
  }
  const classe = espece === 'o2' ? 'aspirateur-atome oxygene' : 'aspirateur-atome azote'
  return (
    <>
      <circle className={classe} cx={-5} r={4.8} />
      <circle className={classe} cx={5} r={4.8} />
    </>
  )
}

export function Aspirateur({ donnees, enPause, annoncer, terminer }: PropsDuMiniJeu<DonneesAspirateur>) {
  const { molecules, dureeDeChute, vitesseDuCapteur, largeurDuCapteur, scoreNecessaire, secondes } = donnees

  const [fini, setFini] = useState(false)
  const [message, setMessage] = useState('')
  const [, redessiner] = useReducer((image: number) => image + 1, 0)

  const capteur = useRef(LARGEUR / 2)
  const cible = useRef<number | null>(null)
  const sens = useRef({ gauche: false, droite: false })
  const temps = useRef(0)
  const reserve = useRef(0)
  const statuts = useRef<Statut[]>(molecules.map(() => 'attente'))
  const prochaine = useRef(0)
  const captures = useRef<number[]>([])
  const score = useRef(0)
  const erreurs = useRef(0)
  const cailloux = useRef<number[]>([])
  const retours = useRef<Retour[]>([])
  const enCours = useRef(true)

  const zone = useFocusAuDemarrage<HTMLDivElement>()
  const idDeLAide = useId()
  const portee = demiLargeurDeCapture(donnees)

  function deplacerLeCapteur() {
    const { gauche, droite } = sens.current
    let direction = Number(droite) - Number(gauche)
    if (direction === 0 && cible.current !== null) {
      const ecart = cible.current - capteur.current
      direction = Math.abs(ecart) < vitesseDuCapteur * SOUS_PAS ? ecart / (vitesseDuCapteur * SOUS_PAS) : Math.sign(ecart)
    }
    const position = capteur.current + direction * vitesseDuCapteur * SOUS_PAS
    capteur.current = Math.min(LARGEUR - largeurDuCapteur / 2, Math.max(largeurDuCapteur / 2, position))
  }

  function capturer(rang: number) {
    const espece = molecules[rang].espece
    statuts.current[rang] = 'capturee'
    captures.current.push(rang)
    score.current += pointsDe(espece)
    const bon = espece === 'co2'
    retours.current.push({ x: capteur.current, texte: bon ? '+1' : '−1', bon, temps: temps.current })
    if (bon) {
      cailloux.current.push(capteur.current)
      return
    }
    erreurs.current++
    const texte = `${NOMS_COMPLETS[espece]} aspiré : −1. Laissez-le passer.`
    setMessage(texte)
    annoncer(texte)
  }

  function trierLesArrivees() {
    while (prochaine.current < molecules.length) {
      const rang = prochaine.current
      const molecule = molecules[rang]
      if (arriveeDe(molecule, dureeDeChute) > temps.current) {
        return
      }
      if (Math.abs(molecule.x - capteur.current) <= portee) {
        capturer(rang)
      } else {
        statuts.current[rang] = 'passee'
      }
      prochaine.current++
    }
  }

  function avancer(secondesEcoulees: number) {
    reserve.current += secondesEcoulees
    while (reserve.current >= SOUS_PAS && enCours.current) {
      reserve.current -= SOUS_PAS
      temps.current += SOUS_PAS
      deplacerLeCapteur()
      trierLesArrivees()
      if (score.current >= scoreNecessaire || temps.current >= secondes) {
        finir()
      }
    }
    retours.current = retours.current.filter((retour) => temps.current - retour.temps < DUREE_D_UN_RETOUR)
    redessiner()
  }

  useBoucle(avancer, !enPause && !fini)

  function finir() {
    enCours.current = false
    setFini(true)
    const reponse: ReponseAspirateur = { captures: captures.current }
    terminer(reponse)
  }

  function presser(cote: 'gauche' | 'droite') {
    sens.current[cote] = true
    cible.current = null
  }

  function relacher(evenement: KeyboardEvent) {
    if (evenement.key === 'ArrowLeft') {
      sens.current.gauche = false
    }
    if (evenement.key === 'ArrowRight') {
      sens.current.droite = false
    }
  }

  function viser(evenement: PointerEvent<SVGSVGElement>) {
    const cadre = evenement.currentTarget.getBoundingClientRect()
    cible.current = ((evenement.clientX - cadre.left) / cadre.width) * LARGEUR
  }

  const visibles = molecules
    .map((molecule, rang) => ({ molecule, rang, y: hauteurDe(molecule, temps.current, dureeDeChute) }))
    .filter(({ rang, y }) => statuts.current[rang] !== 'capturee' && y > HAUT_DE_LA_CHUTE - 1 && y < HAUTEUR + 20)

  return (
    <div
      ref={zone}
      className="minijeu-zone aspirateur"
      tabIndex={0}
      aria-describedby={idDeLAide}
      onKeyDown={touchesDuJeu({ ArrowLeft: () => presser('gauche'), ArrowRight: () => presser('droite') })}
      onKeyUp={relacher}
      onBlur={() => (sens.current = { gauche: false, droite: false })}
    >
      <div className="minijeu-tableau">
        <span className="aspirateur-score">
          Score {score.current} / {scoreNecessaire}
        </span>
        <span>Erreurs {erreurs.current}</span>
        <span>{Math.max(0, Math.ceil(secondes - temps.current))} s</span>
      </div>

      <svg
        className="aspirateur-scene"
        viewBox={`0 0 ${LARGEUR} ${HAUTEUR}`}
        role="img"
        aria-label="Des molécules tombent du ciel. En bas, le capteur glisse de gauche à droite au-dessus du basalte."
        onPointerDown={viser}
        onPointerMove={viser}
        onPointerLeave={() => (cible.current = null)}
      >
        <rect className="aspirateur-basalte" x={0} y={204} width={LARGEUR} height={16} />
        {cailloux.current.map((x, rang) => (
          <circle key={rang} className="aspirateur-caillou" cx={x + ((rang * 7) % 11) - 5} cy={212} r={3} />
        ))}

        {visibles.map(({ molecule, rang, y }) => (
          <g
            key={rang}
            className={statuts.current[rang] === 'passee' ? 'aspirateur-molecule passee' : 'aspirateur-molecule'}
            transform={`translate(${molecule.x} ${y.toFixed(1)})`}
          >
            <Atomes espece={molecule.espece} />
            <text className={`aspirateur-nom ${molecule.espece}`} y={17}>
              {NOMS_DES_ESPECES[molecule.espece]}
            </text>
          </g>
        ))}

        <g transform={`translate(${capteur.current.toFixed(1)} ${LIGNE_DU_CAPTEUR})`}>
          <path
            className="aspirateur-capteur"
            d={`M ${-largeurDuCapteur / 2} 0 L ${largeurDuCapteur / 2} 0 L ${largeurDuCapteur / 2 - 6} 28 L ${-largeurDuCapteur / 2 + 6} 28 Z`}
          />
          {[-18, -6, 6, 18].map((x) => (
            <line key={x} className="aspirateur-grille" x1={x} y1={5} x2={x * 0.8} y2={23} />
          ))}
        </g>

        {retours.current.map((retour, rang) => (
          <text
            key={`${retour.temps}-${rang}`}
            className={retour.bon ? 'aspirateur-retour' : 'aspirateur-retour faux'}
            x={retour.x}
            y={LIGNE_DU_CAPTEUR - 8}
          >
            {retour.texte}
          </text>
        ))}
      </svg>

      <p className="minijeu-message">{message}</p>

      <p id={idDeLAide} className="minijeu-aide">
        <kbd>←</kbd> <kbd>→</kbd> déplacent le capteur, ou la souris (le doigt) au-dessus de la scène.
      </p>
    </div>
  )
}
