import { useId, useReducer, useRef, useState } from 'react'
import {
  dansLaFenetre,
  ecartSurLeTour,
  largeurDeLaFenetre,
  type DonneesFronde,
  type ReponseFronde,
} from '../../../../shared/miniJeux/fronde'
import { mouvementsReduits } from '../../reglages'
import { touchesDuJeu, useBoucle, useFocusAuDemarrage } from './outils'
import type { PropsDuMiniJeu } from './types'
import './fronde.css'

type Point = { x: number; y: number }

type Phase = 'orbite' | 'vol' | 'fini'

type Vol = {
  points: Point[]
  juste: boolean
}

const TERRE: Point = { x: 92, y: 110 }
const RAYON_DE_LA_TERRE = 19
const RAYON_DE_L_ORBITE = 38
const DISTANCE_DE_LA_LUNE = 380
const RAYON_DE_LA_LUNE = 13
const RAYON_DU_SURVOL = 28

const DUREE_DU_VOL = 2.6
const PAUSE_APRES_LE_VOL = 0.9
const VITESSE_SI_MOUVEMENTS_REDUITS = 0.7

const ETOILES: Point[] = Array.from({ length: 26 }, (_, rang) => ({
  x: (rang * 211) % 560,
  y: (rang * 97 + 31) % 220,
}))

function tourEnRadians(tours: number): number {
  return tours * 2 * Math.PI
}

function pointSurLOrbite(position: number): Point {
  const angle = tourEnRadians(position)
  return {
    x: TERRE.x + RAYON_DE_L_ORBITE * Math.cos(angle),
    y: TERRE.y + RAYON_DE_L_ORBITE * Math.sin(angle),
  }
}

function courbe(depart: Point, controle1: Point, controle2: Point, arrivee: Point): Point[] {
  const points: Point[] = []
  for (let pas = 1; pas <= 40; pas++) {
    const t = pas / 40
    const u = 1 - t
    points.push({
      x: u * u * u * depart.x + 3 * u * u * t * controle1.x + 3 * u * t * t * controle2.x + t * t * t * arrivee.x,
      y: u * u * u * depart.y + 3 * u * u * t * controle1.y + 3 * u * t * t * controle2.y + t * t * t * arrivee.y,
    })
  }
  return points
}

// Les trajectoires sont dessinées la Terre au centre et la Lune à droite, puis tournées vers la vraie Lune.
// Le retour libre : un huit, qui passe derrière la Lune et revient sans moteur.
function trajectoireDuRetourLibre(): Point[] {
  const d = DISTANCE_DE_LA_LUNE
  const r = RAYON_DE_L_ORBITE
  const s = RAYON_DU_SURVOL
  const croisement = { x: 0.55 * d, y: 0 }

  const autourDeLaLune: Point[] = []
  for (let pas = 0; pas <= 30; pas++) {
    const angle = Math.PI / 2 - (pas / 30) * Math.PI
    autourDeLaLune.push({ x: d + s * Math.cos(angle), y: s * Math.sin(angle) })
  }

  return [
    { x: -r, y: 0 },
    ...courbe({ x: -r, y: 0 }, { x: -r, y: -85 }, { x: 0.3 * d, y: -85 }, croisement),
    ...courbe(croisement, { x: 0.8 * d, y: 85 }, { x: d - 50, y: s }, { x: d, y: s }),
    ...autourDeLaLune,
    ...courbe({ x: d, y: -s }, { x: d - 50, y: -s }, { x: 0.8 * d, y: -85 }, croisement),
    ...courbe(croisement, { x: 0.3 * d, y: 85 }, { x: 40, y: 60 }, { x: 0, y: RAYON_DE_LA_TERRE }),
  ]
}

// Un allumage mal placé : une longue ellipse qui ne croise pas la Lune et retombe vers la Terre.
function trajectoireManquee(): Point[] {
  const apogee = 0.8 * DISTANCE_DE_LA_LUNE
  const demiGrandAxe = (apogee + RAYON_DE_L_ORBITE) / 2
  const centre = (apogee - RAYON_DE_L_ORBITE) / 2
  const points: Point[] = []
  for (let pas = 0; pas <= 120; pas++) {
    const angle = Math.PI + (pas / 120) * 2 * Math.PI
    points.push({ x: centre + demiGrandAxe * Math.cos(angle), y: 55 * Math.sin(angle) })
  }
  return points
}

const RETOUR_LIBRE = trajectoireDuRetourLibre()
const TRAJECTOIRE_MANQUEE = trajectoireManquee()

function orienter(points: Point[], tours: number): Point[] {
  const angle = tourEnRadians(tours)
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  return points.map((point) => ({
    x: TERRE.x + point.x * cos - point.y * sin,
    y: TERRE.y + point.x * sin + point.y * cos,
  }))
}

function positionDeLaLune(centreDeLArc: number): Point {
  const angle = tourEnRadians(centreDeLArc - 0.5)
  return {
    x: TERRE.x + DISTANCE_DE_LA_LUNE * Math.cos(angle),
    y: TERRE.y + DISTANCE_DE_LA_LUNE * Math.sin(angle),
  }
}

function cheminDeLArc(centre: number, largeur: number): string {
  const debut = pointSurLOrbite(centre - largeur / 2)
  const fin = pointSurLOrbite(centre + largeur / 2)
  return `M ${debut.x} ${debut.y} A ${RAYON_DE_L_ORBITE} ${RAYON_DE_L_ORBITE} 0 0 1 ${fin.x} ${fin.y}`
}

function enLigne(points: Point[]): string {
  return points.map((point) => `${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(' ')
}

export function Fronde({ donnees, enPause, annoncer, terminer }: PropsDuMiniJeu<DonneesFronde>) {
  const { centres, essais, reussitesNecessaires } = donnees

  const [phase, setPhase] = useState<Phase>('orbite')
  const [essai, setEssai] = useState(0)
  const [reussites, setReussites] = useState(0)
  const [allumages, setAllumages] = useState<number[]>([])
  const [vol, setVol] = useState<Vol | null>(null)
  const [message, setMessage] = useState('')
  const [, redessiner] = useReducer((image: number) => image + 1, 0)

  const position = useRef((centres[0] + 0.5) % 1)
  const tempsDuVol = useRef(0)
  const zone = useFocusAuDemarrage<HTMLDivElement>()
  const idDeLAide = useId()

  const centre = centres[essai]
  const largeur = largeurDeLaFenetre(donnees.largeurInitiale, donnees.retrecissement, reussites)

  function avancer(secondes: number) {
    if (phase === 'orbite') {
      const vitesse = donnees.toursParSeconde * (mouvementsReduits() ? VITESSE_SI_MOUVEMENTS_REDUITS : 1)
      position.current = (position.current + secondes * vitesse) % 1
    } else if (phase === 'vol') {
      tempsDuVol.current += secondes
      if (tempsDuVol.current >= DUREE_DU_VOL + PAUSE_APRES_LE_VOL) {
        tempsDuVol.current = -Infinity
        finirLeVol()
      }
    }
    redessiner()
  }

  useBoucle(avancer, !enPause && phase !== 'fini')

  function allumer() {
    if (phase !== 'orbite' || enPause) {
      return
    }
    const allumage = position.current
    const juste = dansLaFenetre(allumage, centre, largeur)
    const nouvellesReussites = juste ? reussites + 1 : reussites

    let texte = donnees.messageReussi
    if (!juste) {
      texte = ecartSurLeTour(allumage, centre) < 0 ? donnees.messageTropTot : donnees.messageTropTard
    }

    setAllumages([...allumages, allumage])
    setReussites(nouvellesReussites)
    setVol({
      points: juste ? orienter(RETOUR_LIBRE, centre - 0.5) : orienter(TRAJECTOIRE_MANQUEE, allumage - 0.5),
      juste,
    })
    tempsDuVol.current = mouvementsReduits() ? DUREE_DU_VOL : 0
    setPhase('vol')
    setMessage(texte)
    annoncer(`${texte} ${nouvellesReussites} sur ${reussitesNecessaires}.`)
  }

  function finirLeVol() {
    const gagne = reussites >= reussitesNecessaires
    const plusDEssai = essai + 1 >= essais
    if (gagne || plusDEssai) {
      setPhase('fini')
      const reponse: ReponseFronde = { allumages }
      terminer(reponse)
      return
    }
    position.current = (centres[essai + 1] + 0.5) % 1
    setEssai(essai + 1)
    setVol(null)
    setPhase('orbite')
  }

  const lune = positionDeLaLune(centre)
  const avancementDuVol = vol ? Math.min(Math.max(tempsDuVol.current, 0) / DUREE_DU_VOL, 1) : 0
  const pointsParcourus = vol ? vol.points.slice(0, Math.max(1, Math.ceil(avancementDuVol * vol.points.length))) : []
  const capsule = vol ? pointsParcourus[pointsParcourus.length - 1] : pointSurLOrbite(position.current)

  return (
    <div
      ref={zone}
      className="minijeu-zone fronde"
      tabIndex={0}
      aria-describedby={idDeLAide}
      onKeyDown={touchesDuJeu({ ' ': allumer, Enter: allumer })}
    >
      <div className="minijeu-tableau">
        <span>
          Allumages réussis{' '}
          <span className="fronde-reussites" aria-label={`${reussites} sur ${reussitesNecessaires}`}>
            {Array.from({ length: reussitesNecessaires }, (_, rang) => (
              <span key={rang} className={rang < reussites ? 'fronde-pastille pleine' : 'fronde-pastille'} />
            ))}
          </span>
        </span>
        <span>
          Essai {Math.min(essai + 1, essais)} / {essais}
        </span>
      </div>

      <svg
        className="fronde-scene"
        viewBox="0 0 560 220"
        role="img"
        aria-label="La capsule Orion tourne autour de la Terre. L'arc doré marque le moment d'allumer le moteur, la Lune est à droite."
        onPointerDown={allumer}
      >
        {ETOILES.map((etoile, rang) => (
          <circle key={rang} className="fronde-etoile" cx={etoile.x} cy={etoile.y} r={rang % 3 === 0 ? 1.4 : 0.9} />
        ))}

        <circle className="fronde-orbite" cx={TERRE.x} cy={TERRE.y} r={RAYON_DE_L_ORBITE} />
        {phase === 'orbite' && <path className="fronde-fenetre" d={cheminDeLArc(centre, largeur)} />}

        <circle className="fronde-terre" cx={TERRE.x} cy={TERRE.y} r={RAYON_DE_LA_TERRE} />
        <text className="fronde-legende" x={TERRE.x} y={TERRE.y + RAYON_DE_L_ORBITE + 20}>
          Terre
        </text>

        <circle className="fronde-lune" cx={lune.x} cy={lune.y} r={RAYON_DE_LA_LUNE} />
        <text className="fronde-legende a-droite" x={lune.x + RAYON_DU_SURVOL + 8} y={lune.y + 4}>
          Lune
        </text>

        {vol && (
          <polyline
            className={vol.juste ? 'fronde-trajectoire' : 'fronde-trajectoire manquee'}
            points={enLigne(pointsParcourus)}
          />
        )}

        <circle className="fronde-capsule" cx={capsule.x} cy={capsule.y} r={4.5} />
      </svg>

      <p className="minijeu-message">{message}</p>

      <div className="minijeu-commandes">
        <button type="button" className="bouton bouton-principal" aria-disabled={phase !== 'orbite'} onClick={allumer}>
          {donnees.libelleDuBouton}
        </button>
        <p id={idDeLAide} className="minijeu-aide">
          <kbd>Espace</kbd> ou <kbd>Entrée</kbd>, ou un clic sur la scène, quand Orion passe dans l'arc doré.
        </p>
      </div>
    </div>
  )
}
