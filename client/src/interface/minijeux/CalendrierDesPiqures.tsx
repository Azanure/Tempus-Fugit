import { useEffect, useId, useRef, useState } from 'react'
import {
  decrireUnTrou,
  instantsDesPiqures,
  protection,
  trousDuCalendrier,
  type DonneesCalendrierDesPiqures,
  type Periode,
  type ReponseCalendrierDesPiqures,
} from '../../../../shared/miniJeux/calendrierDesPiqures'
import { touchesDuJeu, useFocusAuDemarrage } from './outils'
import type { PropsDuMiniJeu } from './types'
import './calendrierDesPiqures.css'

type Phase = 'choix' | 'fini'

type Essai = {
  choix: number[]
  trous: Periode[]
}

const GAUCHE = 46
const DROITE = 548
const HAUT = 14
const BAS = 152
const LIGNE_DES_MOIS = 168
const LIGNE_DU_DISPENSAIRE = 196
const LARGEUR_D_UN_MOIS = (DROITE - GAUCHE) / 12

const DELAI_AVANT_LA_FIN = 1800

const MOIS_ABREGES = ['janv.', 'févr.', 'mars', 'avril', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']

function x(instant: number): number {
  return GAUCHE + instant * LARGEUR_D_UN_MOIS
}

function y(niveau: number): number {
  return BAS - niveau * (BAS - HAUT)
}

function memesMois(premiers: number[], seconds: number[]): boolean {
  const tries = (mois: number[]) => [...mois].sort((un, autre) => un - autre).join()
  return tries(premiers) === tries(seconds)
}

export function CalendrierDesPiqures({ donnees, annoncer, terminer }: PropsDuMiniJeu<DonneesCalendrierDesPiqures>) {
  const { derniere, passages, moisDeProtection, seuil, essais: essaisPermis, nomsDesMois } = donnees

  const [choix, setChoix] = useState<number[]>([])
  const [curseur, setCurseur] = useState(0)
  const [essais, setEssais] = useState<Essai[]>([])
  const [phase, setPhase] = useState<Phase>('choix')
  const [message, setMessage] = useState('')

  const fin = useRef(0)
  const zone = useFocusAuDemarrage<HTMLDivElement>()
  const idDeLAide = useId()

  useEffect(() => () => window.clearTimeout(fin.current), [])

  function courbe(mois: number[]): string {
    const piqures = instantsDesPiqures(derniere, mois)
    const points: string[] = []
    for (let pas = 0; pas <= 240; pas++) {
      const instant = pas / 20
      points.push(`${x(instant).toFixed(1)},${y(protection(instant, piqures, moisDeProtection, seuil)).toFixed(1)}`)
    }
    return points.join(' ')
  }

  function basculer(mois: number) {
    if (phase !== 'choix') {
      return
    }
    setCurseur(passages.indexOf(mois))
    const nom = nomsDesMois[mois]
    if (choix.includes(mois)) {
      setChoix(choix.filter((autre) => autre !== mois))
      annoncer(`Piqûre de ${nom} retirée.`)
      return
    }
    const nouveauChoix = [...choix, mois].slice(-2)
    setChoix(nouveauChoix)
    annoncer(`Piqûre en ${nom}. ${nouveauChoix.length} sur 2.`)
  }

  function deplacer(decalage: number) {
    const rang = (curseur + decalage + passages.length) % passages.length
    setCurseur(rang)
    const mois = passages[rang]
    annoncer(`Passage du dispensaire en ${nomsDesMois[mois]}${choix.includes(mois) ? ', piqûre prévue' : ''}.`)
  }

  function finirBientot(texte: string, tousLesEssais: Essai[]) {
    setPhase('fini')
    setMessage(texte)
    annoncer(texte)
    const reponse: ReponseCalendrierDesPiqures = { essais: tousLesEssais.map((essai) => essai.choix) }
    fin.current = window.setTimeout(() => terminer(reponse), DELAI_AVANT_LA_FIN)
  }

  function valider() {
    if (phase !== 'choix' || choix.length < 2) {
      return
    }
    if (essais.some((essai) => memesMois(essai.choix, choix))) {
      setMessage('Ces deux mois ont déjà été essayés.')
      return
    }
    const trous = trousDuCalendrier(derniere, choix, moisDeProtection)
    const nouveauxEssais = [...essais, { choix, trous }]
    setEssais(nouveauxEssais)

    if (trous.length === 0) {
      finirBientot("Protégé toute l'année : la courbe ne passe jamais sous le seuil.", nouveauxEssais)
      return
    }
    const texte = `Sans protection ${trous.map((trou) => decrireUnTrou(trou, nomsDesMois)).join(', puis ')}.`
    if (nouveauxEssais.length >= essaisPermis) {
      finirBientot(texte, nouveauxEssais)
      return
    }
    setMessage(`${texte} Essayez d'autres mois.`)
    annoncer(texte)
  }

  const dernierEssai = essais.at(-1)
  const resultatAJour = dernierEssai !== undefined && memesMois(dernierEssai.choix, choix)
  const seuilEnY = y(seuil)
  const moisCurseur = passages[curseur]

  return (
    <div
      ref={zone}
      className="minijeu-zone calendrier"
      tabIndex={0}
      aria-describedby={idDeLAide}
      onKeyDown={touchesDuJeu({
        ArrowLeft: () => deplacer(-1),
        ArrowRight: () => deplacer(1),
        ' ': () => basculer(moisCurseur),
        Enter: valider,
      })}
    >
      <div className="minijeu-tableau">
        <span>Piqûres choisies {choix.length} / 2</span>
        <span>
          Essai {Math.min(essais.length + 1, essaisPermis)} / {essaisPermis}
        </span>
      </div>

      <svg
        className="calendrier-scene"
        viewBox="0 0 560 220"
        role="img"
        aria-label={`La protection au fil de l'année. La dernière piqûre date de ${nomsDesMois[derniere + 12]} de l'an passé. Le dispensaire passe en ${passages.map((mois) => nomsDesMois[mois]).join(', ')}.`}
      >
        <rect className="calendrier-fond" x={GAUCHE} y={HAUT} width={DROITE - GAUCHE} height={BAS - HAUT} />
        {Array.from({ length: 11 }, (_, rang) => (
          <line key={rang} className="calendrier-separation" x1={x(rang + 1)} x2={x(rang + 1)} y1={HAUT} y2={BAS} />
        ))}

        {dernierEssai?.trous.map(([debut, finDuTrou]) => (
          <rect
            key={debut}
            className={resultatAJour ? 'calendrier-trou' : 'calendrier-trou ancien'}
            x={x(debut)}
            y={HAUT}
            width={x(finDuTrou) - x(debut)}
            height={BAS - HAUT}
          />
        ))}

        <line className="calendrier-seuil" x1={GAUCHE} x2={DROITE} y1={seuilEnY} y2={seuilEnY} />
        <text className="calendrier-legende a-droite" x={GAUCHE - 6} y={seuilEnY + 4}>
          seuil
        </text>
        <text className="calendrier-legende a-gauche" x={GAUCHE + 6} y={HAUT + 14}>
          Piqûre de {nomsDesMois[derniere + 12]} dernier
        </text>

        <polyline className="calendrier-courbe ancienne" points={courbe([])} />
        {dernierEssai && (
          <polyline
            className={resultatAJour ? 'calendrier-courbe' : 'calendrier-courbe precedente'}
            points={courbe(dernierEssai.choix)}
          />
        )}

        {choix.map((mois) => (
          <line key={mois} className="calendrier-repere" x1={x(mois + 0.5)} x2={x(mois + 0.5)} y1={HAUT} y2={BAS} />
        ))}

        {nomsDesMois.map((nom, mois) => (
          <text key={nom} className="calendrier-mois" x={x(mois + 0.5)} y={LIGNE_DES_MOIS}>
            {MOIS_ABREGES[mois]}
          </text>
        ))}

        {passages.map((mois, rang) => {
          let classe = 'calendrier-passage'
          classe += choix.includes(mois) ? ' choisi' : ''
          classe += rang === curseur ? ' curseur' : ''
          return (
            <g
              key={mois}
              className={classe}
              transform={`translate(${x(mois + 0.5)} ${LIGNE_DU_DISPENSAIRE})`}
              onPointerDown={() => basculer(mois)}
            >
              <circle className="calendrier-anneau" r={17} />
              <circle className="calendrier-bouton" r={13} />
              <path d="M -6 0 L 6 0 M 0 -6 L 0 6" />
            </g>
          )
        })}
      </svg>

      <p className="minijeu-message">{message}</p>

      <div className="minijeu-commandes">
        <button
          type="button"
          className="bouton bouton-principal"
          aria-disabled={phase !== 'choix' || choix.length < 2}
          onClick={valider}
        >
          Valider
        </button>
        <p id={idDeLAide} className="minijeu-aide">
          Un clic sur une croix verte (passage du dispensaire) place une piqûre. Au clavier : <kbd>←</kbd> <kbd>→</kbd>,{' '}
          <kbd>Espace</kbd> pour choisir, <kbd>Entrée</kbd> pour valider.
        </p>
      </div>
    </div>
  )
}
