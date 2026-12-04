import { useId, useReducer, useRef, useState } from 'react'
import {
  fermetureArrete,
  type DonneesVannes,
  type Fermeture,
  type ReponseVannes,
  type Vague,
} from '../../../../shared/miniJeux/vannes'
import { useMouvementsReduits } from '../../reglages'
import { touchesDuJeu, useBoucle, useFocusAuDemarrage } from './outils'
import type { PropsDuMiniJeu } from './types'
import './vannes.css'

type Phase = 'jeu' | 'fini'

type Issue = 'arretee' | 'passee'

const LARGEUR_DU_CHENAL = 112
const CENTRES_DES_CHENAUX = [150, 280, 410]
const HAUT_DU_CHENAL = 28
const DIGUE = 160
const BAS_DE_LA_VILLE = 220
const HAUT_DE_LA_VILLE = 184

const DUREE_DE_L_ECUME = 0.35
const DUREE_DE_LA_TRAVERSEE = 0.6
const ATTENTE_APRES_LA_DERNIERE_VAGUE = 0.8
const LENTEUR_SI_MOUVEMENTS_REDUITS = 1.4

const MAISONS = [118, 146, 178, 214, 250, 286, 318, 352, 388, 420, 452]

function bordGauche(canal: number): number {
  return CENTRES_DES_CHENAUX[canal] - LARGEUR_DU_CHENAL / 2
}

function arrondir(instant: number): number {
  return Math.round(instant * 1000) / 1000
}

function formeDeLaVague(): string {
  const points: string[] = []
  for (let pas = 0; pas <= 16; pas++) {
    const x = (pas / 16) * LARGEUR_DU_CHENAL
    const y = -5 * Math.sin((pas / 16) * Math.PI * 3) - 3 * Math.sin((pas / 16) * Math.PI)
    points.push(`${x.toFixed(1)} ${y.toFixed(1)}`)
  }
  return `M 0 8 L ${points.join(' L ')} L ${LARGEUR_DU_CHENAL} 8 Z`
}

const FORME_DE_LA_VAGUE = formeDeLaVague()

function nomDuChenal(canal: number): string {
  return `chenal ${canal + 1}`
}

export function Vannes({ donnees, enPause, annoncer, terminer }: PropsDuMiniJeu<DonneesVannes>) {
  const { vagues, vaguesPermises, dureeFermee, retardPermis, rechargement } = donnees

  const [phase, setPhase] = useState<Phase>('jeu')
  const [message, setMessage] = useState('')
  const [, redessiner] = useReducer((image: number) => image + 1, 0)

  const temps = useRef(0)
  const fermetures = useRef<Fermeture[]>([])
  const issues = useRef<(Issue | undefined)[]>([])
  const passees = useRef(0)
  const zone = useFocusAuDemarrage<HTMLDivElement>()
  const idDeLAide = useId()
  const reduits = useMouvementsReduits()

  const dureeDeLaDescente = donnees.dureeDeLaDescente * (reduits ? LENTEUR_SI_MOUVEMENTS_REDUITS : 1)
  const finDeLaPartie = vagues[vagues.length - 1].arrivee + ATTENTE_APRES_LA_DERNIERE_VAGUE

  function finir(texte: string) {
    temps.current = -Infinity
    setPhase('fini')
    setMessage(texte)
    const reponse: ReponseVannes = { fermetures: fermetures.current }
    terminer(reponse)
  }

  function fermeeTropTot(vague: Vague): boolean {
    return fermetures.current.some(
      (fermeture) =>
        fermeture.canal === vague.canal && fermeture.instant < vague.arrivee && vague.arrivee - fermeture.instant < 1,
    )
  }

  function laisserPasser(rang: number) {
    const vague = vagues[rang]
    issues.current[rang] = 'passee'
    passees.current++
    if (passees.current > vaguesPermises) {
      annoncer('La ville est inondée.')
      finir('La ville est inondée.')
      return
    }
    const debut = fermeeTropTot(vague)
      ? "Trop tôt : la vanne s'est rouverte."
      : `Une vague passe par le ${nomDuChenal(vague.canal)}.`
    const texte = `${debut} ${passees.current} sur ${vaguesPermises} permises.`
    setMessage(texte)
    annoncer(texte)
  }

  function avancer(secondes: number) {
    temps.current += secondes
    for (const [rang, vague] of vagues.entries()) {
      const aDecider = !issues.current[rang] && temps.current >= vague.arrivee + retardPermis
      if (aDecider) {
        laisserPasser(rang)
      }
    }
    if (temps.current >= finDeLaPartie) {
      finir('La dernière vague est arrivée.')
    }
    redessiner()
  }

  useBoucle(avancer, !enPause && phase === 'jeu')

  function derniereFermeture(canal: number): number {
    const instants = fermetures.current.filter((fermeture) => fermeture.canal === canal).map((f) => f.instant)
    return instants.length > 0 ? Math.max(...instants) : -Infinity
  }

  function fermer(canal: number) {
    if (phase !== 'jeu' || enPause) {
      return
    }
    if (temps.current - derniereFermeture(canal) < rechargement) {
      setMessage(`La vanne ${canal + 1} n'est pas encore rouverte.`)
      return
    }
    const fermeture = { canal, instant: arrondir(temps.current) }
    fermetures.current = [...fermetures.current, fermeture]

    for (const [rang, vague] of vagues.entries()) {
      if (!issues.current[rang] && fermetureArrete(vague, fermeture, dureeFermee, retardPermis)) {
        issues.current[rang] = 'arretee'
        setMessage('Vague arrêtée.')
      }
    }
    redessiner()
  }

  function partFermee(canal: number): number {
    const ecoule = temps.current - derniereFermeture(canal)
    if (ecoule < 0 || ecoule >= rechargement) {
      return 0
    }
    if (ecoule < dureeFermee) {
      return reduits ? 1 : Math.min(ecoule / 0.08, 1)
    }
    return 1 - (ecoule - dureeFermee) / (rechargement - dureeFermee)
  }

  function hauteurDeLaVague(vague: Vague, issue: Issue | undefined): number | null {
    const avance = vague.arrivee - temps.current
    if (avance > dureeDeLaDescente) {
      return null
    }
    if (avance >= 0) {
      return DIGUE - (avance / dureeDeLaDescente) * (DIGUE - HAUT_DU_CHENAL)
    }
    if (issue === 'arretee') {
      return -avance < DUREE_DE_L_ECUME && !reduits ? DIGUE : null
    }
    if (-avance > DUREE_DE_LA_TRAVERSEE) {
      return null
    }
    return DIGUE + (-avance / DUREE_DE_LA_TRAVERSEE) * (BAS_DE_LA_VILLE - DIGUE)
  }

  function classeDeLaVague(vague: Vague, issue: Issue | undefined): string {
    if (temps.current < vague.arrivee) {
      return 'vannes-vague'
    }
    return issue === 'arretee' ? 'vannes-vague brisee' : 'vannes-vague passee'
  }

  const arretees = issues.current.filter((issue) => issue === 'arretee').length
  const partInondee = Math.min(passees.current, vaguesPermises + 1) / (vaguesPermises + 1)
  const hauteurDeLInondation = partInondee * (BAS_DE_LA_VILLE - HAUT_DE_LA_VILLE)

  const touches: Record<string, () => void> = {
    '1': () => fermer(0),
    '2': () => fermer(1),
    '3': () => fermer(2),
    '&': () => fermer(0),
    é: () => fermer(1),
    '"': () => fermer(2),
    ArrowLeft: () => fermer(0),
    ArrowDown: () => fermer(1),
    ArrowRight: () => fermer(2),
  }

  return (
    <div ref={zone} className="minijeu-zone vannes" tabIndex={0} aria-describedby={idDeLAide} onKeyDown={touchesDuJeu(touches)}>
      <div className="minijeu-tableau">
        <span>Vagues arrêtées : {arretees}</span>
        <span className={passees.current >= vaguesPermises ? 'vannes-passees limite' : 'vannes-passees'}>
          Passées : {passees.current} / {vaguesPermises} permises
        </span>
      </div>

      <svg
        className="vannes-scene"
        viewBox="0 0 560 220"
        role="img"
        aria-label="Trois chenaux descendent de la mer vers la ville. Une vanne barre chaque chenal au niveau de la digue."
      >
        <rect className="vannes-mer" x="0" y="0" width="560" height={HAUT_DU_CHENAL} />
        <text className="vannes-legende" x="12" y="18">
          Mer du Nord
        </text>

        {CENTRES_DES_CHENAUX.map((centre, canal) => (
          <g key={canal} className="vannes-chenal" onPointerDown={() => fermer(canal)}>
            <rect className="vannes-eau" x={bordGauche(canal)} y={HAUT_DU_CHENAL} width={LARGEUR_DU_CHENAL} height={DIGUE - HAUT_DU_CHENAL} />
            <text className="vannes-touche" x={centre} y={DIGUE + 17}>
              {canal + 1}
            </text>
          </g>
        ))}

        {vagues.map((vague, rang) => {
          const issue = issues.current[rang]
          const y = hauteurDeLaVague(vague, issue)
          if (y === null) {
            return null
          }
          return (
            <path
              key={rang}
              className={classeDeLaVague(vague, issue)}
              d={FORME_DE_LA_VAGUE}
              transform={`translate(${bordGauche(vague.canal)} ${y.toFixed(1)})`}
            />
          )
        })}

        <line className="vannes-digue" x1="0" y1={DIGUE + 4} x2="560" y2={DIGUE + 4} />
        {CENTRES_DES_CHENAUX.map((centre, canal) => {
          const demiLargeur = (partFermee(canal) * LARGEUR_DU_CHENAL) / 2
          const gauche = bordGauche(canal)
          return (
            <g key={canal} className={demiLargeur > 0 ? 'vannes-porte fermee' : 'vannes-porte'}>
              <rect x={gauche} y={DIGUE - 2} width={Math.max(demiLargeur, 4)} height="9" />
              <rect x={gauche + LARGEUR_DU_CHENAL - Math.max(demiLargeur, 4)} y={DIGUE - 2} width={Math.max(demiLargeur, 4)} height="9" />
            </g>
          )
        })}

        <rect className="vannes-ville" x="0" y={HAUT_DE_LA_VILLE} width="560" height={BAS_DE_LA_VILLE - HAUT_DE_LA_VILLE} />
        {MAISONS.map((x, rang) => (
          <path
            key={x}
            className="vannes-maison"
            d={`M ${x} 212 v -${12 + (rang % 3) * 4} l 9 -8 l 9 8 v ${12 + (rang % 3) * 4} Z`}
          />
        ))}
        <rect
          className="vannes-inondation"
          x="0"
          y={BAS_DE_LA_VILLE - hauteurDeLInondation}
          width="560"
          height={hauteurDeLInondation}
        />
        <text className="vannes-legende" x="12" y="206">
          Rotterdam
        </text>
      </svg>

      <p className="minijeu-message">{message}</p>

      <p id={idDeLAide} className="minijeu-aide">
        <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> (ou <kbd>←</kbd> <kbd>↓</kbd> <kbd>→</kbd>), ou un clic sur le chenal :
        fermez sa vanne quand la vague touche la digue.
      </p>
    </div>
  )
}

