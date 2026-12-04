import {
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  useEffect,
  useId,
  useReducer,
  useRef,
  useState,
} from 'react'
import {
  DROITE,
  GAUCHE,
  MOTEUR,
  avancerDUnPas,
  descenteDouce,
  enMetresParSeconde,
  glissementDoux,
  issueDeLAtterrissage,
  moduleAuDepart,
  type DonneesAtterrissage,
  type Issue,
  type ReponseAtterrissage,
} from '../../../../shared/miniJeux/atterrissage'
import { useBoucle, useFocusAuDemarrage } from './outils'
import type { PropsDuMiniJeu } from './types'
import './atterrissage.css'

type Phase = 'pret' | 'vol' | 'pose' | 'fini'

const SOL = 198
const SECONDES_AVANT_LE_RESULTAT = 1.8
const PALIERS_ANNONCES = [100, 50, 20]

const COMMANDES_DES_TOUCHES: Record<string, number> = {
  ' ': MOTEUR,
  ArrowUp: MOTEUR,
  ArrowLeft: GAUCHE,
  ArrowRight: DROITE,
}

const MESSAGES: Record<Issue, string> = {
  pose: 'Posé en douceur sur la plateforme.',
  tropVite: 'Choc : le module touche le sol trop vite.',
  derapage: 'Le module glisse de côté en touchant le sol et bascule.',
  horsPiste: 'Le module se pose hors de la plateforme.',
}

const RELIEF =
  'M0 196 L40 192 L90 195 L150 189 L210 194 L270 191 L330 195 L390 190 L450 194 L510 189 L560 193 L560 220 L0 220 Z'
const CRETES = 'M0 150 L60 128 L110 142 L170 118 L240 140 L300 124 L360 146 L430 120 L500 138 L560 126 L560 200 L0 200 Z'

type PropsDuModule = {
  x: number
  y: number
  moteur: boolean
  gauche: boolean
  droite: boolean
}

function ModuleDessine({ x, y, moteur, gauche, droite }: PropsDuModule) {
  return (
    <g className="atterrissage-module" transform={`translate(${x} ${y})`}>
      {moteur && <path className="atterrissage-flamme" d="M-4 -6 L0 10 L4 -6 Z" />}
      {gauche && <path className="atterrissage-jet" d="M9 -16 L17 -14 L9 -12 Z" />}
      {droite && <path className="atterrissage-jet" d="M-9 -16 L-17 -14 L-9 -12 Z" />}
      <path className="atterrissage-pieds" d="M-6 -7 L-10 0 M6 -7 L10 0 M-12 0 H-8 M8 0 H12" />
      <path className="atterrissage-coque" d="M-9 -7 L-7 -20 Q0 -27 7 -20 L9 -7 Z" />
      <circle className="atterrissage-hublot" cx="0" cy="-16" r="2.6" />
    </g>
  )
}

export function Atterrissage({ donnees, enPause, annoncer, terminer }: PropsDuMiniJeu<DonneesAtterrissage>) {
  const [phase, setPhase] = useState<Phase>('pret')
  const [message, setMessage] = useState('Appuyez sur Espace ou une flèche pour commencer la descente.')
  const [, redessiner] = useReducer((image: number) => image + 1, 0)

  const module = useRef(moduleAuDepart(donnees))
  const touches = useRef(0)
  const boutons = useRef(0)
  const derniereCommande = useRef(0)
  const changements = useRef<[number, number][]>([])
  const enRetard = useRef(0)
  const minuteur = useRef(Infinity)
  const paliers = useRef([...PALIERS_ANNONCES])
  const zone = useFocusAuDemarrage<HTMLDivElement>()
  const idDeLAide = useId()

  useEffect(() => {
    if (enPause) {
      touches.current = 0
      boutons.current = 0
    }
  }, [enPause])

  function commandes(): number {
    return touches.current | boutons.current
  }

  function demarrer() {
    if (phase === 'pret' && !enPause) {
      setPhase('vol')
      setMessage('')
      annoncer('Descente commencée.')
    }
  }

  function annoncerLAltitude() {
    const { altitude, vitesseY } = module.current
    if (paliers.current.length > 0 && altitude <= paliers.current[0]) {
      const palier = paliers.current.shift()
      annoncer(`${palier} mètres, descente à ${enMetresParSeconde(vitesseY)}.`)
    }
  }

  function seDeposer() {
    const issue = issueDeLAtterrissage(module.current, donnees)
    const texte = `${MESSAGES[issue]} Contact à ${enMetresParSeconde(module.current.vitesseY)}.`
    setMessage(texte)
    annoncer(texte)
    minuteur.current = SECONDES_AVANT_LE_RESULTAT
    setPhase('pose')
  }

  function voler(secondes: number) {
    const duree = 1 / donnees.pasParSeconde
    enRetard.current += secondes
    while (enRetard.current >= duree && !module.current.auSol) {
      const actuelles = commandes()
      if (actuelles !== derniereCommande.current) {
        changements.current.push([module.current.pas, actuelles])
        derniereCommande.current = actuelles
      }
      module.current = avancerDUnPas(module.current, actuelles, donnees)
      enRetard.current -= duree
    }
    annoncerLAltitude()
    if (module.current.auSol) {
      seDeposer()
    }
  }

  function avancer(secondes: number) {
    if (phase === 'vol') {
      voler(secondes)
    } else if (phase === 'pose') {
      minuteur.current -= secondes
      if (minuteur.current <= 0) {
        minuteur.current = Infinity
        setPhase('fini')
        const reponse: ReponseAtterrissage = { commandes: changements.current }
        terminer(reponse)
      }
    }
    redessiner()
  }

  useBoucle(avancer, !enPause && (phase === 'vol' || phase === 'pose'))

  function surTouche(evenement: KeyboardEvent, enfoncee: boolean) {
    const commande = COMMANDES_DES_TOUCHES[evenement.key]
    if (!commande) {
      return
    }
    evenement.preventDefault()
    evenement.stopPropagation()
    if (enfoncee) {
      touches.current |= commande
      demarrer()
    } else {
      touches.current &= ~commande
    }
  }

  function surSortie(evenement: FocusEvent) {
    if (!evenement.currentTarget.contains(evenement.relatedTarget as Node | null)) {
      touches.current = 0
    }
  }

  function appuyer(evenement: PointerEvent<HTMLButtonElement>, commande: number) {
    evenement.currentTarget.setPointerCapture(evenement.pointerId)
    boutons.current |= commande
    demarrer()
  }

  function relacher(commande: number) {
    boutons.current &= ~commande
  }

  function proprietesDuBouton(commande: number) {
    return {
      type: 'button' as const,
      'aria-disabled': phase === 'pose' || phase === 'fini',
      onPointerDown: (evenement: PointerEvent<HTMLButtonElement>) => appuyer(evenement, commande),
      onPointerUp: () => relacher(commande),
      onPointerCancel: () => relacher(commande),
      onLostPointerCapture: () => relacher(commande),
      onContextMenu: (evenement: MouseEvent<HTMLButtonElement>) => evenement.preventDefault(),
    }
  }

  const { x, altitude, vitesseX, vitesseY, carburant } = module.current
  const actives = phase === 'vol' && carburant > 0 ? commandes() : 0
  const douce = descenteDouce(vitesseY, donnees)
  const glisseDoucement = glissementDoux(vitesseX, donnees)
  const debutDeLaPiste = donnees.piste - donnees.largeurDeLaPiste / 2

  return (
    <div
      ref={zone}
      className="minijeu-zone atterrissage"
      tabIndex={0}
      aria-describedby={idDeLAide}
      onKeyDown={(evenement) => surTouche(evenement, true)}
      onKeyUp={(evenement) => surTouche(evenement, false)}
      onBlur={surSortie}
    >
      <div className="minijeu-tableau">
        <span>Altitude {Math.round(altitude)} m</span>
        <span className={douce ? 'atterrissage-bon' : 'atterrissage-mauvais'}>
          Descente {enMetresParSeconde(Math.min(vitesseY, 0))}
        </span>
        <span className={glisseDoucement ? 'atterrissage-bon' : 'atterrissage-mauvais'}>
          Côté {enMetresParSeconde(vitesseX)}
        </span>
        <span>Carburant {Math.ceil(carburant)} %</span>
      </div>
      <span className="barre-progression atterrissage-reservoir" aria-hidden="true">
        <span
          className="atterrissage-carburant"
          style={{ '--part': carburant / donnees.carburant } as CSSProperties}
        />
      </span>

      <svg
        className="atterrissage-scene"
        viewBox="0 0 560 220"
        role="img"
        aria-label={`Le module est à ${Math.round(altitude)} mètres. La plateforme est ${
          donnees.piste < x ? 'à gauche' : 'à droite'
        }, à ${Math.round(Math.abs(donnees.piste - x))} mètres.`}
      >
        <path className="atterrissage-cretes" d={CRETES} />
        <path className="atterrissage-sol" d={RELIEF} />
        <rect className="atterrissage-piste" x={debutDeLaPiste} y={SOL - 3} width={donnees.largeurDeLaPiste} height={5} />
        <circle className="atterrissage-balise" cx={debutDeLaPiste} cy={SOL - 5} r="2" />
        <circle className="atterrissage-balise" cx={debutDeLaPiste + donnees.largeurDeLaPiste} cy={SOL - 5} r="2" />
        <ellipse className="atterrissage-ombre" cx={x} cy={SOL} rx={10 - altitude / 30} ry="1.6" />
        <ModuleDessine
          x={x}
          y={SOL - altitude}
          moteur={(actives & MOTEUR) !== 0}
          gauche={(actives & GAUCHE) !== 0}
          droite={(actives & DROITE) !== 0}
        />
      </svg>

      <p className="minijeu-message">{message}</p>

      <div className="minijeu-commandes atterrissage-commandes">
        <button className="bouton bouton-discret" aria-label="Glisser à gauche" {...proprietesDuBouton(GAUCHE)}>
          ←
        </button>
        <button className="bouton bouton-principal" {...proprietesDuBouton(MOTEUR)}>
          Moteur
        </button>
        <button className="bouton bouton-discret" aria-label="Glisser à droite" {...proprietesDuBouton(DROITE)}>
          →
        </button>
        <p id={idDeLAide} className="minijeu-aide">
          Maintenez <kbd>Espace</kbd> (ou le bouton) pour freiner, <kbd>←</kbd> <kbd>→</kbd> pour glisser. Vert : vitesse
          sans danger.
        </p>
      </div>
    </div>
  )
}
