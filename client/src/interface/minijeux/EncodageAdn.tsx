import { type CSSProperties, useId, useReducer, useRef, useState } from 'react'
import {
  BASES,
  BASES_PAR_LETTRE,
  BITS_DES_BASES,
  bitsDeLaLettre,
  rangDeLaLettre,
  type Base,
  type DonneesEncodageAdn,
  type ReponseEncodageAdn,
} from '../../../../shared/miniJeux/encodageAdn'
import { useMouvementsReduits } from '../../reglages'
import { touchesDuJeu, useBoucle, useFocusAuDemarrage } from './outils'
import type { PropsDuMiniJeu } from './types'
import './encodageAdn.css'

type Phase = 'saisie' | 'fini'

function pairesDeBits(lettre: string): string[] {
  const bits = bitsDeLaLettre(lettre)
  const paires: string[] = []
  for (let rang = 0; rang < bits.length; rang += 2) {
    paires.push(bits.slice(rang, rang + 2))
  }
  return paires
}

export function EncodageAdn({ donnees, enPause, annoncer, terminer }: PropsDuMiniJeu<DonneesEncodageAdn>) {
  const { mot, secondes } = donnees
  const lettres = [...mot]
  const nombreDeBases = lettres.length * BASES_PAR_LETTRE

  const [bases, setBases] = useState('')
  const [phase, setPhase] = useState<Phase>('saisie')
  const [, redessiner] = useReducer((image: number) => image + 1, 0)
  const tempsRestant = useRef(secondes)
  const zone = useFocusAuDemarrage<HTMLDivElement>()
  const idDeLAide = useId()
  const reduits = useMouvementsReduits()

  function avancer(duree: number) {
    const avant = Math.ceil(tempsRestant.current)
    tempsRestant.current -= duree
    if (tempsRestant.current <= 0) {
      tempsRestant.current = 0
      envoyer()
      return
    }
    const apres = Math.ceil(tempsRestant.current)
    if (apres !== avant && (apres === 30 || apres === 10)) {
      annoncer(`Plus que ${apres} secondes.`)
    }
    redessiner()
  }

  useBoucle(avancer, !enPause && phase === 'saisie')

  function ecrire(base: Base) {
    if (phase !== 'saisie' || enPause || bases.length >= nombreDeBases) {
      return
    }
    const nouvelles = bases + base
    setBases(nouvelles)
    const lettre = lettres[Math.floor(bases.length / BASES_PAR_LETTRE)]
    annoncer(`${base}, base ${nouvelles.length} sur ${nombreDeBases}, lettre ${lettre}.`)
  }

  function effacer() {
    if (phase !== 'saisie' || bases.length === 0) {
      return
    }
    setBases(bases.slice(0, -1))
    annoncer(`Base effacée. ${bases.length - 1} sur ${nombreDeBases}.`)
  }

  function envoyer() {
    if (phase !== 'saisie') {
      return
    }
    setPhase('fini')
    const reponse: ReponseEncodageAdn = { bases }
    terminer(reponse)
  }

  function synthetiser() {
    if (bases.length < nombreDeBases) {
      annoncer(`Il manque ${nombreDeBases - bases.length} bases.`)
      return
    }
    envoyer()
  }

  const touches: Record<string, () => void> = { Backspace: effacer, Enter: synthetiser }
  for (const base of BASES) {
    touches[base] = () => ecrire(base)
    touches[base.toLowerCase()] = () => ecrire(base)
  }

  const secondesAffichees = Math.ceil(tempsRestant.current)
  const partDuTemps = (reduits ? secondesAffichees : tempsRestant.current) / secondes

  return (
    <div
      ref={zone}
      className="minijeu-zone adn"
      tabIndex={0}
      aria-describedby={idDeLAide}
      onKeyDown={touchesDuJeu(touches)}
    >
      <div className="minijeu-tableau">
        <span>
          Mot à encoder : <strong className="adn-mot">{mot}</strong>
        </span>
        <span className={secondesAffichees <= 10 ? 'adn-temps presse' : 'adn-temps'}>
          Temps : {secondesAffichees} s
        </span>
      </div>
      <span className="barre-progression adn-barre" aria-hidden="true">
        <span className="adn-barre-restante" style={{ '--part': partDuTemps } as CSSProperties} />
      </span>

      <ol className="adn-lettres" aria-label="Les lettres et leurs bits">
        {lettres.map((lettre, rangDeLettre) => (
          <li key={rangDeLettre} className="adn-lettre">
            <span className="adn-lettre-titre">
              <span className="adn-lettre-signe">{lettre}</span>
              <span className="adn-lettre-rang">
                rang {rangDeLaLettre(lettre)} = {bitsDeLaLettre(lettre)}
              </span>
            </span>
            <span className="adn-paires">
              {pairesDeBits(lettre).map((paire, rangDePaire) => {
                const position = rangDeLettre * BASES_PAR_LETTRE + rangDePaire
                const ecrite = bases[position]
                let classe = 'adn-case'
                if (position === bases.length && phase === 'saisie') {
                  classe += ' courante'
                }
                if (ecrite) {
                  classe += ` base-${ecrite}`
                }
                return (
                  <span key={rangDePaire} className="adn-paire">
                    <span className="adn-bits">{paire}</span>
                    <span className={classe}>{ecrite ?? ''}</span>
                  </span>
                )
              })}
            </span>
          </li>
        ))}
      </ol>

      <div className="adn-clavier">
        {BASES.map((base) => (
          <button
            key={base}
            type="button"
            className={`adn-touche base-${base}`}
            aria-disabled={phase !== 'saisie' || bases.length >= nombreDeBases}
            aria-label={`${base}, bits ${BITS_DES_BASES[base]}`}
            onClick={() => ecrire(base)}
          >
            <span className="adn-touche-base">{base}</span>
            <span className="adn-touche-bits">{BITS_DES_BASES[base]}</span>
          </button>
        ))}
        <button
          type="button"
          className="bouton bouton-discret adn-effacer"
          aria-disabled={phase !== 'saisie' || bases.length === 0}
          onClick={effacer}
        >
          Effacer
        </button>
      </div>

      <div className="minijeu-commandes">
        <button
          type="button"
          className="bouton bouton-principal"
          aria-disabled={phase !== 'saisie' || bases.length < nombreDeBases}
          onClick={synthetiser}
        >
          Synthétiser l'ADN
        </button>
        <p id={idDeLAide} className="minijeu-aide">
          Lisez les bits deux par deux. <kbd>A</kbd> <kbd>C</kbd> <kbd>G</kbd> <kbd>T</kbd> pour écrire,{' '}
          <kbd>Retour</kbd> pour effacer, <kbd>Entrée</kbd> pour synthétiser.
        </p>
      </div>
    </div>
  )
}
