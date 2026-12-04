import { useEffect, useId, useRef, useState } from 'react'
import type {
  CarteDeLecon,
  CoupLeconDesLangues,
  DonneesLeconDesLangues,
  ReponseAuCoupLeconDesLangues,
} from '../../../../shared/miniJeux/leconDesLangues'
import { touchesDuJeu, useFocusAuDemarrage } from './outils'
import type { PropsDuMiniJeu } from './types'
import './leconDesLangues.css'

type Phase = 'choix' | 'attente' | 'regard' | 'fini'

const DUREE_DU_REGARD = 1400
const DELAI_AVANT_LA_FIN = 1500

function nommer(carte: CarteDeLecon): string {
  const prononciation = carte.prononciation ? ` (${carte.prononciation})` : ''
  return `${carte.mot}${prononciation}, en ${carte.langue}`
}

export function LeconDesLangues({ donnees, annoncer, jouerUnCoup, terminer }: PropsDuMiniJeu<DonneesLeconDesLangues>) {
  const { cartes, colonnes, essais: essaisPermis } = donnees

  const [faces, setFaces] = useState<(CarteDeLecon | null)[]>(() => Array.from({ length: cartes }, () => null))
  const [trouvees, setTrouvees] = useState<boolean[]>(() => Array.from({ length: cartes }, () => false))
  const [ouverte, setOuverte] = useState<number | null>(null)
  const [ratees, setRatees] = useState<number[]>([])
  const [essais, setEssais] = useState(0)
  const [phase, setPhase] = useState<Phase>('choix')
  const [message, setMessage] = useState('')

  const minuteur = useRef(0)
  const boutons = useRef<(HTMLButtonElement | null)[]>([])
  const zone = useFocusAuDemarrage<HTMLDivElement>()
  const idDeLAide = useId()

  useEffect(() => () => window.clearTimeout(minuteur.current), [])

  function cacher(positions: number[]) {
    setFaces((anciennes) => anciennes.map((face, rang) => (positions.includes(rang) ? null : face)))
    setRatees([])
  }

  function finirBientot(texte: string) {
    setPhase('fini')
    setMessage(texte)
    annoncer(texte)
    minuteur.current = window.setTimeout(() => terminer({}), DELAI_AVANT_LA_FIN)
  }

  async function retourner(position: number) {
    const pendantLeRegard = phase === 'regard'
    if ((phase !== 'choix' && !pendantLeRegard) || trouvees[position] || position === ouverte) {
      return
    }
    if (pendantLeRegard) {
      window.clearTimeout(minuteur.current)
      cacher(ratees)
    }
    setPhase('attente')
    const coup: CoupLeconDesLangues = { position }
    const reponse = await jouerUnCoup<ReponseAuCoupLeconDesLangues>(coup).catch(() => null)
    if (!reponse) {
      return
    }
    const { carte, etat } = reponse
    setFaces((anciennes) => anciennes.map((face, rang) => (rang === position ? carte : face)))

    if (etat === 'premiere') {
      setOuverte(position)
      setMessage('')
      annoncer(nommer(carte))
      setPhase('choix')
      return
    }

    const premiere = ouverte as number
    const nouveauxEssais = essais + 1
    setOuverte(null)
    setEssais(nouveauxEssais)

    if (etat === 'trouvee') {
      const nouvellesTrouvees = trouvees.map((trouvee, rang) => trouvee || rang === position || rang === premiere)
      setTrouvees(nouvellesTrouvees)
      const texte = `${nommer(carte)} : paire trouvée !`
      if (nouvellesTrouvees.every(Boolean)) {
        finirBientot(`${texte} Toutes les paires sont trouvées.`)
        return
      }
      setMessage(texte)
      annoncer(texte)
      setPhase('choix')
      return
    }

    const texte = `${nommer(carte)} : ce n'est pas le même mot.`
    if (nouveauxEssais >= essaisPermis) {
      finirBientot(`${texte} Plus d'essai.`)
      return
    }
    setRatees([premiere, position])
    setMessage(texte)
    annoncer(texte)
    setPhase('regard')
    minuteur.current = window.setTimeout(() => {
      cacher([premiere, position])
      setPhase('choix')
    }, DUREE_DU_REGARD)
  }

  function deplacer(decalage: number) {
    const actuelle = boutons.current.findIndex((bouton) => bouton === document.activeElement)
    const suivante = actuelle === -1 ? 0 : Math.min(Math.max(actuelle + decalage, 0), cartes - 1)
    boutons.current[suivante]?.focus()
  }

  function etiquette(position: number): string {
    const face = faces[position]
    if (!face) {
      return `Carte ${position + 1}, cachée`
    }
    return `Carte ${position + 1} : ${nommer(face)}${trouvees[position] ? ', paire trouvée' : ''}`
  }

  return (
    <div
      ref={zone}
      className="minijeu-zone lecon"
      tabIndex={0}
      aria-describedby={idDeLAide}
      onKeyDown={touchesDuJeu({
        ArrowLeft: () => deplacer(-1),
        ArrowRight: () => deplacer(1),
        ArrowUp: () => deplacer(-colonnes),
        ArrowDown: () => deplacer(colonnes),
      })}
    >
      <div className="minijeu-tableau">
        <span>Paires {trouvees.filter(Boolean).length / 2} / {cartes / 2}</span>
        <span>
          Essais {essais} / {essaisPermis}
        </span>
      </div>

      <div className="lecon-table" style={{ gridTemplateColumns: `repeat(${colonnes}, minmax(0, 1fr))` }}>
        {faces.map((face, position) => {
          let classe = 'lecon-carte'
          classe += face ? ' visible' : ''
          classe += trouvees[position] ? ' trouvee' : ''
          classe += ratees.includes(position) ? ' ratee' : ''
          return (
            <button
              key={position}
              ref={(bouton) => {
                boutons.current[position] = bouton
              }}
              type="button"
              className={classe}
              aria-label={etiquette(position)}
              aria-disabled={trouvees[position] || face !== null || phase === 'fini'}
              onClick={() => retourner(position)}
            >
              <span className="lecon-dos" aria-hidden="true" />
              {face && (
                <span className="lecon-face" aria-hidden="true">
                  <span className="lecon-pictogramme">{face.pictogramme}</span>
                  <span className="lecon-mot">
                    {face.mot}
                  </span>
                  <span className="lecon-langue">
                    {face.langue}
                    {face.prononciation && ` · ${face.prononciation}`}
                  </span>
                </span>
              )}
            </button>
          )
        })}
      </div>

      <p className="minijeu-message">{message}</p>

      <p id={idDeLAide} className="minijeu-aide">
        Un clic sur une carte la retourne. Au clavier : <kbd>←</kbd> <kbd>↑</kbd> <kbd>→</kbd> <kbd>↓</kbd> pour choisir,{' '}
        <kbd>Entrée</kbd> pour retourner.
      </p>
    </div>
  )
}
