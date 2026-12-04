import { type CSSProperties, useId, useReducer, useRef, useState } from 'react'
import {
  PASSERELLES_MAXIMUM_PAR_LIAISON,
  citeAchevee,
  croiseUneLiaison,
  memesPlateformes,
  nombreDeQuartiers,
  passerellesPosees,
  plateformesCompletes,
  sontVoisines,
  type DonneesPasserelles,
  type Liaison,
  type ReponsePasserelles,
} from '../../../../shared/miniJeux/passerelles'
import { useMouvementsReduits } from '../../reglages'
import { touchesDuJeu, useBoucle, useFocusAuDemarrage } from './outils'
import type { PropsDuMiniJeu } from './types'
import './passerelles.css'

type Phase = 'jeu' | 'achevee' | 'fini'

type Point = { x: number; y: number }

const MARGE_X = 40
const MARGE_Y = 24
const PAS_X = 60
const PAS_Y = 43
const DEMI_COTE = 15
const ECART_DOUBLE = 3.5
const SECONDES_AVANT_LA_FIN = 1.2

const VAGUES = [45, 88, 131, 174].map(
  (y) => `M 0 ${y} q 20 -5 40 0 t 40 0 t 40 0 t 40 0 t 40 0 t 40 0 t 40 0 t 40 0 t 40 0 t 40 0 t 40 0 t 40 0 t 40 0 t 40 0`,
)

function centre(colonne: number, ligne: number): Point {
  return { x: MARGE_X + colonne * PAS_X, y: MARGE_Y + ligne * PAS_Y }
}

function enMinutes(secondes: number): string {
  const entieres = Math.ceil(secondes)
  return `${Math.floor(entieres / 60)}:${String(entieres % 60).padStart(2, '0')}`
}

function passerellesEnMots(nombre: number): string {
  return nombre > 1 ? `${nombre} passerelles` : `${nombre} passerelle`
}

export function Passerelles({ donnees, enPause, annoncer, terminer }: PropsDuMiniJeu<DonneesPasserelles>) {
  const { plateformes, secondes } = donnees

  const [liaisons, setLiaisons] = useState<Liaison[]>([])
  const [choisie, setChoisie] = useState<number | null>(null)
  const [curseur, setCurseur] = useState(0)
  const [phase, setPhase] = useState<Phase>('jeu')
  const [message, setMessage] = useState('')
  const [, redessiner] = useReducer((image: number) => image + 1, 0)

  const tempsRestant = useRef(secondes)
  const attenteAvantLaFin = useRef(SECONDES_AVANT_LA_FIN)
  const zone = useFocusAuDemarrage<HTMLDivElement>()
  const idDeLAide = useId()
  const reduits = useMouvementsReduits()

  function avancer(ecoulees: number) {
    if (phase === 'jeu') {
      tempsRestant.current -= ecoulees
      if (tempsRestant.current <= 0) {
        tempsRestant.current = Infinity
        finir(liaisons)
      }
    } else if (phase === 'achevee') {
      attenteAvantLaFin.current -= ecoulees
      if (attenteAvantLaFin.current <= 0) {
        attenteAvantLaFin.current = Infinity
        finir(liaisons)
      }
    }
    redessiner()
  }

  useBoucle(avancer, !enPause && phase !== 'fini')

  function finir(liaisonsFinales: Liaison[]) {
    setPhase('fini')
    const reponse: ReponsePasserelles = { liaisons: liaisonsFinales }
    terminer(reponse)
  }

  function dire(texte: string, precision = '') {
    setMessage(texte)
    annoncer(precision ? `${texte} ${precision}` : texte)
  }

  function nomDeLaPlateforme(rang: number): string {
    const { ligne, colonne } = plateformes[rang]
    return `Plateforme ligne ${ligne + 1}, colonne ${colonne + 1}`
  }

  function etatDeLaPlateforme(rang: number, liaisonsActuelles = liaisons): string {
    const posees = passerellesPosees(liaisonsActuelles, rang)
    return `${posees} sur ${passerellesEnMots(plateformes[rang].passerelles)}`
  }

  function jouable(): boolean {
    return phase === 'jeu' && !enPause
  }

  function choisirLaPlateforme(rang: number) {
    if (!jouable()) {
      return
    }
    setCurseur(rang)
    if (choisie === null) {
      setChoisie(rang)
      dire('Plateforme choisie : désignez-en une face à elle.', `${nomDeLaPlateforme(rang)}, ${etatDeLaPlateforme(rang)}.`)
    } else if (choisie === rang) {
      setChoisie(null)
      dire('Choix annulé.')
    } else if (!sontVoisines(plateformes, choisie, rang)) {
      setChoisie(rang)
      dire('Pas face à face : cette plateforme est choisie à la place.', `${nomDeLaPlateforme(rang)}.`)
    } else {
      setChoisie(null)
      changerLaLiaison(choisie, rang)
    }
  }

  function changerLaLiaison(a: number, b: number) {
    if (!jouable()) {
      return
    }
    const existante = liaisons.find((liaison) => memesPlateformes(liaison, a, b))
    const nombre = ((existante?.nombre ?? 0) + 1) % (PASSERELLES_MAXIMUM_PAR_LIAISON + 1)
    if (!existante && croiseUneLiaison(plateformes, liaisons, { a, b, nombre })) {
      dire('Une passerelle barre le passage : elles ne se croisent jamais.')
      return
    }

    const autres = liaisons.filter((liaison) => !memesPlateformes(liaison, a, b))
    const nouvelles = nombre > 0 ? [...autres, { a, b, nombre }] : autres
    setLiaisons(nouvelles)

    const action = nombre === 0 ? 'Passerelles retirées' : nombre === 1 ? 'Passerelle simple posée' : 'Passerelle doublée'
    const precision = `${etatDeLaPlateforme(a, nouvelles)} d'un côté, ${etatDeLaPlateforme(b, nouvelles)} de l'autre.`
    examinerLaCite(nouvelles, `${action}.`, precision)
  }

  function examinerLaCite(nouvelles: Liaison[], texte: string, precision: string) {
    if (citeAchevee(plateformes, nouvelles)) {
      setPhase('achevee')
      dire('Toute la cité est reliée !')
      return
    }
    if (plateformesCompletes(plateformes, nouvelles) === plateformes.length) {
      const quartiers = nombreDeQuartiers(plateformes.length, nouvelles)
      dire(`Tout est posé, mais la cité reste coupée en ${quartiers} quartiers.`)
      return
    }
    dire(texte, precision)
  }

  function toutRetirer() {
    if (!jouable() || liaisons.length === 0) {
      return
    }
    setLiaisons([])
    setChoisie(null)
    dire('Toutes les passerelles sont retirées.')
  }

  function deplacerLeCurseur(versLaDroite: number, versLeBas: number) {
    if (!jouable()) {
      return
    }
    const depart = plateformes[curseur]
    let meilleure = -1
    let meilleurScore = Infinity
    plateformes.forEach((plateforme, rang) => {
      const dx = plateforme.colonne - depart.colonne
      const dy = plateforme.ligne - depart.ligne
      // « avance » : le chemin parcouru dans la direction demandée ; « ecart » : le décalage sur le côté.
      const avance = dx * versLaDroite + dy * versLeBas
      const ecart = Math.abs(dx * versLeBas) + Math.abs(dy * versLaDroite)
      const score = avance + 3 * ecart
      if (avance > 0 && score < meilleurScore) {
        meilleure = rang
        meilleurScore = score
      }
    })
    if (meilleure < 0) {
      return
    }
    setCurseur(meilleure)
    const faceALaChoisie = choisie !== null && sontVoisines(plateformes, choisie, meilleure)
    const suite = faceALaChoisie ? ' Face à la plateforme choisie : Entrée pour poser une passerelle.' : ''
    annoncer(`${nomDeLaPlateforme(meilleure)} : ${etatDeLaPlateforme(meilleure)}.${suite}`)
  }

  function lienEntre(liaison: Liaison) {
    const a = plateformes[liaison.a]
    const b = plateformes[liaison.b]
    const depart = centre(a.colonne, a.ligne)
    const arrivee = centre(b.colonne, b.ligne)
    const horizontale = a.ligne === b.ligne
    const decalages = liaison.nombre === 2 ? [-ECART_DOUBLE, ECART_DOUBLE] : [0]
    return { depart, arrivee, horizontale, decalages }
  }

  function dessinerUneLiaison(liaison: Liaison) {
    const { depart, arrivee, horizontale, decalages } = lienEntre(liaison)
    return (
      <g key={`${liaison.a}-${liaison.b}`} className="passerelles-liaison" onClick={() => changerLaLiaison(liaison.a, liaison.b)}>
        <line className="passerelles-prise" x1={depart.x} y1={depart.y} x2={arrivee.x} y2={arrivee.y} />
        {decalages.map((decalage) => (
          <line
            key={decalage}
            className="passerelles-pont"
            x1={depart.x + (horizontale ? 0 : decalage)}
            y1={depart.y + (horizontale ? decalage : 0)}
            x2={arrivee.x + (horizontale ? 0 : decalage)}
            y2={arrivee.y + (horizontale ? decalage : 0)}
          />
        ))}
      </g>
    )
  }

  function dessinerUnGuide(voisine: number) {
    if (choisie === null) {
      return null
    }
    const { depart, arrivee } = lienEntre({ a: choisie, b: voisine, nombre: 1 })
    return <line key={voisine} className="passerelles-guide" x1={depart.x} y1={depart.y} x2={arrivee.x} y2={arrivee.y} />
  }

  function classeDeLaPlateforme(rang: number): string {
    const posees = passerellesPosees(liaisons, rang)
    const attendues = plateformes[rang].passerelles
    let classe = 'passerelles-plateforme'
    if (posees === attendues) {
      classe += ' complete'
    } else if (posees > attendues) {
      classe += ' trop'
    }
    if (rang === choisie) {
      classe += ' choisie'
    }
    if (rang === curseur) {
      classe += ' curseur'
    }
    return classe
  }

  const voisinesDeLaChoisie =
    choisie === null ? [] : plateformes.map((_, rang) => rang).filter((rang) => sontVoisines(plateformes, choisie, rang))
  const restant = phase === 'jeu' ? Math.max(tempsRestant.current, 0) : 0
  const partDuTemps = reduits ? Math.ceil(restant) / secondes : restant / secondes
  const completes = plateformesCompletes(plateformes, liaisons)

  return (
    <div
      ref={zone}
      className="minijeu-zone passerelles"
      tabIndex={0}
      aria-describedby={idDeLAide}
      onKeyDown={touchesDuJeu({
        ArrowLeft: () => deplacerLeCurseur(-1, 0),
        ArrowRight: () => deplacerLeCurseur(1, 0),
        ArrowUp: () => deplacerLeCurseur(0, -1),
        ArrowDown: () => deplacerLeCurseur(0, 1),
        ' ': () => choisirLaPlateforme(curseur),
        Enter: () => choisirLaPlateforme(curseur),
      })}
    >
      <div className="minijeu-tableau">
        <span>
          Plateformes complètes {completes} / {plateformes.length}
        </span>
        <span>Temps {enMinutes(restant)}</span>
      </div>

      <svg
        className="passerelles-scene"
        viewBox="0 0 560 220"
        role="img"
        aria-label="La cité flottante vue du dessus : des plateformes posées sur l'eau, chacune marquée du nombre de passerelles qu'elle attend."
      >
        <rect className="passerelles-eau" x="0" y="0" width="560" height="220" onClick={() => setChoisie(null)} />
        {VAGUES.map((vague) => (
          <path key={vague} className="passerelles-vague" d={vague} />
        ))}

        {voisinesDeLaChoisie.map(dessinerUnGuide)}
        {liaisons.map(dessinerUneLiaison)}

        {plateformes.map((plateforme, rang) => {
          const { x, y } = centre(plateforme.colonne, plateforme.ligne)
          return (
            <g key={rang} className={classeDeLaPlateforme(rang)} onClick={() => choisirLaPlateforme(rang)}>
              <rect
                className="passerelles-anneau"
                x={x - DEMI_COTE - 5}
                y={y - DEMI_COTE - 5}
                width={2 * DEMI_COTE + 10}
                height={2 * DEMI_COTE + 10}
                rx={10}
              />
              <rect className="passerelles-dalle" x={x - DEMI_COTE} y={y - DEMI_COTE} width={2 * DEMI_COTE} height={2 * DEMI_COTE} rx={7} />
              <text className="passerelles-nombre" x={x} y={y + 7}>
                {plateforme.passerelles}
              </text>
            </g>
          )
        })}
      </svg>

      <span className="barre-progression passerelles-temps" aria-hidden="true">
        <span className="passerelles-temps-restant" style={{ '--part': partDuTemps } as CSSProperties} />
      </span>

      <p className="minijeu-message">{message}</p>

      <div className="minijeu-commandes">
        <button
          type="button"
          className="bouton bouton-discret"
          aria-disabled={phase !== 'jeu' || liaisons.length === 0}
          onClick={toutRetirer}
        >
          Tout retirer
        </button>
        <p id={idDeLAide} className="minijeu-aide">
          Cliquez deux plateformes face à face (ou <kbd>←</kbd> <kbd>↑</kbd> <kbd>→</kbd> <kbd>↓</kbd> et <kbd>Entrée</kbd>).
          Recommencez pour doubler, puis pour retirer.
        </p>
      </div>
    </div>
  )
}
