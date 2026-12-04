import { type CSSProperties, useEffect, useId, useRef } from 'react'
import { mouvementsReduits } from '../reglages'
import './casino.css'

const JETONS_AFFICHES_AU_MAXIMUM = 12

export function pauseDramatique(millisecondes: number): Promise<void> {
  if (mouvementsReduits()) {
    return Promise.resolve()
  }
  return new Promise((resolve) => window.setTimeout(resolve, millisecondes))
}

export type MouvementDesJetons = 'pose' | 'vers-joueur' | 'vers-banque'

type PropsPile = {
  nombre: number
  legende?: string
  mouvement?: MouvementDesJetons
  couleur?: 'rouge' | 'encre' | 'laiton'
}

export function PileDeJetons({ nombre, legende, mouvement = 'pose', couleur = 'rouge' }: PropsPile) {
  const jetons = Math.min(nombre, JETONS_AFFICHES_AU_MAXIMUM)

  return (
    <div className={`pile-de-jetons pile-de-jetons-${mouvement} jetons-${couleur}`}>
      <div className="pile-de-jetons-empilement" aria-hidden="true">
        {Array.from({ length: jetons }, (_, position) => (
          <span key={position} className="jeton" style={{ '--position': position } as CSSProperties} />
        ))}
      </div>
      {legende && <span className="pile-de-jetons-legende">{legende}</span>}
    </div>
  )
}

const BILLETS_QUI_VOLENT = [
  { x: -150, y: -70, rotation: -40 },
  { x: -95, y: -120, rotation: 25 },
  { x: -40, y: -140, rotation: -15 },
  { x: 20, y: -135, rotation: 35 },
  { x: 80, y: -125, rotation: -25 },
  { x: 140, y: -80, rotation: 50 },
  { x: -120, y: 10, rotation: 70 },
  { x: 130, y: 5, rotation: -60 },
  { x: -60, y: -60, rotation: 10 },
  { x: 60, y: -55, rotation: -10 },
]

export function EclatDeGain() {
  return (
    <div className="eclat-de-gain" aria-hidden="true">
      <span className="eclat-de-gain-lumiere" />
      {BILLETS_QUI_VOLENT.map((billet, position) => (
        <span
          key={position}
          className="billet-qui-vole"
          style={
            {
              '--x': `${billet.x}px`,
              '--y': `${billet.y}px`,
              '--rotation': `${billet.rotation}deg`,
              '--position': position,
            } as CSSProperties
          }
        />
      ))}
    </div>
  )
}

export type HumeurDArchive = 'attentive' | 'calcule' | 'satisfaite' | 'vexee'

const AMPLITUDE_DU_REGARD = 7

export function OeilDArchive({ humeur }: { humeur: HumeurDArchive }) {
  const refOeil = useRef<SVGSVGElement>(null)
  const idDuContour = useId()
  const idDeLIris = useId()

  useEffect(() => {
    const suivreLeRegard = (evenement: PointerEvent) => {
      const oeil = refOeil.current
      if (!oeil || mouvementsReduits()) {
        return
      }
      const cadre = oeil.getBoundingClientRect()
      const ecartX = (evenement.clientX - (cadre.left + cadre.width / 2)) / 160
      const ecartY = (evenement.clientY - (cadre.top + cadre.height / 2)) / 220
      const borner = (valeur: number) => Math.max(-1, Math.min(1, valeur))
      oeil.style.setProperty('--regard-x', `${borner(ecartX) * AMPLITUDE_DU_REGARD}px`)
      oeil.style.setProperty('--regard-y', `${borner(ecartY) * (AMPLITUDE_DU_REGARD / 2.5)}px`)
    }
    window.addEventListener('pointermove', suivreLeRegard)
    return () => window.removeEventListener('pointermove', suivreLeRegard)
  }, [])

  return (
    <svg ref={refOeil} className={`oeil-d-archive oeil-${humeur}`} viewBox="0 0 100 50" aria-hidden="true">
      <defs>
        <clipPath id={idDuContour}>
          <path d="M4 25 Q50 -9 96 25 Q50 59 4 25 Z" />
        </clipPath>
        <radialGradient id={idDeLIris}>
          <stop offset="0%" stopColor="#f3e2b8" />
          <stop offset="55%" stopColor="#c9a467" />
          <stop offset="100%" stopColor="#7a5a2b" />
        </radialGradient>
      </defs>

      <path className="oeil-blanc" d="M4 25 Q50 -9 96 25 Q50 59 4 25 Z" />

      <g clipPath={`url(#${idDuContour})`}>
        <g className="oeil-regard">
          <g className="oeil-iris">
            <circle cx="50" cy="25" r="14" fill={`url(#${idDeLIris})`} />
            <circle className="oeil-rouages" cx="50" cy="25" r="10.5" />
            <circle className="oeil-pupille" cx="50" cy="25" r="5.5" />
            <circle className="oeil-reflet" cx="46.5" cy="21.5" r="1.8" />
          </g>
        </g>
        <rect className="oeil-paupiere-haute" x="0" y="-25" width="100" height="50" />
        <rect className="oeil-paupiere-basse" x="0" y="50" width="100" height="50" />
      </g>

      <path className="oeil-contour" d="M4 25 Q50 -9 96 25 Q50 59 4 25 Z" />
    </svg>
  )
}
