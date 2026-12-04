import { useId, useRef, useState } from 'react'
import {
  agirSurUnQubit,
  qubitsAUn,
  qubitsIntriques,
  type DonneesQubits,
  type ReponseQubits,
} from '../../../../shared/miniJeux/qubits'
import { touchesDuJeu, useBoucle, useFocusAuDemarrage } from './outils'
import type { PropsDuMiniJeu } from './types'
import './qubits.css'

type Phase = 'jeu' | 'bilan' | 'fini'

const ECART = 66
const ORIGINE = { x: 170, y: 44 }
const RAYON = 21
const SECONDES_AVANT_LE_RESULTAT = 1.6

function centre(position: number, cote: number) {
  return {
    x: ORIGINE.x + (position % cote) * ECART,
    y: ORIGINE.y + Math.floor(position / cote) * ECART,
  }
}

function liens(cote: number): [number, number][] {
  const paires: [number, number][] = []
  for (let position = 0; position < cote * cote; position++) {
    if (position % cote < cote - 1) {
      paires.push([position, position + 1])
    }
    if (position + cote < cote * cote) {
      paires.push([position, position + cote])
    }
  }
  return paires
}

function Fleche({ x, y, versLeBas, taille }: { x: number; y: number; versLeBas: boolean; taille: number }) {
  const sens = versLeBas ? 1 : -1
  const pointe = y + sens * taille
  const recul = pointe - sens * taille * 0.45
  const aile = taille * 0.4
  return (
    <g className="qubits-fleche">
      <line x1={x} y1={y - sens * taille * 0.7} x2={x} y2={pointe} />
      <path d={`M${x - aile} ${recul} L${x} ${pointe} L${x + aile} ${recul}`} />
    </g>
  )
}

export function Qubits({ donnees, enPause, annoncer, terminer }: PropsDuMiniJeu<DonneesQubits>) {
  const { cote, actionsMaximum } = donnees

  const [etat, setEtat] = useState(donnees.etat)
  const [actions, setActions] = useState<number[]>([])
  const [curseur, setCurseur] = useState(Math.floor((cote * cote) / 2))
  const [survol, setSurvol] = useState<number | null>(null)
  const [auClavier, setAuClavier] = useState(false)
  const [phase, setPhase] = useState<Phase>('jeu')
  const [message, setMessage] = useState('')
  const minuteur = useRef(Infinity)
  const zone = useFocusAuDemarrage<HTMLDivElement>()
  const idDeLAide = useId()

  const aUn = qubitsAUn(etat)
  const vise = auClavier ? curseur : survol
  const apercu = phase === 'jeu' && vise !== null ? qubitsIntriques(vise, cote) : []

  function avancer(secondes: number) {
    minuteur.current -= secondes
    if (minuteur.current <= 0) {
      minuteur.current = Infinity
      setPhase('fini')
      const reponse: ReponseQubits = { actions }
      terminer(reponse)
    }
  }

  useBoucle(avancer, !enPause && phase === 'bilan')

  function agir(position: number) {
    if (phase !== 'jeu' || enPause) {
      return
    }
    const nouvelEtat = agirSurUnQubit(etat, position, cote)
    const nouvellesActions = [...actions, position]
    const restants = qubitsAUn(nouvelEtat)
    setEtat(nouvelEtat)
    setActions(nouvellesActions)

    let texte = `Qubit ${position + 1} et ses voisins retournés. ${restants} qubit${restants > 1 ? 's' : ''} à 1.`
    if (restants === 0) {
      texte = "Tous les qubits sont revenus à 0 : l'erreur est corrigée."
    } else if (nouvellesActions.length >= actionsMaximum) {
      texte = `Plus d'action possible. ${texte}`
    }
    setMessage(texte)
    annoncer(texte)

    if (restants === 0 || nouvellesActions.length >= actionsMaximum) {
      minuteur.current = SECONDES_AVANT_LE_RESULTAT
      setPhase('bilan')
    }
  }

  function deplacer(colonnesEnPlus: number, lignesEnPlus: number) {
    setAuClavier(true)
    const colonne = Math.min(Math.max((curseur % cote) + colonnesEnPlus, 0), cote - 1)
    const ligne = Math.min(Math.max(Math.floor(curseur / cote) + lignesEnPlus, 0), cote - 1)
    const position = ligne * cote + colonne
    setCurseur(position)
    annoncer(`Qubit ${position + 1} : ${etat[position] ? '1' : '0'}.`)
  }

  function agirAuCurseur() {
    setAuClavier(true)
    agir(curseur)
  }

  function pointer(position: number) {
    setAuClavier(false)
    setCurseur(position)
    agir(position)
  }

  const description = etat.map((un, position) => `qubit ${position + 1} à ${un ? '1' : '0'}`).join(', ')
  const cible = { x: 430, y: 66 }

  return (
    <div
      ref={zone}
      className="minijeu-zone qubits"
      tabIndex={0}
      aria-describedby={idDeLAide}
      onKeyDown={touchesDuJeu({
        ArrowLeft: () => deplacer(-1, 0),
        ArrowRight: () => deplacer(1, 0),
        ArrowUp: () => deplacer(0, -1),
        ArrowDown: () => deplacer(0, 1),
        ' ': agirAuCurseur,
        Enter: agirAuCurseur,
      })}
    >
      <div className="minijeu-tableau">
        <span>
          Actions : {actions.length} / {actionsMaximum}
        </span>
        <span className={aUn > 0 ? 'qubits-compte' : 'qubits-compte juste'}>Qubits à 1 : {aUn}</span>
      </div>

      <svg className="qubits-scene" viewBox="0 0 560 220" role="img" aria-label={`La puce : ${description}.`}>
        {liens(cote).map(([a, b]) => {
          const debut = centre(a, cote)
          const fin = centre(b, cote)
          const actif = apercu.includes(a) && apercu.includes(b) && (a === vise || b === vise)
          return (
            <line
              key={`${a}-${b}`}
              className={actif ? 'qubits-lien actif' : 'qubits-lien'}
              x1={debut.x}
              y1={debut.y}
              x2={fin.x}
              y2={fin.y}
            />
          )
        })}

        {etat.map((un, position) => {
          const { x, y } = centre(position, cote)
          let classe = un ? 'qubits-qubit un' : 'qubits-qubit'
          if (apercu.includes(position)) {
            classe += ' apercu'
          }
          return (
            <g
              key={position}
              className={classe}
              onPointerEnter={() => setSurvol(position)}
              onPointerLeave={() => setSurvol(null)}
              onPointerDown={() => pointer(position)}
            >
              <circle className="qubits-halo" cx={x} cy={y} r={RAYON + 6} />
              <circle className="qubits-disque" cx={x} cy={y} r={RAYON} />
              <Fleche x={x} y={y} versLeBas={un} taille={12} />
            </g>
          )
        })}

        {auClavier && phase === 'jeu' && (
          <circle
            className="qubits-curseur"
            cx={centre(curseur, cote).x}
            cy={centre(curseur, cote).y}
            r={RAYON + 9}
          />
        )}

        <g className="qubits-cible" aria-hidden="true">
          <text x={cible.x} y={18}>
            Objectif
          </text>
          {Array.from({ length: cote * cote }, (_, position) => (
            <Fleche
              key={position}
              x={cible.x - 26 + (position % cote) * 26}
              y={cible.y - 26 + Math.floor(position / cote) * 26 + 18}
              versLeBas={false}
              taille={7}
            />
          ))}
          <text className="qubits-legende" x={cible.x} y={178}>
            ↑ 0 juste · ↓ 1 erreur
          </text>
        </g>
      </svg>

      <p className="minijeu-message">{message}</p>

      <p id={idDeLAide} className="minijeu-aide">
        Un clic sur un qubit, ou <kbd>←</kbd> <kbd>↑</kbd> <kbd>→</kbd> <kbd>↓</kbd> puis <kbd>Espace</kbd>. Les
        cercles dorés montrent ce qui va basculer.
      </p>
    </div>
  )
}
