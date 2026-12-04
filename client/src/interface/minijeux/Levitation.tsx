import { type PointerEvent, useId, useReducer, useRef, useState } from 'react'
import {
  vitesseA,
  voieA,
  type ChangementDeVoie,
  type DonneesLevitation,
  type ObjetSurLaVoie,
  type ReponseLevitation,
} from '../../../../shared/miniJeux/levitation'
import { useMouvementsReduits } from '../../reglages'
import { touchesDuJeu, useBoucle, useFocusAuDemarrage } from './outils'
import type { PropsDuMiniJeu } from './types'
import './levitation.css'

type Phase = 'course' | 'fini'

type Issue = 'evite' | 'choc' | 'capte'

const HAUTEUR_DE_LA_SCENE = 200
const ORDONNEES_DES_VOIES = [46, 98, 150]
const AVANT_DU_TRAIN = 150
const PIXELS_PAR_METRE = 10
const RALENTI_SI_MOUVEMENTS_REDUITS = 0.75

const NOMS_DES_VOIES = ['voie du haut', 'voie du milieu', 'voie du bas']

function abscisse(distanceDeLObjet: number, distanceDuTrain: number): number {
  return AVANT_DU_TRAIN + (distanceDeLObjet - distanceDuTrain) * PIXELS_PAR_METRE
}

function Objet({ objet, x, issue }: { objet: ObjetSurLaVoie; x: number; issue: Issue | undefined }) {
  const y = ORDONNEES_DES_VOIES[objet.voie]
  if (objet.genre === 'energie') {
    if (issue === 'capte') {
      return null
    }
    return (
      <g className="levitation-energie" transform={`translate(${x} ${y})`}>
        <circle r="9" />
        <path d="M 1 -6 L -3 1 L 1 1 L -1 6 L 4 -1 L 0 -1 Z" />
      </g>
    )
  }
  return (
    <rect
      className={issue === 'choc' ? 'levitation-obstacle touche' : 'levitation-obstacle'}
      x={x - 8}
      y={y - 13}
      width="16"
      height="26"
      rx="2"
    />
  )
}

export function Levitation({ donnees, enPause, annoncer, terminer }: PropsDuMiniJeu<DonneesLevitation>) {
  const { objets, longueur, voies, voieDeDepart, chocsPermis, energieNecessaire, kmhParMetreParSeconde } = donnees

  const [phase, setPhase] = useState<Phase>('course')
  const [message, setMessage] = useState('')
  const [, redessiner] = useReducer((image: number) => image + 1, 0)

  const distance = useRef(0)
  const voie = useRef(voieDeDepart)
  const ordonneeDuTrain = useRef(ORDONNEES_DES_VOIES[voieDeDepart])
  const changements = useRef<ChangementDeVoie[]>([])
  const issues = useRef<(Issue | undefined)[]>([])
  const chocs = useRef(0)
  const energie = useRef(0)
  const arrivee = useRef(false)
  const zone = useFocusAuDemarrage<HTMLDivElement>()
  const idDeLAide = useId()
  const reduits = useMouvementsReduits()

  function dire(texte: string) {
    setMessage(texte)
    annoncer(texte)
  }

  function finir(texte: string) {
    distance.current = Math.min(distance.current, longueur)
    arrivee.current = true
    setPhase('fini')
    dire(texte)
    const reponse: ReponseLevitation = { changements: changements.current }
    terminer(reponse)
  }

  function rencontrer(rang: number): boolean {
    const objet = objets[rang]
    const memeVoie = voieA(objet.distance, changements.current, voieDeDepart) === objet.voie
    if (!memeVoie) {
      issues.current[rang] = 'evite'
      return false
    }
    if (objet.genre === 'energie') {
      issues.current[rang] = 'capte'
      energie.current++
      if (energie.current === energieNecessaire) {
        dire("Assez d'énergie pour arriver en gare. Elle ne se perdra pas.")
      }
      return false
    }
    issues.current[rang] = 'choc'
    chocs.current++
    if (chocs.current > chocsPermis) {
      finir("Troisième choc : le train s'arrête.")
      return true
    }
    dire(`Choc ! ${chocs.current} sur ${chocsPermis} permis.`)
    return false
  }

  function avancer(secondes: number) {
    if (arrivee.current) {
      return
    }
    const vitesse = vitesseA(distance.current, donnees) * (reduits ? RALENTI_SI_MOUVEMENTS_REDUITS : 1)
    distance.current += vitesse * secondes

    for (const [rang, objet] of objets.entries()) {
      if (issues.current[rang] || objet.distance > distance.current) {
        continue
      }
      if (rencontrer(rang)) {
        return
      }
    }
    if (distance.current >= longueur) {
      finir('En gare !')
      return
    }

    const cible = ORDONNEES_DES_VOIES[voie.current]
    const suivi = reduits ? 1 : Math.min(1, secondes * 18)
    ordonneeDuTrain.current += (cible - ordonneeDuTrain.current) * suivi
    redessiner()
  }

  useBoucle(avancer, !enPause && phase === 'course')

  function changerDeVoie(sens: number) {
    const nouvelle = voie.current + sens
    if (arrivee.current || enPause || nouvelle < 0 || nouvelle >= voies) {
      return
    }
    voie.current = nouvelle
    const distanceDuChangement = Math.floor(distance.current * 100) / 100
    changements.current = [...changements.current, { distance: distanceDuChangement, voie: nouvelle }]
    annoncer(NOMS_DES_VOIES[nouvelle])
  }

  function cliquer(evenement: PointerEvent<SVGSVGElement>) {
    const cadre = evenement.currentTarget.getBoundingClientRect()
    const y = ((evenement.clientY - cadre.top) / cadre.height) * HAUTEUR_DE_LA_SCENE
    changerDeVoie(y < ordonneeDuTrain.current ? -1 : 1)
  }

  const vitesseAffichee = Math.round(vitesseA(distance.current, donnees) * kmhParMetreParSeconde)
  const decalageDesTraverses = reduits ? 0 : -(distance.current * PIXELS_PAR_METRE) % 40
  const avancement = Math.min(distance.current / longueur, 1)
  const xDeLaGare = abscisse(longueur, distance.current)

  return (
    <div
      ref={zone}
      className="minijeu-zone levitation"
      tabIndex={0}
      aria-describedby={idDeLAide}
      onKeyDown={touchesDuJeu({
        ArrowUp: () => changerDeVoie(-1),
        ArrowDown: () => changerDeVoie(1),
        z: () => changerDeVoie(-1),
        w: () => changerDeVoie(-1),
        s: () => changerDeVoie(1),
      })}
    >
      <div className="minijeu-tableau">
        <span className={energie.current >= energieNecessaire ? 'levitation-compte assez' : 'levitation-compte'}>
          Énergie, sans perte : {energie.current} / {energieNecessaire}
        </span>
        <span className={chocs.current >= chocsPermis ? 'levitation-compte limite' : 'levitation-compte'}>
          Chocs : {chocs.current} / {chocsPermis} permis
        </span>
        <span>{vitesseAffichee} km/h</span>
      </div>

      <svg
        className="levitation-scene"
        viewBox={`0 0 560 ${HAUTEUR_DE_LA_SCENE}`}
        role="img"
        aria-label="Un train en lévitation file sur trois voies. Des obstacles et des charges d'énergie arrivent par la droite."
        onPointerDown={cliquer}
      >
        {ORDONNEES_DES_VOIES.map((y) => (
          <g key={y}>
            <line className="levitation-guide" x1="0" y1={y + 16} x2="560" y2={y + 16} />
            <line
              className="levitation-traverses"
              x1="0"
              y1={y + 20}
              x2="560"
              y2={y + 20}
              strokeDashoffset={decalageDesTraverses}
            />
          </g>
        ))}

        {xDeLaGare < 600 && (
          <g className="levitation-gare">
            <rect x={xDeLaGare} y="18" width="60" height="168" />
            <text x={xDeLaGare + 30} y="12">
              Gare
            </text>
          </g>
        )}

        {objets.map((objet, rang) => {
          const x = abscisse(objet.distance, distance.current)
          if (x < -20 || x > 580) {
            return null
          }
          return <Objet key={rang} objet={objet} x={x} issue={issues.current[rang]} />
        })}

        <g className="levitation-train" transform={`translate(${AVANT_DU_TRAIN} ${ordonneeDuTrain.current.toFixed(1)})`}>
          <path className="levitation-champ" d="M -96 12 H -4 M -96 15 H -4" />
          <path className="levitation-caisse" d="M -100 8 V -8 Q -100 -12 -96 -12 H -30 Q -6 -12 4 4 Q 6 8 0 8 Z" />
          <path className="levitation-bande" d="M -100 2 H 2" />
          <path className="levitation-vitre" d="M -24 -8 Q -10 -8 -3 -1 H -24 Z" />
        </g>

        <rect className="levitation-parcours" x="20" y="191" width="520" height="4" rx="2" />
        <rect className="levitation-parcouru" x="20" y="191" width={520 * avancement} height="4" rx="2" />
      </svg>

      <p className="minijeu-message">{message}</p>

      <p id={idDeLAide} className="minijeu-aide">
        <kbd>↑</kbd> <kbd>↓</kbd>, ou un clic au-dessus ou au-dessous du train, pour changer de voie.
      </p>
    </div>
  )
}
