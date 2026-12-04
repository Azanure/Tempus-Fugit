import { useEffect, useRef, useState } from 'react'
import { useEtat } from '../etat'
import { useFichesLues } from '../fichesLues'
import { type EtapeDuGuide, etapeAtteinte, etapeDuGuide } from '../guide'
import { positionDuJoueur } from '../monde/positionDuJoueur'
import { visiteurDisponible } from '../recit'
import { type Conseil, prochainConseil, type Situation, useTutoriel } from '../tutoriel'
import './tutoriel.css'

const DUREE_D_UN_CONSEIL = 10_000
const PAUSE_ENTRE_DEUX_CONSEILS = 1500
const INTERVALLE = 250

type ConseilAffiche = {
  conseil: Conseil
  texte: string
}

export function situationActuelle(): Situation {
  const { visiteur, oeuvres, cible, visiteSansVerrou } = useEtat.getState()
  const fichesLues = visiteur ? (useFichesLues.getState().parVisiteur[visiteur.code]?.length ?? 0) : 0
  return {
    visiteur,
    oeuvres,
    cible,
    sansVerrou: visiteSansVerrou,
    fichesLues,
    vus: useTutoriel.getState().vus,
  }
}

// Une étape facultative du guide est franchie dès que le visiteur arrive devant.
function noterLEtapeAtteinte() {
  const { visiteur, cible } = useEtat.getState()
  const etape = etapeDuGuide(visiteur, useTutoriel.getState().vus)
  if (etape && etapeAtteinte(etape, cible)) {
    useTutoriel.getState().noterCommeVu(etape.id)
  }
}

// Les conseils ne bloquent rien : ils s'affichent quelques secondes, et seulement quand le visiteur est libre.
export function Tutoriel() {
  const masque = useTutoriel((tutoriel) => tutoriel.masque)
  const vus = useTutoriel((tutoriel) => tutoriel.vus)
  const visiteur = useEtat((etat) => etat.visiteur)
  const [affiche, setAffiche] = useState<ConseilAffiche | null>(null)
  const [visible, setVisible] = useState(false)
  const temps = useRef({ ecoule: 0, attente: 0 })
  const fermerLeConseil = useRef<() => void>(() => {})

  const etape = etapeDuGuide(visiteur, vus)

  useEffect(() => {
    let enCours: ConseilAffiche | null = null

    function passerAuSuivant() {
      if (enCours) {
        useTutoriel.getState().noterCommeVu(enCours.conseil.id)
      }
      enCours = null
      temps.current = { ecoule: 0, attente: 0 }
      setAffiche(null)
    }

    function avancer() {
      const disponible = visiteurDisponible()
      setVisible(disponible)
      if (!disponible) {
        return
      }

      noterLEtapeAtteinte()
      if (masque) {
        return
      }

      if (enCours) {
        temps.current.ecoule += INTERVALLE
        if (temps.current.ecoule >= DUREE_D_UN_CONSEIL) {
          passerAuSuivant()
        }
        return
      }

      temps.current.attente += INTERVALLE
      if (temps.current.attente < PAUSE_ENTRE_DEUX_CONSEILS) {
        return
      }
      const situation = situationActuelle()
      const conseil = prochainConseil(situation)
      if (conseil) {
        enCours = { conseil, texte: conseil.texte(situation) }
        temps.current.ecoule = 0
        setAffiche(enCours)
      }
    }

    if (masque) {
      setAffiche(null)
    }
    const intervalle = window.setInterval(avancer, INTERVALLE)
    fermerLeConseil.current = passerAuSuivant
    return () => window.clearInterval(intervalle)
  }, [masque])

  return (
    <div className="tutoriel" role="status" aria-live="polite">
      {etape && visible && <CarteDuGuide etape={etape} />}

      {affiche && visible && !masque && (
        <div key={affiche.conseil.id} className="tutoriel-conseil">
          <p className="tutoriel-theme">Conseil · {affiche.conseil.theme}</p>
          <p className="tutoriel-texte">{affiche.texte}</p>
          <div className="tutoriel-actions">
            <button className="bouton bouton-discret" onClick={() => fermerLeConseil.current()}>
              Compris
            </button>
            <button className="bouton bouton-discret" onClick={() => useTutoriel.getState().masquer()}>
              Masquer les conseils
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function CarteDuGuide({ etape }: { etape: EtapeDuGuide }) {
  return (
    <div key={etape.id} className="tutoriel-conseil tutoriel-guide">
      <BoussoleDuGuide x={etape.x} z={etape.z} />
      <div>
        <p className="tutoriel-theme">
          {etape.titre}
          {etape.facultative && <span className="tutoriel-facultatif"> · facultatif</span>}
        </p>
        <p className="tutoriel-texte">{etape.texte}</p>
        {etape.facultative && (
          <div className="tutoriel-actions">
            <button className="bouton bouton-discret" onClick={() => useTutoriel.getState().noterCommeVu(etape.id)}>
              Passer
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

// Une flèche qui tourne vers la destination, selon où regarde le visiteur, et la distance qui reste.
function BoussoleDuGuide({ x, z }: { x: number; z: number }) {
  const fleche = useRef<HTMLSpanElement>(null)
  const [distance, setDistance] = useState(0)

  useEffect(() => {
    let image = 0

    function orienter() {
      const versX = x - positionDuJoueur.x
      const versZ = z - positionDuJoueur.z
      const longueurDuRegard = Math.hypot(positionDuJoueur.regardX, positionDuJoueur.regardZ) || 1
      const devantX = positionDuJoueur.regardX / longueurDuRegard
      const devantZ = positionDuJoueur.regardZ / longueurDuRegard

      const devant = versX * devantX + versZ * devantZ
      const aDroite = versX * -devantZ + versZ * devantX
      const angle = Math.atan2(aDroite, devant)

      if (fleche.current) {
        fleche.current.style.rotate = `${angle}rad`
      }
      setDistance(Math.round(Math.hypot(versX, versZ)))
      image = requestAnimationFrame(orienter)
    }

    image = requestAnimationFrame(orienter)
    return () => cancelAnimationFrame(image)
  }, [x, z])

  return (
    <div className="tutoriel-boussole" aria-hidden="true">
      <span ref={fleche} className="tutoriel-fleche">
        ↑
      </span>
      <span className="tutoriel-distance">{distance} m</span>
    </div>
  )
}
