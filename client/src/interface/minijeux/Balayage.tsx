import { useId, useReducer, useRef, useState } from 'react'
import {
  EFFACER,
  NOMS_DES_VITESSES,
  ecrire,
  type DonneesBalayage,
  type ReponseBalayage,
  type Selection,
  type Vitesse,
} from '../../../../shared/miniJeux/balayage'
import { touchesDuJeu, useBoucle, useFocusAuDemarrage } from './outils'
import type { PropsDuMiniJeu } from './types'
import './balayage.css'

type Phase = 'pret' | 'lignes' | 'lettres' | 'fini'

const VITESSES: Vitesse[] = ['lente', 'moyenne', 'rapide']

function nomDeLaCase(lettre: string): string {
  return lettre === EFFACER ? 'Effacer' : lettre
}

export function Balayage({ donnees, enPause, annoncer, terminer }: PropsDuMiniJeu<DonneesBalayage>) {
  const { mot, grille, secondesParVitesse, passagesAvantRetour, secondesMaximum } = donnees

  const [phase, setPhase] = useState<Phase>('pret')
  const [vitesse, setVitesse] = useState<Vitesse>(donnees.vitesseParDefaut)
  const [ligne, setLigne] = useState(0)
  const [colonne, setColonne] = useState(0)
  const [selections, setSelections] = useState<Selection[]>([])
  const [, redessiner] = useReducer((image: number) => image + 1, 0)

  const minuteur = useRef(0)
  const passages = useRef(0)
  const temps = useRef(0)
  const zone = useFocusAuDemarrage<HTMLDivElement>()
  const idDeLAide = useId()

  const texte = ecrire(grille, selections)
  const intervalle = secondesParVitesse[vitesse]

  function annoncerLaLigne(rang: number) {
    annoncer(`Ligne ${rang + 1} : ${grille[rang].map(nomDeLaCase).join(' ')}`)
  }

  function ligneSuivante() {
    const suivante = (ligne + 1) % grille.length
    setLigne(suivante)
    annoncerLaLigne(suivante)
  }

  function lettreSuivante() {
    let suivante = colonne + 1
    if (suivante >= grille[ligne].length) {
      suivante = 0
      passages.current++
      if (passages.current >= passagesAvantRetour) {
        revenirAuxLignes()
        return
      }
    }
    setColonne(suivante)
    annoncer(nomDeLaCase(grille[ligne][suivante]))
  }

  function revenirAuxLignes() {
    setPhase('lignes')
    setLigne(0)
    annoncerLaLigne(0)
  }

  function avancer(secondes: number) {
    temps.current += secondes
    if (temps.current >= secondesMaximum) {
      finir(selections)
      return
    }
    minuteur.current -= secondes
    if (minuteur.current <= 0) {
      minuteur.current = intervalle
      if (phase === 'lignes') {
        ligneSuivante()
      } else {
        lettreSuivante()
      }
    }
    redessiner()
  }

  useBoucle(avancer, !enPause && (phase === 'lignes' || phase === 'lettres'))

  function finir(toutes: Selection[]) {
    if (phase === 'fini') {
      return
    }
    setPhase('fini')
    const reponse: ReponseBalayage = { selections: toutes }
    terminer(reponse)
  }

  function selectionner() {
    if (enPause || phase === 'fini') {
      return
    }
    zone.current?.focus({ preventScroll: true })
    minuteur.current = intervalle
    if (phase === 'pret') {
      setPhase('lignes')
      annoncerLaLigne(0)
      return
    }
    if (phase === 'lignes') {
      passages.current = 0
      setColonne(0)
      setPhase('lettres')
      annoncer(nomDeLaCase(grille[ligne][0]))
      return
    }
    const nouvelles = [...selections, { ligne, colonne }]
    const nouveauTexte = ecrire(grille, nouvelles)
    setSelections(nouvelles)
    if (nouveauTexte === mot) {
      annoncer(`${mot} : le mot est écrit.`)
      finir(nouvelles)
      return
    }
    annoncer(`Écrit : ${nouveauTexte.split('').join(' ') || 'rien'}.`)
    revenirAuxLignes()
  }

  function changerDeVitesse(nouvelle: Vitesse) {
    setVitesse(nouvelle)
    minuteur.current = Math.min(minuteur.current, secondesParVitesse[nouvelle])
    zone.current?.focus({ preventScroll: true })
  }

  function classeDeLaCase(rangDeLigne: number, rangDeColonne: number): string {
    let classe = 'balayage-case'
    if (grille[rangDeLigne][rangDeColonne] === EFFACER) {
      classe += ' effacer'
    }
    if (phase === 'lettres' && rangDeLigne === ligne && rangDeColonne === colonne) {
      classe += ' allumee'
    }
    return classe
  }

  const tempsRestant = Math.max(0, Math.ceil(secondesMaximum - temps.current))

  return (
    <div
      ref={zone}
      className="minijeu-zone balayage"
      tabIndex={0}
      aria-describedby={idDeLAide}
      onKeyDown={touchesDuJeu({ ' ': selectionner, Enter: selectionner })}
    >
      <div className="minijeu-tableau">
        <span>{selections.length} sélections</span>
        <span>{tempsRestant} s</span>
      </div>

      <div className="balayage-ecran" aria-label={`À dire : ${mot}. Écrit : ${texte || 'rien'}.`} role="img">
        <span className="balayage-consigne">À dire</span>
        <span className="balayage-mot">
          {[...mot].map((lettre, rang) => {
            const ecrite = texte[rang]
            let classe = 'balayage-lettre'
            if (ecrite !== undefined) {
              classe += ecrite === lettre ? ' juste' : ' fausse'
            }
            return (
              <span key={rang} className={classe}>
                <span className="balayage-modele">{lettre}</span>
                <span className="balayage-ecrite">{ecrite ?? ''}</span>
              </span>
            )
          })}
          {texte.length > mot.length && <span className="balayage-trop">{texte.slice(mot.length)}</span>}
        </span>
      </div>

      <div className="balayage-grille" aria-hidden="true" onPointerDown={selectionner}>
        {grille.map((cases, rangDeLigne) => (
          <div
            key={rangDeLigne}
            className={phase === 'lignes' && rangDeLigne === ligne ? 'balayage-ligne allumee' : 'balayage-ligne'}
          >
            {cases.map((lettre, rangDeColonne) => (
              <span key={rangDeColonne} className={classeDeLaCase(rangDeLigne, rangDeColonne)}>
                {lettre}
              </span>
            ))}
          </div>
        ))}
      </div>

      <div className="minijeu-commandes balayage-commandes">
        <button type="button" className="bouton bouton-principal" onClick={selectionner}>
          {phase === 'pret' ? 'Commencer' : 'Sélectionner'}
        </button>
        <div className="balayage-vitesses" role="group" aria-label="Vitesse du balayage">
          {VITESSES.map((choix) => (
            <button
              key={choix}
              type="button"
              className="balayage-vitesse"
              aria-pressed={vitesse === choix}
              onClick={() => changerDeVitesse(choix)}
            >
              {NOMS_DES_VITESSES[choix]}
            </button>
          ))}
        </div>
      </div>
      <p id={idDeLAide} className="minijeu-aide">
        Un seul geste : <kbd>Espace</kbd>, <kbd>Entrée</kbd> ou un clic sur le clavier. {EFFACER} efface la dernière
        lettre.
      </p>
    </div>
  )
}
