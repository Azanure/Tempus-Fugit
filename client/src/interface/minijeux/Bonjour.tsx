import { type CSSProperties, useId, useReducer, useRef, useState } from 'react'
import type { DonneesBonjour, ReponseAuCoupBonjour } from '../../../../shared/miniJeux/bonjour'
import { useMouvementsReduits } from '../../reglages'
import { touchesDuJeu, useBoucle, useFocusAuDemarrage } from './outils'
import type { PropsDuMiniJeu } from './types'
import './bonjour.css'

type Phase = 'jeu' | 'attente' | 'bilan' | 'fini'

type Colonne = 'phrases' | 'langues'

type Paire = {
  phrase: number
  langue: number
}

const SECONDES_AVANT_LE_RESULTAT = 1.6

export function Bonjour({ donnees, enPause, annoncer, jouerUnCoup, terminer }: PropsDuMiniJeu<DonneesBonjour>) {
  const { phrases, langues, secondes, erreursPermises } = donnees

  const [phase, setPhase] = useState<Phase>('jeu')
  const [phraseChoisie, setPhraseChoisie] = useState<number | null>(null)
  const [langueChoisie, setLangueChoisie] = useState<number | null>(null)
  const [paires, setPaires] = useState<Paire[]>([])
  const [rate, setRate] = useState<Paire | null>(null)
  const [erreurs, setErreurs] = useState(0)
  const [message, setMessage] = useState('')
  const [, redessiner] = useReducer((image: number) => image + 1, 0)

  const minuteur = useRef(secondes)
  const boutons = useRef<Record<Colonne, (HTMLButtonElement | null)[]>>({ phrases: [], langues: [] })
  const zone = useFocusAuDemarrage<HTMLDivElement>()
  const idDeLAide = useId()
  const reduits = useMouvementsReduits()

  function dire(texte: string) {
    setMessage(texte)
    annoncer(texte)
  }

  function finir(texte: string) {
    minuteur.current = SECONDES_AVANT_LE_RESULTAT
    setPhase('bilan')
    dire(texte)
  }

  function avancer(secondesEcoulees: number) {
    minuteur.current -= secondesEcoulees
    if (minuteur.current <= 0) {
      if (phase === 'jeu') {
        finir('Temps écoulé.')
      } else {
        minuteur.current = Infinity
        setPhase('fini')
        terminer({})
      }
    }
    redessiner()
  }

  useBoucle(avancer, !enPause && (phase === 'jeu' || phase === 'bilan'))

  function phraseTrouvee(phrase: number): Paire | undefined {
    return paires.find((paire) => paire.phrase === phrase)
  }

  function langueTrouvee(langue: number): boolean {
    return paires.some((paire) => paire.langue === langue)
  }

  async function relier(phrase: number, langue: number) {
    setPhase('attente')
    setPhraseChoisie(null)
    setLangueChoisie(null)
    const reponse = await jouerUnCoup<ReponseAuCoupBonjour>({ phrase, langue }).catch(() => null)
    if (!reponse) {
      return
    }
    const texte = phrases[phrase].texte

    if (reponse.juste) {
      const nouvelles = [...paires, { phrase, langue }]
      setPaires(nouvelles)
      setRate(null)
      if (nouvelles.length === phrases.length) {
        finir(`${texte} : ${langues[langue].toLowerCase()}. Toutes les paires sont trouvées !`)
        return
      }
      dire(`Juste. ${texte} : ${langues[langue].toLowerCase()}. ${reponse.note ?? ''}`)
      setPhase('jeu')
      return
    }

    const nouvellesErreurs = erreurs + 1
    setErreurs(nouvellesErreurs)
    setRate({ phrase, langue })
    if (nouvellesErreurs > erreursPermises) {
      finir(`Raté : « ${texte} » n'est pas la bonne langue. Trop d'erreurs.`)
      return
    }
    const compteDesErreurs = `${nouvellesErreurs} erreur${nouvellesErreurs > 1 ? 's' : ''}`
    dire(`Raté : « ${texte} » n'est pas la bonne langue. ${compteDesErreurs} sur ${erreursPermises} permises.`)
    setPhase('jeu')
  }

  function choisirUnePhrase(phrase: number) {
    if (phase !== 'jeu' || enPause || phraseTrouvee(phrase)) {
      return
    }
    setRate(null)
    if (langueChoisie !== null) {
      relier(phrase, langueChoisie)
      return
    }
    setPhraseChoisie(phraseChoisie === phrase ? null : phrase)
  }

  function choisirUneLangue(langue: number) {
    if (phase !== 'jeu' || enPause || langueTrouvee(langue)) {
      return
    }
    setRate(null)
    if (phraseChoisie !== null) {
      relier(phraseChoisie, langue)
      return
    }
    setLangueChoisie(langueChoisie === langue ? null : langue)
  }

  function deplacerLeFocus(versLaDroite: number, versLeBas: number) {
    const actif = document.activeElement
    const colonnes: Colonne[] = ['phrases', 'langues']
    let colonne = 0
    let rang = -1
    colonnes.forEach((nom, indice) => {
      const trouve = boutons.current[nom].indexOf(actif as HTMLButtonElement)
      if (trouve !== -1) {
        colonne = indice
        rang = trouve
      }
    })
    if (rang === -1) {
      boutons.current.phrases[0]?.focus()
      return
    }
    const nouvelleColonne = Math.min(Math.max(colonne + versLaDroite, 0), 1)
    const nouveauRang = (rang + versLeBas + phrases.length) % phrases.length
    boutons.current[colonnes[nouvelleColonne]][nouveauRang]?.focus()
  }

  function classeDuBouton(base: string, choisi: boolean, trouve: boolean, manque: boolean): string {
    let classe = base
    if (choisi) {
      classe += ' choisi'
    }
    if (trouve) {
      classe += ' trouve'
    }
    if (manque) {
      classe += ' rate'
    }
    return classe
  }

  const tempsRestant = phase === 'jeu' ? Math.max(minuteur.current, 0) : 0
  const partDuTemps = reduits ? Math.ceil(tempsRestant) / secondes : tempsRestant / secondes

  return (
    <div
      ref={zone}
      className="minijeu-zone bonjour"
      tabIndex={0}
      aria-describedby={idDeLAide}
      onKeyDown={touchesDuJeu({
        ArrowUp: () => deplacerLeFocus(0, -1),
        ArrowDown: () => deplacerLeFocus(0, 1),
        ArrowLeft: () => deplacerLeFocus(-1, 0),
        ArrowRight: () => deplacerLeFocus(1, 0),
      })}
    >
      <div className="minijeu-tableau">
        <span>
          Paires : {paires.length} / {phrases.length}
        </span>
        <span className={erreurs >= erreursPermises ? 'bonjour-erreurs limite' : 'bonjour-erreurs'}>
          Erreurs : {erreurs} / {erreursPermises} permises
        </span>
      </div>

      <div className="bonjour-table">
        <ul className="bonjour-colonne" aria-label="Salutations">
          {phrases.map((phrase, rang) => {
            const paire = phraseTrouvee(rang)
            return (
              <li key={rang}>
                <button
                  ref={(bouton) => {
                    boutons.current.phrases[rang] = bouton
                  }}
                  type="button"
                  className={classeDuBouton('bonjour-phrase', phraseChoisie === rang, Boolean(paire), rate?.phrase === rang)}
                  aria-pressed={phraseChoisie === rang}
                  aria-disabled={Boolean(paire) || phase !== 'jeu'}
                  onClick={() => choisirUnePhrase(rang)}
                >
                  <span className="bonjour-texte">{phrase.texte}</span>
                  {phrase.transcription && <span className="bonjour-transcription">{phrase.transcription}</span>}
                  {paire && <span className="bonjour-langue-trouvee">✓ {langues[paire.langue]}</span>}
                </button>
              </li>
            )
          })}
        </ul>

        <ul className="bonjour-colonne" aria-label="Langues">
          {langues.map((langue, rang) => {
            const trouvee = langueTrouvee(rang)
            return (
              <li key={rang}>
                <button
                  ref={(bouton) => {
                    boutons.current.langues[rang] = bouton
                  }}
                  type="button"
                  className={classeDuBouton('bonjour-langue', langueChoisie === rang, trouvee, rate?.langue === rang)}
                  aria-pressed={langueChoisie === rang}
                  aria-disabled={trouvee || phase !== 'jeu'}
                  onClick={() => choisirUneLangue(rang)}
                >
                  {langue}
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      <span className="barre-progression bonjour-temps" aria-hidden="true">
        <span className="bonjour-temps-restant" style={{ '--part': partDuTemps } as CSSProperties} />
      </span>

      <p className="minijeu-message">{message}</p>

      <p id={idDeLAide} className="minijeu-aide">
        Une salutation, puis sa langue : un clic, ou <kbd>↑</kbd> <kbd>↓</kbd> <kbd>←</kbd> <kbd>→</kbd> et{' '}
        <kbd>Entrée</kbd>.
      </p>
    </div>
  )
}
