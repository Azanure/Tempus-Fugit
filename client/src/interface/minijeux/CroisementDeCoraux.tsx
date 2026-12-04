import { type CSSProperties, useId, useRef, useState } from 'react'
import {
  chaleurSuffisante,
  colonieReussie,
  croissanceSuffisante,
  enCentimetres,
  enDegres,
  type Colonie,
  type DonneesCroisementDeCoraux,
  type ReponseAuCoupCroisementDeCoraux,
} from '../../../../shared/miniJeux/croisementDeCoraux'
import { touchesDuJeu, useBoucle, useFocusAuDemarrage } from './outils'
import type { PropsDuMiniJeu } from './types'
import './croisementDeCoraux.css'

type Phase = 'choix' | 'attente' | 'bilan' | 'fini'

const SECONDES_AVANT_LE_RESULTAT = 2.8

function part(valeur: number, maximum: number): string {
  return `${Math.min(valeur / maximum, 1) * 100}%`
}

function meilleurePour(generation: Colonie[], donnees: DonneesCroisementDeCoraux): number {
  const reussie = generation.findIndex((colonie) =>
    colonieReussie(colonie, donnees.chaleurVisee, donnees.croissanceMinimale),
  )
  if (reussie >= 0) {
    return reussie
  }
  let meilleure = 0
  generation.forEach((colonie, rang) => {
    if (colonie.chaleur > generation[meilleure].chaleur) {
      meilleure = rang
    }
  })
  return meilleure
}

type PropsDuCorail = {
  colonie: Colonie
  donnees: DonneesCroisementDeCoraux
}

function Corail({ colonie, donnees }: PropsDuCorail) {
  const style = {
    '--vigueur': `${Math.round(Math.min(colonie.chaleur / donnees.chaleurVisee, 1) * 100)}%`,
    '--hauteur': 0.45 + 0.55 * Math.min(colonie.croissance / donnees.croissanceMaximale, 1),
  } as CSSProperties
  return (
    <svg className="coraux-dessin" viewBox="0 0 60 44" aria-hidden="true" style={style}>
      <g className="coraux-branches">
        <path d="M30 44 C30 34 29 26 30 16 M30 30 C24 26 20 22 18 12 M30 32 C36 27 41 22 42 10 M24 25 C20 24 15 24 12 20 M37 24 C41 24 45 22 49 18 M30 20 C27 16 26 12 26 6 M30 20 C33 16 34 12 35 7" />
      </g>
      <rect className="coraux-roche" x="12" y="41" width="36" height="3" rx="1.5" />
    </svg>
  )
}

type PropsDeLaJauge = {
  classe: string
  valeur: number
  maximum: number
  seuil: number
  texte: string
  atteint: boolean
}

function Jauge({ classe, valeur, maximum, seuil, texte, atteint }: PropsDeLaJauge) {
  return (
    <span className={`coraux-mesure ${classe}`}>
      <span className="coraux-valeur">
        {texte}
        {atteint && <span className="coraux-atteint"> ✓</span>}
      </span>
      <span className="coraux-jauge">
        <span className="coraux-remplissage" style={{ width: part(valeur, maximum) }} />
        <span className="coraux-seuil" style={{ left: part(seuil, maximum) }} />
      </span>
    </span>
  )
}

export function CroisementDeCoraux({
  donnees,
  enPause,
  annoncer,
  jouerUnCoup,
  terminer,
}: PropsDuMiniJeu<DonneesCroisementDeCoraux>) {
  const [generation, setGeneration] = useState(donnees.premiereGeneration)
  const [choisies, setChoisies] = useState<number[]>([])
  const [croisements, setCroisements] = useState(0)
  const [phase, setPhase] = useState<Phase>('choix')
  const [reussie, setReussie] = useState<number | null>(null)
  const [message, setMessage] = useState('Choisissez deux colonies.')
  const minuteur = useRef(Infinity)
  const zone = useFocusAuDemarrage<HTMLDivElement>()
  const idDeLAide = useId()

  function avancer(secondes: number) {
    minuteur.current -= secondes
    if (minuteur.current <= 0) {
      minuteur.current = Infinity
      setPhase('fini')
      terminer({})
    }
  }

  useBoucle(avancer, !enPause && phase === 'bilan')

  function decrire(colonie: Colonie): string {
    return `supporte ${enDegres(colonie.chaleur)}, pousse de ${enCentimetres(colonie.croissance)}`
  }

  function choisir(rang: number) {
    if (phase !== 'choix') {
      return
    }
    let nouvelles: number[]
    if (choisies.includes(rang)) {
      nouvelles = choisies.filter((choisie) => choisie !== rang)
    } else if (choisies.length < 2) {
      nouvelles = [...choisies, rang]
    } else {
      nouvelles = [choisies[1], rang]
    }
    setChoisies(nouvelles)
    annoncer(`${nouvelles.length} colonie${nouvelles.length > 1 ? 's' : ''} choisie${nouvelles.length > 1 ? 's' : ''}.`)
  }

  async function croiser() {
    if (phase !== 'choix' || choisies.length !== 2) {
      return
    }
    setPhase('attente')
    const reponse = await jouerUnCoup<ReponseAuCoupCroisementDeCoraux>({ parents: choisies }).catch(() => null)
    if (!reponse) {
      return
    }
    const nombre = croisements + 1
    const meilleure = meilleurePour(reponse.generation, donnees)
    setGeneration(reponse.generation)
    setChoisies([])
    setCroisements(nombre)

    let texte = `Génération ${nombre + 1}. Le plus résistant ${decrire(reponse.generation[meilleure])}.`
    if (reponse.reussie) {
      setReussie(meilleure)
      texte = `Réussi : la colonie ${meilleure + 1} ${decrire(reponse.generation[meilleure])}. On peut la replanter.`
    } else if (nombre >= donnees.croisements) {
      texte = `Plus de croisement. ${texte}`
    }
    setMessage(texte)
    annoncer(texte)

    if (reponse.reussie || nombre >= donnees.croisements) {
      minuteur.current = SECONDES_AVANT_LE_RESULTAT
      setPhase('bilan')
    } else {
      setPhase('choix')
    }
  }

  const touches: Record<string, () => void> = { Enter: croiser }
  generation.forEach((_, rang) => {
    touches[String(rang + 1)] = () => choisir(rang)
  })

  return (
    <div
      ref={zone}
      className="minijeu-zone coraux"
      tabIndex={0}
      aria-describedby={idDeLAide}
      onKeyDown={touchesDuJeu(touches)}
    >
      <div className="minijeu-tableau">
        <span>
          Croisement {Math.min(croisements + 1, donnees.croisements)} / {donnees.croisements}
        </span>
        <span>
          Objectif : {enDegres(donnees.chaleurVisee)} et {enCentimetres(donnees.croissanceMinimale)}
        </span>
      </div>

      <div className="coraux-nurserie" key={croisements}>
        {generation.map((colonie, rang) => {
          const choisie = choisies.includes(rang)
          let classe = 'coraux-colonie'
          if (choisie) {
            classe += ' choisie'
          }
          if (reussie === rang) {
            classe += ' reussie'
          }
          return (
            <button
              key={rang}
              type="button"
              className={classe}
              style={{ animationDelay: `${rang * 60}ms` }}
              aria-pressed={choisie}
              aria-disabled={phase !== 'choix'}
              aria-label={`Colonie ${rang + 1} : ${decrire(colonie)}`}
              onClick={() => choisir(rang)}
            >
              <span className="coraux-numero" aria-hidden="true">
                {rang + 1}
              </span>
              <Corail colonie={colonie} donnees={donnees} />
              <Jauge
                classe="chaleur"
                valeur={colonie.chaleur}
                maximum={donnees.chaleurMaximale}
                seuil={donnees.chaleurVisee}
                texte={enDegres(colonie.chaleur)}
                atteint={chaleurSuffisante(colonie, donnees.chaleurVisee)}
              />
              <Jauge
                classe="croissance"
                valeur={colonie.croissance}
                maximum={donnees.croissanceMaximale}
                seuil={donnees.croissanceMinimale}
                texte={enCentimetres(colonie.croissance)}
                atteint={croissanceSuffisante(colonie, donnees.croissanceMinimale)}
              />
            </button>
          )
        })}
      </div>

      <p className="minijeu-message">{message}</p>

      <div className="minijeu-commandes">
        <button
          type="button"
          className="bouton bouton-principal"
          aria-disabled={phase !== 'choix' || choisies.length !== 2}
          onClick={croiser}
        >
          Croiser
        </button>
        <p id={idDeLAide} className="minijeu-aide">
          <kbd>1</kbd> à <kbd>6</kbd> ou un clic : deux colonies, <kbd>Entrée</kbd> : les croiser. Rouge : chaleur
          supportée, vert : croissance ; le trait marque l'objectif.
        </p>
      </div>
    </div>
  )
}
