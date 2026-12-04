import { type CSSProperties, useEffect, useId, useReducer, useRef, useState } from 'react'
import {
  BASES,
  PAIRES,
  type Base,
  type DonneesLettreFautive,
  type ReponseAuCoupLettreFautive,
} from '../../../../shared/miniJeux/lettreFautive'
import { useMouvementsReduits } from '../../reglages'
import { touchesDuJeu, useBoucle, useFocusAuDemarrage } from './outils'
import type { PropsDuMiniJeu } from './types'
import './lettreFautive.css'

type Phase = 'choix' | 'attente' | 'verdict' | 'fini'

const SECONDES_APRES_LE_VERDICT = 3.5

function parCodons(brin: string): number[][] {
  const codons: number[][] = []
  for (let debut = 0; debut < brin.length; debut += 3) {
    codons.push(Array.from({ length: Math.min(3, brin.length - debut) }, (_, rang) => debut + rang))
  }
  return codons
}

function epeler(brin: string): string {
  return [...brin].join(' ')
}

export function LettreFautive({ donnees, enPause, annoncer, jouerUnCoup, terminer }: PropsDuMiniJeu<DonneesLettreFautive>) {
  const { manches, manchesNecessaires } = donnees

  const [rang, setRang] = useState(0)
  const [phase, setPhase] = useState<Phase>('choix')
  const [brin, setBrin] = useState(manches[0].patient)
  const [curseur, setCurseur] = useState(0)
  const [verdict, setVerdict] = useState<ReponseAuCoupLettreFautive | null>(null)
  const [gueris, setGueris] = useState(0)
  const [message, setMessage] = useState('')
  const [, redessiner] = useReducer((image: number) => image + 1, 0)

  const minuteur = useRef(manches[0].secondes)
  const zone = useFocusAuDemarrage<HTMLDivElement>()
  const idDeLAide = useId()
  const reduits = useMouvementsReduits()

  const manche = manches[rang]
  const codons = parCodons(manche.patient)

  useEffect(() => {
    const fautes = manche.nombreDeFautes > 1 ? `${manche.nombreDeFautes} lettres fautives` : 'une lettre fautive'
    const reference = manche.complementaire ? 'Brin complémentaire sain' : 'Référence saine'
    annoncer(
      `Patient ${rang + 1} sur ${manches.length} : ${manche.titre}, ${fautes}. ` +
        `${reference} : ${epeler(manche.reference)}. Patient : ${epeler(manche.patient)}.`,
    )
  }, [rang])

  function avancer(secondes: number) {
    minuteur.current -= secondes
    if (minuteur.current <= 0) {
      minuteur.current = Infinity
      if (phase === 'choix') {
        injecter()
      } else {
        patientSuivant()
      }
    }
    redessiner()
  }

  useBoucle(avancer, !enPause && (phase === 'choix' || phase === 'verdict'))

  function deplacer(decalage: number) {
    if (phase !== 'choix') {
      return
    }
    const position = Math.min(brin.length - 1, Math.max(0, curseur + decalage))
    setCurseur(position)
    annoncer(`Lettre ${position + 1} : ${brin[position]}, en face : ${manche.reference[position]}.`)
  }

  function choisir(position: number) {
    if (phase !== 'choix') {
      return
    }
    setCurseur(position)
    zone.current?.focus({ preventScroll: true })
  }

  function remplacer(lettre: Base) {
    if (phase !== 'choix' || enPause) {
      return
    }
    setBrin(brin.slice(0, curseur) + lettre + brin.slice(curseur + 1))
    annoncer(`Lettre ${curseur + 1} remplacée par ${lettre}.`)
  }

  function retablir() {
    remplacer(manche.patient[curseur] as Base)
  }

  async function injecter() {
    if (phase !== 'choix') {
      return
    }
    setPhase('attente')
    minuteur.current = Infinity
    zone.current?.focus({ preventScroll: true })
    const reponse = await jouerUnCoup<ReponseAuCoupLettreFautive>({ manche: rang, brin }).catch(() => null)
    if (!reponse) {
      return
    }
    if (reponse.juste) {
      setGueris((nombre) => nombre + 1)
    }
    const texte = reponse.juste
      ? 'Correction réussie : le patient est guéri.'
      : `Ce n'est pas tout à fait ça. ${manche.explication}`
    setVerdict(reponse)
    setMessage(texte)
    annoncer(reponse.juste ? texte : `${texte} Le brin sain était : ${epeler(reponse.sain)}.`)
    minuteur.current = SECONDES_APRES_LE_VERDICT
    setPhase('verdict')
  }

  function patientSuivant() {
    if (phase !== 'verdict') {
      return
    }
    minuteur.current = Infinity
    if (rang + 1 >= manches.length) {
      setPhase('fini')
      terminer({})
      return
    }
    const suivante = manches[rang + 1]
    minuteur.current = suivante.secondes
    setRang(rang + 1)
    setBrin(suivante.patient)
    setCurseur(0)
    setVerdict(null)
    setMessage('')
    setPhase('choix')
  }

  function lettre(base: Base) {
    return () => remplacer(base)
  }

  function classeDuPatient(position: number): string {
    let classe = 'lettre-case lettre-patient'
    if (verdict) {
      const fautive = manche.patient[position] !== verdict.sain[position] || brin[position] !== verdict.sain[position]
      if (fautive) {
        classe += brin[position] === verdict.sain[position] ? ' guerie' : ' fausse'
      }
      return classe
    }
    if (brin[position] !== manche.patient[position]) {
      classe += ' retouchee'
    }
    if (position === curseur && phase === 'choix') {
      classe += ' curseur'
    }
    return classe
  }

  const tempsRestant = phase === 'choix' ? Math.max(minuteur.current, 0) : 0
  const partDuTemps = (reduits ? Math.ceil(tempsRestant) : tempsRestant) / manche.secondes

  return (
    <div
      ref={zone}
      className="minijeu-zone lettre"
      tabIndex={0}
      aria-describedby={idDeLAide}
      onKeyDown={touchesDuJeu({
        ArrowLeft: () => deplacer(-1),
        ArrowRight: () => deplacer(1),
        a: lettre('A'),
        A: lettre('A'),
        c: lettre('C'),
        C: lettre('C'),
        g: lettre('G'),
        G: lettre('G'),
        t: lettre('T'),
        T: lettre('T'),
        Backspace: retablir,
        Delete: retablir,
        Enter: () => (phase === 'verdict' ? patientSuivant() : injecter()),
        ' ': patientSuivant,
      })}
    >
      <div className="minijeu-tableau">
        <span>
          Patient {rang + 1} / {manches.length} · {manche.titre}
        </span>
        <span>
          Guéris {gueris} / {manchesNecessaires} nécessaires
        </span>
      </div>

      <div className={manche.complementaire ? 'lettre-scene complementaire' : 'lettre-scene'}>
        <p className="lettre-etiquette">
          {manche.complementaire ? 'Brin complémentaire sain · A face à T, C face à G' : 'Référence saine'}
        </p>
        <div className="lettre-brin" aria-hidden="true">
          {codons.map((codon, rangDuCodon) => (
            <span key={rangDuCodon} className="lettre-codon">
              {codon.map((position) => (
                <span key={position} className="lettre-case lettre-reference">
                  {manche.reference[position]}
                </span>
              ))}
            </span>
          ))}
        </div>

        {manche.complementaire && (
          <div className="lettre-brin lettre-barreaux" aria-hidden="true">
            {codons.map((codon, rangDuCodon) => (
              <span key={rangDuCodon} className="lettre-codon">
                {codon.map((position) => (
                  <span key={position} className="lettre-barreau" />
                ))}
              </span>
            ))}
          </div>
        )}

        <div className="lettre-brin" aria-hidden="true">
          {codons.map((codon, rangDuCodon) => (
            <span key={rangDuCodon} className="lettre-codon">
              {codon.map((position) => (
                <button
                  key={position}
                  type="button"
                  tabIndex={-1}
                  className={classeDuPatient(position)}
                  onClick={() => choisir(position)}
                >
                  {brin[position]}
                  {verdict && brin[position] !== verdict.sain[position] && (
                    <span className="lettre-attendue">{verdict.sain[position]}</span>
                  )}
                </button>
              ))}
            </span>
          ))}
        </div>
        <p className="lettre-etiquette">
          ADN du patient · {manche.nombreDeFautes > 1 ? `${manche.nombreDeFautes} lettres fautives` : 'une lettre fautive'}
        </p>

        <span className="barre-progression lettre-temps" aria-hidden="true">
          <span className="lettre-temps-restant" style={{ '--part': partDuTemps } as CSSProperties} />
        </span>
      </div>

      <p className="minijeu-message">{message}</p>

      <div className="minijeu-commandes">
        <div className="lettre-bases">
          {BASES.map((base) => (
            <button
              key={base}
              type="button"
              className="lettre-base"
              aria-disabled={phase !== 'choix'}
              aria-label={`Remplacer par ${base}`}
              onClick={() => remplacer(base)}
            >
              {base}
            </button>
          ))}
        </div>
        <button type="button" className="bouton bouton-principal" aria-disabled={phase !== 'choix'} onClick={injecter}>
          Injecter
        </button>
      </div>
      <p id={idDeLAide} className="minijeu-aide">
        <kbd>←</kbd> <kbd>→</kbd> choisir une lettre · <kbd>A</kbd> <kbd>C</kbd> <kbd>G</kbd> <kbd>T</kbd> la remplacer ·{' '}
        <kbd>Entrée</kbd> injecter. Paires : A–{PAIRES.A}, C–{PAIRES.C}.
      </p>
    </div>
  )
}
