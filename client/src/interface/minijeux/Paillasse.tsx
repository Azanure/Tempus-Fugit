import { type CSSProperties, useEffect, useId, useRef, useState } from 'react'
import {
  couleurDuMelange,
  enCss,
  type CoupPaillasse,
  type DonneesPaillasse,
  type Gouttes,
  type MesurePaillasse,
} from '../../../../shared/miniJeux/paillasse'
import { touchesDuJeu, useFocusAuDemarrage } from './outils'
import type { PropsDuMiniJeu } from './types'
import './paillasse.css'

type Phase = 'melange' | 'attente' | 'fini'

type Mesure = MesurePaillasse & {
  couleur: string
}

const DELAI_AVANT_LA_FIN = 1600

const HAUT_DU_LIQUIDE = 34
const BAS_DU_LIQUIDE = 172

export function Paillasse({ donnees, annoncer, jouerUnCoup, terminer }: PropsDuMiniJeu<DonneesPaillasse>) {
  const { reactifs, capacite, essais, cible } = donnees

  const [gouttes, setGouttes] = useState<Gouttes>(() => reactifs.map(() => 0))
  const [choisi, setChoisi] = useState(0)
  const [mesures, setMesures] = useState<Mesure[]>([])
  const [phase, setPhase] = useState<Phase>('melange')
  const [message, setMessage] = useState('')

  const fin = useRef(0)
  const zone = useFocusAuDemarrage<HTMLDivElement>()
  const idDeLAide = useId()

  useEffect(() => () => window.clearTimeout(fin.current), [])

  const total = gouttes.reduce((somme, nombre) => somme + nombre, 0)
  const plein = total === capacite
  const melange = total > 0 ? enCss(couleurDuMelange(reactifs, gouttes)) : 'transparent'

  function changerUneGoutte(rang: number, difference: number) {
    if (phase !== 'melange') {
      return
    }
    const nombre = gouttes[rang] + difference
    if (nombre < 0 || total + difference > capacite) {
      return
    }
    const nouvelles = gouttes.map((ancien, position) => (position === rang ? nombre : ancien))
    setGouttes(nouvelles)
    setChoisi(rang)
    annoncer(`${nombre} ${reactifs[rang].nom}, bécher ${total + difference} sur ${capacite}.`)
  }

  function vider() {
    if (phase !== 'melange' || total === 0) {
      return
    }
    setGouttes(reactifs.map(() => 0))
    annoncer('Bécher vidé.')
  }

  function choisirUnReactif(decalage: number) {
    setChoisi((rang) => (rang + decalage + reactifs.length) % reactifs.length)
  }

  function finirBientot(texte: string) {
    setPhase('fini')
    setMessage(texte)
    annoncer(texte)
    fin.current = window.setTimeout(() => terminer({}), DELAI_AVANT_LA_FIN)
  }

  async function mesurer() {
    if (phase !== 'melange' || !plein) {
      return
    }
    setPhase('attente')
    const coup: CoupPaillasse = { gouttes }
    const reponse = await jouerUnCoup<MesurePaillasse>(coup).catch(() => null)
    if (!reponse) {
      return
    }
    const nouvelles = [...mesures, { ...reponse, couleur: melange }]
    setMesures(nouvelles)

    if (reponse.juste) {
      finirBientot('Écart nul : la couleur est retrouvée.')
      return
    }
    const texte = `Écart : ${reponse.ecart} %. ${reponse.conseil}`
    if (nouvelles.length >= essais) {
      finirBientot(`${texte} Plus de mesure possible.`)
      return
    }
    setMessage(texte)
    annoncer(`Mesure ${nouvelles.length} : ${texte}`)
    setPhase('melange')
  }

  const niveau = total / capacite

  return (
    <div
      ref={zone}
      className="minijeu-zone paillasse"
      tabIndex={0}
      aria-describedby={idDeLAide}
      onKeyDown={touchesDuJeu({
        ArrowUp: () => choisirUnReactif(-1),
        ArrowDown: () => choisirUnReactif(1),
        ArrowLeft: () => changerUneGoutte(choisi, -1),
        ArrowRight: () => changerUneGoutte(choisi, 1),
        Enter: mesurer,
        Backspace: vider,
        Delete: vider,
      })}
    >
      <div className="minijeu-tableau">
        <span>
          Mesure {Math.min(mesures.length + 1, essais)} / {essais}
        </span>
        <span>
          Bécher {total} / {capacite} gouttes
        </span>
      </div>

      <div className="paillasse-scene">
        <div className="paillasse-reactifs">
          {reactifs.map((reactif, rang) => (
            <div
              key={reactif.nom}
              className={rang === choisi ? 'paillasse-reactif choisi' : 'paillasse-reactif'}
              style={{ '--teinte': enCss(reactif.couleur) } as CSSProperties}
            >
              <button
                type="button"
                className="paillasse-dose"
                aria-label={`Une goutte de ${reactif.nom} en moins`}
                aria-disabled={phase !== 'melange' || gouttes[rang] === 0}
                onClick={() => changerUneGoutte(rang, -1)}
              >
                −
              </button>
              <span className="paillasse-flacon" aria-hidden="true" />
              <span className="paillasse-nom">{reactif.nom}</span>
              <span className="paillasse-nombre">{gouttes[rang]}</span>
              <button
                type="button"
                className="paillasse-dose"
                aria-label={`Une goutte de ${reactif.nom} en plus`}
                aria-disabled={phase !== 'melange' || plein}
                onClick={() => changerUneGoutte(rang, 1)}
              >
                +
              </button>
            </div>
          ))}
        </div>

        <svg
          className="paillasse-schema"
          viewBox="0 0 230 200"
          role="img"
          aria-label={`Le bécher contient ${total} gouttes sur ${capacite}. À côté, l'échantillon de la couleur cible.`}
        >
          {Array.from({ length: capacite - 1 }, (_, rang) => {
            const y = BAS_DU_LIQUIDE - ((rang + 1) / capacite) * (BAS_DU_LIQUIDE - HAUT_DU_LIQUIDE)
            return <line key={rang} className="paillasse-graduation" x1={28} x2={40} y1={y} y2={y} />
          })}
          <rect
            className="paillasse-liquide"
            x={27}
            y={HAUT_DU_LIQUIDE}
            width={96}
            height={BAS_DU_LIQUIDE - HAUT_DU_LIQUIDE}
            style={{ fill: melange, transform: `scaleY(${niveau})` }}
          />
          <path className="paillasse-verre" d="M 18 24 L 24 30 L 24 170 Q 24 176 30 176 L 120 176 Q 126 176 126 170 L 126 24" />
          <text className="paillasse-legende" x={75} y={194}>
            Votre mélange
          </text>

          <circle className="paillasse-echantillon" cx={182} cy={120} r={30} style={{ fill: enCss(cible) }} />
          <circle className="paillasse-coupelle" cx={182} cy={120} r={34} />
          <text className="paillasse-legende" x={182} y={194}>
            Cible
          </text>
        </svg>

        <ol className="paillasse-mesures" aria-label="Mesures">
          {mesures.map((mesure, rang) => (
            <li key={rang} className={mesure.juste ? 'juste' : undefined}>
              <span className="paillasse-pastille" style={{ background: mesure.couleur }} aria-hidden="true" />
              {mesure.juste ? 'juste' : `${mesure.ecart} %`}
            </li>
          ))}
        </ol>
      </div>

      <p className="minijeu-message">{message}</p>

      <div className="minijeu-commandes">
        <button
          type="button"
          className="bouton bouton-principal"
          aria-disabled={phase !== 'melange' || !plein}
          onClick={mesurer}
        >
          Mesurer
        </button>
        <button type="button" className="bouton bouton-discret paillasse-vider" aria-disabled={phase !== 'melange'} onClick={vider}>
          Vider
        </button>
        <p id={idDeLAide} className="minijeu-aide">
          <kbd>↑</kbd> <kbd>↓</kbd> un réactif, <kbd>←</kbd> <kbd>→</kbd> une goutte de moins ou de plus, <kbd>Entrée</kbd>{' '}
          mesurer.
        </p>
      </div>
    </div>
  )
}
