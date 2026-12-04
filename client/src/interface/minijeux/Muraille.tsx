import { useId, useReducer, useRef, useState } from 'react'
import {
  compter,
  estMenacee,
  planter,
  type Carte,
  type DonneesMuraille,
  type Parcelle,
  type ReponseAuCoupMuraille,
  type Terrain,
} from '../../../../shared/miniJeux/muraille'
import { touchesDuJeu, useBoucle, useFocusAuDemarrage } from './outils'
import type { PropsDuMiniJeu } from './types'
import './muraille.css'

type Phase = 'plantation' | 'attente' | 'bilan' | 'fini'

const COTE = 36
const GAUCHE = 6
const HAUT = 2
const LEGENDE = 390

const SECONDES_AVANT_LE_RESULTAT = 2

const NOMS_DES_TERRAINS: Record<Terrain, string> = {
  libre: 'terre libre',
  sable: 'sable',
  arbre: 'arbre',
  rocher: 'rocher',
  village: 'village',
  ruine: 'village ensablé',
}

function nomDeLaParcelle({ colonne, ligne }: Parcelle): string {
  return `${String.fromCharCode(65 + colonne)}${ligne + 1}`
}

function memeParcelle(a: Parcelle, b: Parcelle): boolean {
  return a.colonne === b.colonne && a.ligne === b.ligne
}

function bornee(valeur: number, maximum: number): number {
  return Math.min(Math.max(valeur, 0), maximum)
}

function Dessin({ terrain, x, y, nouveau }: { terrain: Terrain; x: number; y: number; nouveau: boolean }) {
  const cx = x + COTE / 2
  const cy = y + COTE / 2
  switch (terrain) {
    case 'sable':
      return <path className="muraille-dune" d={`M ${x + 6} ${cy + 4} q 6 -7 12 0 M ${x + 16} ${cy - 5} q 6 -7 12 0`} />
    case 'arbre':
      return (
        <g className={nouveau ? 'muraille-arbre nouveau' : 'muraille-arbre'}>
          <path d={`M ${cx} ${cy + 13} V ${cy + 2}`} />
          <circle cx={cx} cy={cy - 3} r="9" />
        </g>
      )
    case 'rocher':
      return <path className="muraille-rocher" d={`M ${x + 6} ${cy + 10} L ${x + 11} ${cy - 6} L ${cx + 4} ${cy - 11} L ${x + 30} ${cy + 1} L ${x + 28} ${cy + 10} Z`} />
    case 'village':
      return <path className="muraille-village" d={`M ${cx - 10} ${cy + 11} v -11 l 10 -9 l 10 9 v 11 Z M ${cx - 3} ${cy + 11} v -6 h 6 v 6`} />
    case 'ruine':
      return <path className="muraille-ruine" d={`M ${cx - 10} ${cy + 11} v -9 l 6 -5 M ${cx + 3} ${cy - 6} l 7 6 v 11`} />
    default:
      return null
  }
}

export function Muraille({ donnees, enPause, annoncer, jouerUnCoup, terminer }: PropsDuMiniJeu<DonneesMuraille>) {
  const { arbresParTour } = donnees

  const [carte, setCarte] = useState<Carte>(donnees.carte)
  const [nouveaux, setNouveaux] = useState<Parcelle[]>([])
  const [ensablees, setEnsablees] = useState<Parcelle[]>([])
  const [curseur, setCurseur] = useState<Parcelle>({ colonne: 4, ligne: 3 })
  const [tour, setTour] = useState(0)
  const [phase, setPhase] = useState<Phase>('plantation')
  const [message, setMessage] = useState('Les parcelles hachurées seront ensablées au prochain vent.')

  const minuteur = useRef(SECONDES_AVANT_LE_RESULTAT)
  const [, redessiner] = useReducer((image: number) => image + 1, 0)
  const zone = useFocusAuDemarrage<HTMLDivElement>()
  const idDeLAide = useId()
  const idDuMotif = `muraille-hachures-${useId().replace(/[^a-zA-Z0-9]/g, '')}`

  const lignes = carte.length
  const colonnes = carte[0].length
  const villagesAuDepart = compter(donnees.carte, 'village')
  const carteDuTour = planter(carte, nouveaux)
  const restants = arbresParTour - nouveaux.length

  function avancer(secondes: number) {
    minuteur.current -= secondes
    if (minuteur.current <= 0) {
      minuteur.current = Infinity
      setPhase('fini')
      terminer({})
    }
    redessiner()
  }

  useBoucle(avancer, !enPause && phase === 'bilan')

  function description(parcelle: Parcelle): string {
    const terrain = carteDuTour[parcelle.ligne][parcelle.colonne]
    const menace = estMenacee(carteDuTour, parcelle) ? ', menacée par le sable' : ''
    return `${nomDeLaParcelle(parcelle)} : ${NOMS_DES_TERRAINS[terrain]}${menace}.`
  }

  function dire(texte: string) {
    setMessage(texte)
    annoncer(texte)
  }

  function basculer(parcelle: Parcelle) {
    if (phase !== 'plantation' || enPause) {
      return
    }
    setCurseur(parcelle)
    const nom = nomDeLaParcelle(parcelle)
    const dejaPlante = nouveaux.some((autre) => memeParcelle(autre, parcelle))
    if (dejaPlante) {
      setNouveaux(nouveaux.filter((autre) => !memeParcelle(autre, parcelle)))
      dire(`Arbre retiré en ${nom}.`)
    } else if (carte[parcelle.ligne][parcelle.colonne] !== 'libre') {
      dire('On ne plante que sur une terre libre.')
    } else if (restants === 0) {
      dire("Plus d'arbre pour ce tour : laissez souffler le vent.")
    } else {
      setNouveaux([...nouveaux, parcelle])
      dire(`Arbre planté en ${nom}. Encore ${restants - 1} pour ce tour.`)
    }
  }

  function deplacer(versLaDroite: number, versLeBas: number) {
    if (phase !== 'plantation') {
      return
    }
    const nouveau = {
      colonne: bornee(curseur.colonne + versLaDroite, colonnes - 1),
      ligne: bornee(curseur.ligne + versLeBas, lignes - 1),
    }
    setCurseur(nouveau)
    annoncer(description(nouveau))
  }

  function messageDuVent(avant: Carte, apres: Carte, fini: boolean): string {
    const perdus = compter(avant, 'village') - compter(apres, 'village')
    const restantsApres = compter(apres, 'village')
    const nouveauSable = compter(apres, 'sable') - compter(avant, 'sable')
    let texte = `Le vent souffle : ${nouveauSable} parcelle${nouveauSable > 1 ? 's' : ''} de plus sous le sable.`
    if (perdus > 0) {
      texte += perdus > 1 ? ` ${perdus} villages sont ensablés.` : ' Un village est ensablé.'
    }
    if (fini && restantsApres === villagesAuDepart) {
      texte = 'Le sable ne passe plus : la muraille tient.'
    } else if (fini) {
      texte += ' Le sable ne peut plus avancer.'
    }
    return texte
  }

  async function laisserSouffler() {
    if (phase !== 'plantation' || enPause) {
      return
    }
    setPhase('attente')
    const reponse = await jouerUnCoup<ReponseAuCoupMuraille>({ tour, arbres: nouveaux }).catch(() => null)
    if (!reponse) {
      return
    }
    const avant = planter(carte, nouveaux)
    const nouvellementEnsablees: Parcelle[] = []
    reponse.carte.forEach((rangee, ligne) =>
      rangee.forEach((terrain, colonne) => {
        if (terrain !== avant[ligne][colonne]) {
          nouvellementEnsablees.push({ colonne, ligne })
        }
      }),
    )
    const texte = messageDuVent(avant, reponse.carte, reponse.fini)
    setCarte(reponse.carte)
    setNouveaux([])
    setEnsablees(nouvellementEnsablees)
    setTour(tour + 1)
    dire(texte)
    if (reponse.fini) {
      minuteur.current = SECONDES_AVANT_LE_RESULTAT
      setPhase('bilan')
    } else {
      setPhase('plantation')
    }
  }

  const parcelles: Parcelle[] = carte.flatMap((rangee, ligne) => rangee.map((_, colonne) => ({ colonne, ligne })))

  return (
    <div
      ref={zone}
      className="minijeu-zone muraille"
      tabIndex={0}
      aria-describedby={idDeLAide}
      onKeyDown={touchesDuJeu({
        ArrowLeft: () => deplacer(-1, 0),
        ArrowRight: () => deplacer(1, 0),
        ArrowUp: () => deplacer(0, -1),
        ArrowDown: () => deplacer(0, 1),
        ' ': () => basculer(curseur),
        Enter: () => basculer(curseur),
        v: laisserSouffler,
        V: laisserSouffler,
      })}
    >
      <div className="minijeu-tableau">
        <span>Tour {tour + 1}</span>
        <span>
          Arbres à planter : {phase === 'plantation' ? restants : 0} / {arbresParTour}
        </span>
        <span>
          Villages : {compter(carte, 'village')} / {villagesAuDepart}
        </span>
      </div>

      <svg
        className="muraille-scene"
        viewBox="0 0 560 220"
        role="img"
        aria-label="Une carte en parcelles : le désert en haut, les villages en bas, quelques rochers entre les deux."
      >
        <defs>
          <pattern id={idDuMotif} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line className="muraille-hachure" x1="0" y1="0" x2="0" y2="6" />
          </pattern>
        </defs>

        {parcelles.map((parcelle) => {
          const x = GAUCHE + parcelle.colonne * COTE
          const y = HAUT + parcelle.ligne * COTE
          const terrain = carteDuTour[parcelle.ligne][parcelle.colonne]
          const ensable = terrain === 'sable' || terrain === 'ruine'
          const recent = ensablees.some((autre) => memeParcelle(autre, parcelle))
          const nouveau = nouveaux.some((autre) => memeParcelle(autre, parcelle))
          let classe = ensable ? 'muraille-sol ensable' : 'muraille-sol'
          if (recent) {
            classe += ' recent'
          }
          return (
            <g key={`${parcelle.colonne}-${parcelle.ligne}`} className="muraille-parcelle" onPointerDown={() => basculer(parcelle)}>
              <rect className={classe} x={x} y={y} width={COTE} height={COTE} />
              {phase === 'plantation' && estMenacee(carteDuTour, parcelle) && (
                <rect className="muraille-menace" x={x} y={y} width={COTE} height={COTE} fill={`url(#${idDuMotif})`} />
              )}
              <Dessin terrain={terrain} x={x} y={y} nouveau={nouveau} />
            </g>
          )
        })}

        {phase === 'plantation' && (
          <rect
            className="muraille-curseur"
            x={GAUCHE + curseur.colonne * COTE + 2}
            y={HAUT + curseur.ligne * COTE + 2}
            width={COTE - 4}
            height={COTE - 4}
          />
        )}

        <g className="muraille-legende" aria-hidden="true">
          <text className="muraille-repere" x={LEGENDE} y={HAUT + COTE / 2 + 4}>
            ← Désert
          </text>
          <text className="muraille-repere" x={LEGENDE} y={HAUT + (lignes - 0.5) * COTE + 4}>
            ← Villages
          </text>
          {(['arbre', 'rocher'] as Terrain[]).map((terrain, rang) => (
            <g key={terrain} transform={`translate(${LEGENDE} ${HAUT + (rang + 1) * COTE})`}>
              <rect className="muraille-sol" width={COTE} height={COTE} />
              <Dessin terrain={terrain} x={0} y={0} nouveau={false} />
              <text x={COTE + 10} y={COTE / 2 + 4}>
                {NOMS_DES_TERRAINS[terrain]}
              </text>
            </g>
          ))}
          <g transform={`translate(${LEGENDE} ${HAUT + 3 * COTE})`}>
            <rect className="muraille-sol" width={COTE} height={COTE} />
            <rect className="muraille-menace" width={COTE} height={COTE} fill={`url(#${idDuMotif})`} />
            <text x={COTE + 10} y={COTE / 2 + 4}>
              menacé
            </text>
          </g>
        </g>
      </svg>

      <p className="minijeu-message">{message}</p>

      <div className="minijeu-commandes">
        <button
          type="button"
          className="bouton bouton-principal"
          aria-disabled={phase !== 'plantation'}
          onClick={laisserSouffler}
        >
          Laisser souffler le vent
        </button>
        <p id={idDeLAide} className="minijeu-aide">
          <kbd>←</kbd> <kbd>↑</kbd> <kbd>→</kbd> <kbd>↓</kbd> puis <kbd>Espace</kbd>, ou un clic, pour planter ou retirer un
          arbre. <kbd>V</kbd> : le vent souffle.
        </p>
      </div>
    </div>
  )
}
