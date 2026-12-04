import { type CSSProperties, type ReactNode, useEffect, useId, useReducer, useRef, useState } from 'react'
import {
  NOMS_DES_FORMES,
  type Changement,
  type CoupMemoire,
  type DonneesMemoire,
  type Forme,
  type ReponseDesigner,
  type ReponseRecomposer,
  type Vitrine,
} from '../../../../shared/miniJeux/memoire'
import { useMouvementsReduits } from '../../reglages'
import { touchesDuJeu, useBoucle, useFocusAuDemarrage } from './outils'
import type { PropsDuMiniJeu } from './types'
import './memoire.css'

type Phase = 'memoriser' | 'recomposition' | 'chercher' | 'verdict' | 'fini'

const COLONNES = 4
const SECONDES_APRES_UNE_VITRINE_REUSSIE = 2.5
const SECONDES_APRES_UNE_ERREUR = 4.5

const DESSINS: Record<Forme, ReactNode> = {
  amphore: (
    <>
      <path className="memoire-corps" d="M25 10 h10 v5 c0 3 9 6 9 18 c0 10 -6 16 -14 17 c-8 -1 -14 -7 -14 -17 c0 -12 9 -15 9 -18 z" />
      <path d="M25 17 c-6 0 -8 4 -6 9 M35 17 c6 0 8 4 6 9" />
    </>
  ),
  globe: (
    <>
      <circle className="memoire-corps" cx="30" cy="25" r="15" />
      <ellipse cx="30" cy="25" rx="6" ry="15" />
      <path d="M15 25 h30 M30 40 v8 M21 50 h18" />
    </>
  ),
  livre: (
    <>
      <path className="memoire-corps" d="M12 16 c6 -2 13 -2 18 2 c5 -4 12 -4 18 -2 v28 c-6 -2 -13 -2 -18 2 c-5 -4 -12 -4 -18 -2 z" />
      <path d="M30 18 v28 M17 23 h8 M17 29 h8 M35 23 h8 M35 29 h8" />
    </>
  ),
  sablier: (
    <>
      <path className="memoire-corps" d="M20 12 h20 c0 10 -8 14 -8 18 c0 4 8 8 8 18 h-20 c0 -10 8 -14 8 -18 c0 -4 -8 -8 -8 -18 z" />
      <path d="M16 12 h28 M16 48 h28 M25 44 h10" />
    </>
  ),
  cle: (
    <>
      <circle className="memoire-corps" cx="19" cy="30" r="8" />
      <circle cx="19" cy="30" r="3" />
      <path d="M27 30 h22 M43 30 v7 M48 30 v5" />
    </>
  ),
  fiole: (
    <>
      <path className="memoire-corps" d="M26 10 h8 v13 l10 17 c3 5 0 10 -6 10 h-16 c-6 0 -9 -5 -6 -10 l10 -17 z" />
      <path d="M23 10 h14 M18 38 h24" />
    </>
  ),
  medaille: (
    <>
      <path d="M23 8 l4 16 M37 8 l-4 16" />
      <circle className="memoire-corps" cx="30" cy="36" r="12" />
      <circle cx="30" cy="36" r="6" />
    </>
  ),
  boussole: (
    <>
      <circle className="memoire-corps" cx="30" cy="30" r="17" />
      <path className="memoire-aiguille" d="M30 16 l4 14 l-4 14 l-4 -14 z" />
      <path d="M30 13 v-3 M30 50 v-3 M13 30 h-3 M50 30 h-3" />
    </>
  ),
  plume: (
    <>
      <path className="memoire-corps" d="M44 10 c-16 4 -24 18 -24 32 c10 -2 22 -14 24 -32 z" />
      <path d="M44 10 c-10 10 -17 22 -24 32 l-5 8" />
    </>
  ),
  coquillage: (
    <>
      <path className="memoire-corps" d="M30 48 l-17 -20 c4 -14 30 -14 34 0 z" />
      <path d="M30 48 l-11 -26 M30 48 l-4 -29 M30 48 l4 -29 M30 48 l11 -26" />
    </>
  ),
}

function decrireLaCase(vitrine: Vitrine, emplacement: number): string {
  const objet = vitrine[emplacement]
  const position = `Case ${emplacement + 1}`
  return objet ? `${position} : ${NOMS_DES_FORMES[objet.forme]}, cartel ${objet.annee}` : `${position} : vide`
}

function decrireLaVitrine(vitrine: Vitrine): string {
  return vitrine
    .map((objet, emplacement) => (objet ? `case ${emplacement + 1}, ${NOMS_DES_FORMES[objet.forme]} ${objet.annee}` : null))
    .filter((texte) => texte !== null)
    .join(' ; ')
}

export function Memoire({ donnees, enPause, annoncer, jouerUnCoup, terminer }: PropsDuMiniJeu<DonneesMemoire>) {
  const { manches, erreursPermises } = donnees

  const [rang, setRang] = useState(0)
  const [phase, setPhase] = useState<Phase>('memoriser')
  const [vitrine, setVitrine] = useState<Vitrine>(manches[0].vitrine)
  const [designes, setDesignes] = useState<number[]>([])
  const [fausses, setFausses] = useState<number[]>([])
  const [changements, setChangements] = useState<Changement[] | null>(null)
  const [erreurs, setErreurs] = useState(0)
  const [curseur, setCurseur] = useState(0)
  const [message, setMessage] = useState('')
  const [, redessiner] = useReducer((image: number) => image + 1, 0)

  const minuteur = useRef(manches[0].secondes)
  const cases = useRef<(HTMLButtonElement | null)[]>([])
  const zone = useFocusAuDemarrage<HTMLDivElement>()
  const idDeLAide = useId()
  const reduits = useMouvementsReduits()

  const manche = manches[rang]

  useEffect(() => {
    annoncer(`Vitrine ${rang + 1} sur ${manches.length}. Mémorisez : ${decrireLaVitrine(manche.vitrine)}.`)
  }, [rang])

  function avancer(secondes: number) {
    minuteur.current -= secondes
    if (minuteur.current <= 0) {
      minuteur.current = Infinity
      if (phase === 'memoriser') {
        recomposer()
      } else {
        vitrineSuivante()
      }
    }
    redessiner()
  }

  useBoucle(avancer, !enPause && (phase === 'memoriser' || phase === 'verdict'))

  function dire(texte: string) {
    setMessage(texte)
    annoncer(texte)
  }

  async function recomposer() {
    if (phase !== 'memoriser') {
      return
    }
    minuteur.current = Infinity
    setPhase('recomposition')
    const coup: CoupMemoire = { type: 'recomposer', manche: rang }
    const reponse = await jouerUnCoup<ReponseRecomposer>(coup).catch(() => null)
    if (!reponse) {
      return
    }
    setVitrine(reponse.vitrine)
    setPhase('chercher')
    const combien = manche.changements > 1 ? `${manche.changements} choses ont changé` : 'Une chose a changé'
    dire(`ARCHIVE a recomposé la vitrine. ${combien} : laquelle ?`)
  }

  async function designer(emplacement: number) {
    if (phase !== 'chercher' || enPause || designes.includes(emplacement)) {
      return
    }
    const nouveaux = [...designes, emplacement]
    setDesignes(nouveaux)
    setCurseur(emplacement)
    const coup: CoupMemoire = { type: 'designer', manche: rang, emplacement }
    const reponse = await jouerUnCoup<ReponseDesigner>(coup).catch(() => null)
    if (!reponse) {
      return
    }
    if (!reponse.juste) {
      setErreurs((nombre) => nombre + 1)
      setFausses((precedentes) => [...precedentes, emplacement])
    }

    if (!reponse.changements) {
      dire(reponse.juste ? 'Bien vu. Il reste un changement.' : "Non, cette case n'a pas changé. Il reste un essai.")
      return
    }
    setChangements(reponse.changements)
    setPhase('verdict')
    const tousTrouves = reponse.changements.every((changement) => nouveaux.includes(changement.emplacement))
    minuteur.current = tousTrouves ? SECONDES_APRES_UNE_VITRINE_REUSSIE : SECONDES_APRES_UNE_ERREUR
    const debut = tousTrouves ? 'Bien vu.' : 'Manqué.'
    dire(`${debut} ${reponse.changements.map((changement) => changement.texte).join(' ')}`)
  }

  function vitrineSuivante() {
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
    setVitrine(suivante.vitrine)
    setDesignes([])
    setFausses([])
    setChangements(null)
    setMessage('')
    setPhase('memoriser')
  }

  function continuer() {
    if (enPause) {
      return
    }
    if (phase === 'memoriser') {
      recomposer()
    } else if (phase === 'verdict') {
      vitrineSuivante()
    }
  }

  function deplacerLeCurseur(decalage: number) {
    const surUneCase = cases.current.some((bouton) => bouton === document.activeElement)
    const suivant = surUneCase ? (curseur + decalage + donnees.emplacements) % donnees.emplacements : curseur
    setCurseur(suivant)
    cases.current[suivant]?.focus()
  }

  function classeDeLaCase(emplacement: number): string {
    let classe = vitrine[emplacement] ? 'memoire-case' : 'memoire-case vide'
    if (designes.includes(emplacement)) {
      classe += fausses.includes(emplacement) ? ' designee fausse' : ' designee'
    }
    if (changements?.some((changement) => changement.emplacement === emplacement)) {
      classe += ' changee'
    }
    return classe
  }

  const secondesRestantes = phase === 'memoriser' ? Math.max(minuteur.current, 0) : 0
  const partDuTemps = reduits ? Math.ceil(secondesRestantes) / manche.secondes : secondesRestantes / manche.secondes
  const recomposee = phase !== 'memoriser'

  let libelleDuBouton = "J'ai mémorisé"
  if (phase === 'verdict') {
    libelleDuBouton = rang + 1 >= manches.length ? 'Terminer' : 'Vitrine suivante'
  } else if (phase === 'chercher' || phase === 'recomposition') {
    libelleDuBouton = 'Désignez une case'
  }

  return (
    <div
      ref={zone}
      className="minijeu-zone memoire"
      tabIndex={0}
      aria-describedby={idDeLAide}
      onKeyDown={touchesDuJeu({
        ArrowLeft: () => deplacerLeCurseur(-1),
        ArrowRight: () => deplacerLeCurseur(1),
        ArrowUp: () => deplacerLeCurseur(-COLONNES),
        ArrowDown: () => deplacerLeCurseur(COLONNES),
        Enter: continuer,
        ' ': continuer,
      })}
    >
      <div className="minijeu-tableau">
        <span>
          Vitrine {rang + 1} / {manches.length} · {recomposee ? 'recomposée par ARCHIVE' : 'à mémoriser'}
        </span>
        <span className={erreurs > erreursPermises ? 'memoire-erreurs trop' : 'memoire-erreurs'}>
          Erreurs : {erreurs} / {erreursPermises} permise{erreursPermises > 1 ? 's' : ''}
        </span>
      </div>

      <div className={recomposee ? 'memoire-vitrine recomposee' : 'memoire-vitrine'} aria-busy={phase === 'recomposition'}>
        {vitrine.map((objet, emplacement) => (
          <button
            key={emplacement}
            ref={(bouton) => {
              cases.current[emplacement] = bouton
            }}
            type="button"
            className={classeDeLaCase(emplacement)}
            tabIndex={emplacement === curseur ? 0 : -1}
            aria-disabled={phase !== 'chercher' || designes.includes(emplacement)}
            aria-label={decrireLaCase(vitrine, emplacement)}
            onFocus={() => setCurseur(emplacement)}
            onClick={() => designer(emplacement)}
          >
            {objet && (
              <span key={`${rang}-${recomposee}`} className="memoire-contenu" aria-hidden="true">
                <svg className="memoire-objet" viewBox="0 0 60 60">
                  {DESSINS[objet.forme]}
                </svg>
                <span className="memoire-cartel">{objet.annee}</span>
              </span>
            )}
          </button>
        ))}
      </div>

      <span className="barre-progression memoire-temps" aria-hidden="true">
        <span className="memoire-temps-restant" style={{ '--part': partDuTemps } as CSSProperties} />
      </span>

      <p className="minijeu-message">{message}</p>

      <div className="minijeu-commandes">
        <button
          type="button"
          className="bouton bouton-principal"
          aria-disabled={phase !== 'memoriser' && phase !== 'verdict'}
          onClick={continuer}
        >
          {libelleDuBouton}
        </button>
        <p id={idDeLAide} className="minijeu-aide">
          Cliquez la case qui a changé, ou <kbd>←</kbd> <kbd>↑</kbd> <kbd>→</kbd> <kbd>↓</kbd> puis <kbd>Entrée</kbd>.
        </p>
      </div>
    </div>
  )
}
