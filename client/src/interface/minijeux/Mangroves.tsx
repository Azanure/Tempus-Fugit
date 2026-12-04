import { useId, useReducer, useRef, useState } from 'react'
import {
  enForce,
  forceApresLaForet,
  maisonALAbri,
  mangrovesDeLaColonne,
  type DonneesMangroves,
  type Plantation,
  type ReponseMangroves,
} from '../../../../shared/miniJeux/mangroves'
import { mouvementsReduits } from '../../reglages'
import { touchesDuJeu, useBoucle, useFocusAuDemarrage } from './outils'
import type { PropsDuMiniJeu } from './types'
import './mangroves.css'

type Phase = 'plantation' | 'tempete' | 'fini'

const GAUCHE = 14
const LARGEUR_DE_COLONNE = 76
const BAS_DE_LA_MER = 46
const HAUT_DE_LA_VASIERE = 50
const HAUTEUR_DE_RANGEE = 40
const HAUT_DU_VILLAGE = 172
const DUREE_DE_LA_TEMPETE = 2.8
const PAUSE_APRES_LA_TEMPETE = 1.8

function xDeLaColonne(colonne: number): number {
  return GAUCHE + colonne * LARGEUR_DE_COLONNE
}

function yDeLaRangee(rangee: number): number {
  return HAUT_DE_LA_VASIERE + rangee * HAUTEUR_DE_RANGEE
}

function centreDeLaRangee(rangee: number): number {
  return yDeLaRangee(rangee) + (HAUTEUR_DE_RANGEE - 2) / 2
}

function memeCase(plantation: Plantation, colonne: number, rangee: number): boolean {
  return plantation.colonne === colonne && plantation.rangee === rangee
}

function Arbre({ colonne, rangee }: Plantation) {
  const x = xDeLaColonne(colonne) + LARGEUR_DE_COLONNE / 2
  const y = centreDeLaRangee(rangee)
  return (
    <g className="mangroves-arbre" transform={`translate(${x} ${y})`}>
      <path className="mangroves-racines" d="M-11 15 Q-7 4 0 3 Q7 4 11 15 M-4 15 Q-2 7 0 3 M4 15 Q2 7 0 3 M0 3 L0 -4" />
      <ellipse className="mangroves-feuillage" cx="0" cy="-7" rx="16" ry="9" />
    </g>
  )
}

function Vague({ colonne, force }: { colonne: number; force: number }) {
  const x = xDeLaColonne(colonne) + 12
  const hauteur = 4 + force * 4
  const bas = BAS_DE_LA_MER - 8
  return (
    <g className="mangroves-vague-au-large">
      <path
        d={`M${x} ${bas} q 13 ${-hauteur} 26 0 q 13 ${-hauteur} 26 0`}
        style={{ strokeWidth: 1.2 + force * 0.5 }}
      />
      <text x={xDeLaColonne(colonne) + LARGEUR_DE_COLONNE / 2} y={14}>
        {force}
      </text>
    </g>
  )
}

function Maison({ colonne, etat }: { colonne: number; etat: 'attente' | 'abri' | 'inondee' }) {
  const x = xDeLaColonne(colonne) + LARGEUR_DE_COLONNE / 2
  const y = HAUT_DU_VILLAGE + 30
  return (
    <g className={`mangroves-maison ${etat}`} transform={`translate(${x} ${y})`}>
      <path d="M-14 12 L-14 -4 L0 -15 L14 -4 L14 12 Z" />
      <rect className="mangroves-porte" x="-3" y="2" width="6" height="10" />
      {etat === 'inondee' && <rect className="mangroves-eau" x="-20" y="2" width="40" height="12" />}
      {etat === 'abri' && (
        <text className="mangroves-verdict" x="22" y="0">
          ✓
        </text>
      )}
      {etat === 'inondee' && (
        <text className="mangroves-verdict" x="22" y="0">
          ✗
        </text>
      )}
    </g>
  )
}

export function Mangroves({ donnees, enPause, annoncer, terminer }: PropsDuMiniJeu<DonneesMangroves>) {
  const { colonnes, rangees, vagues, maisons, forceSupportee } = donnees

  const [plantations, setPlantations] = useState<Plantation[]>([])
  const [curseur, setCurseur] = useState<Plantation>({ colonne: 0, rangee: 0 })
  const [auClavier, setAuClavier] = useState(false)
  const [phase, setPhase] = useState<Phase>('plantation')
  const [message, setMessage] = useState('')
  const [, redessiner] = useReducer((image: number) => image + 1, 0)
  const temps = useRef(0)
  const bilanAnnonce = useRef(false)
  const zone = useFocusAuDemarrage<HTMLDivElement>()
  const idDeLAide = useId()

  const restantes = donnees.mangroves - plantations.length
  const nombreDeMaisons = maisons.filter(Boolean).length

  function forceFinale(colonne: number): number {
    return forceApresLaForet(vagues[colonne], mangrovesDeLaColonne(plantations, colonne))
  }

  function avancer(secondes: number) {
    temps.current += secondes
    if (temps.current >= DUREE_DE_LA_TEMPETE + PAUSE_APRES_LA_TEMPETE) {
      temps.current = -Infinity
      setPhase('fini')
      const reponse: ReponseMangroves = { plantations }
      terminer(reponse)
      return
    }
    if (temps.current >= DUREE_DE_LA_TEMPETE && !bilanAnnonce.current) {
      bilanAnnonce.current = true
      annoncerLeBilan()
    }
    redessiner()
  }

  useBoucle(avancer, !enPause && phase === 'tempete')

  function annoncerLeBilan() {
    let aLAbri = 0
    maisons.forEach((maison, colonne) => {
      if (maison && maisonALAbri(forceFinale(colonne), forceSupportee)) {
        aLAbri++
      }
    })
    const texte = `${aLAbri} maison${aLAbri > 1 ? 's' : ''} sur ${nombreDeMaisons} à l'abri.`
    setMessage(texte)
    annoncer(texte)
  }

  function planter(colonne: number, rangee: number) {
    if (phase !== 'plantation') {
      return
    }
    setCurseur({ colonne, rangee })
    const dejaPlantee = plantations.some((plantation) => memeCase(plantation, colonne, rangee))
    if (dejaPlantee) {
      setPlantations(plantations.filter((plantation) => !memeCase(plantation, colonne, rangee)))
      annoncer(`Mangrove retirée. Il en reste ${restantes + 1} à planter.`)
      return
    }
    if (restantes <= 0) {
      annoncer('Toutes les mangroves sont plantées. Retirez-en une pour la déplacer.')
      return
    }
    setPlantations([...plantations, { colonne, rangee }])
    annoncer(`Mangrove plantée, colonne ${colonne + 1}. Il en reste ${restantes - 1}.`)
  }

  function deplacer(colonnesEnPlus: number, rangeesEnPlus: number) {
    setAuClavier(true)
    const colonne = Math.min(Math.max(curseur.colonne + colonnesEnPlus, 0), colonnes - 1)
    const rangee = Math.min(Math.max(curseur.rangee + rangeesEnPlus, 0), rangees - 1)
    setCurseur({ colonne, rangee })
    const maison = maisons[colonne] ? 'une maison' : 'pas de maison'
    annoncer(`Colonne ${colonne + 1}, rangée ${rangee + 1} : vague de force ${vagues[colonne]}, ${maison}.`)
  }

  function lancer() {
    if (phase !== 'plantation') {
      return
    }
    temps.current = mouvementsReduits() ? DUREE_DE_LA_TEMPETE : 0
    setMessage('')
    setPhase('tempete')
    annoncer('La tempête arrive.')
  }

  function planterAuCurseur() {
    setAuClavier(true)
    planter(curseur.colonne, curseur.rangee)
  }

  const avancement = phase === 'plantation' ? 0 : Math.min(Math.max(temps.current, 0) / DUREE_DE_LA_TEMPETE, 1)
  const front = BAS_DE_LA_MER + avancement * (HAUT_DU_VILLAGE + 14 - BAS_DE_LA_MER)
  const arrivee = avancement >= 1

  function forceAuFront(colonne: number): number {
    const traversees = plantations.filter(
      (plantation) => plantation.colonne === colonne && centreDeLaRangee(plantation.rangee) < front,
    ).length
    return forceApresLaForet(vagues[colonne], traversees)
  }

  function etatDeLaMaison(colonne: number) {
    if (!arrivee) {
      return 'attente'
    }
    return maisonALAbri(forceFinale(colonne), forceSupportee) ? 'abri' : 'inondee'
  }

  const cases: Plantation[] = []
  for (let rangee = 0; rangee < rangees; rangee++) {
    for (let colonne = 0; colonne < colonnes; colonne++) {
      cases.push({ colonne, rangee })
    }
  }

  return (
    <div
      ref={zone}
      className="minijeu-zone mangroves"
      tabIndex={0}
      aria-describedby={idDeLAide}
      onPointerDown={() => setAuClavier(false)}
      onKeyDown={touchesDuJeu({
        ArrowLeft: () => deplacer(-1, 0),
        ArrowRight: () => deplacer(1, 0),
        ArrowUp: () => deplacer(0, -1),
        ArrowDown: () => deplacer(0, 1),
        ' ': planterAuCurseur,
        Enter: planterAuCurseur,
      })}
    >
      <div className="minijeu-tableau">
        <span>
          Mangroves à planter : {restantes} / {donnees.mangroves}
        </span>
        <span>
          {nombreDeMaisons} maisons · elles résistent à une vague de force {forceSupportee}
        </span>
      </div>

      <svg
        className="mangroves-scene"
        viewBox="0 0 560 220"
        role="img"
        aria-label={`La mer en haut, les maisons en bas. Forces des vagues, de gauche à droite : ${vagues.join(', ')}.`}
      >
        <rect className="mangroves-mer" x="0" y="0" width="560" height={BAS_DE_LA_MER} />
        <rect className="mangroves-vasiere" x="0" y={BAS_DE_LA_MER} width="560" height={HAUT_DU_VILLAGE - BAS_DE_LA_MER} />
        <rect className="mangroves-terre" x="0" y={HAUT_DU_VILLAGE} width="560" height={220 - HAUT_DU_VILLAGE} />

        {vagues.map((force, colonne) => (
          <Vague key={colonne} colonne={colonne} force={force} />
        ))}

        {cases.map(({ colonne, rangee }) => (
          <rect
            key={`${colonne}-${rangee}`}
            className="mangroves-case"
            x={xDeLaColonne(colonne) + 2}
            y={yDeLaRangee(rangee)}
            width={LARGEUR_DE_COLONNE - 4}
            height={HAUTEUR_DE_RANGEE - 2}
            rx="3"
            onPointerDown={() => planter(colonne, rangee)}
          />
        ))}

        {plantations.map((plantation) => (
          <Arbre key={`${plantation.colonne}-${plantation.rangee}`} {...plantation} />
        ))}

        {phase === 'plantation' && auClavier && (
          <rect
            className="mangroves-curseur"
            x={xDeLaColonne(curseur.colonne) + 2}
            y={yDeLaRangee(curseur.rangee)}
            width={LARGEUR_DE_COLONNE - 4}
            height={HAUTEUR_DE_RANGEE - 2}
            rx="3"
          />
        )}

        {maisons.map((maison, colonne) =>
          maison ? <Maison key={colonne} colonne={colonne} etat={etatDeLaMaison(colonne)} /> : null,
        )}

        {phase !== 'plantation' &&
          vagues.map((_, colonne) => {
            const force = arrivee ? forceFinale(colonne) : forceAuFront(colonne)
            const y = Math.min(front, HAUT_DU_VILLAGE + 4)
            return (
              <g key={colonne} className="mangroves-front" style={{ opacity: 0.3 + 0.7 * Math.min(force / 4, 1) }}>
                <rect x={xDeLaColonne(colonne) + 4} y={y - 6} width={LARGEUR_DE_COLONNE - 8} height={7} rx="3.5" />
                <text x={xDeLaColonne(colonne) + LARGEUR_DE_COLONNE / 2} y={y - 10}>
                  {enForce(force)}
                </text>
              </g>
            )
          })}
      </svg>

      <p className="minijeu-message">{message}</p>

      <div className="minijeu-commandes">
        <button type="button" className="bouton bouton-principal" aria-disabled={phase !== 'plantation'} onClick={lancer}>
          Lancer la tempête
        </button>
        <p id={idDeLAide} className="minijeu-aide">
          Un clic ou <kbd>←</kbd> <kbd>↑</kbd> <kbd>→</kbd> <kbd>↓</kbd> puis <kbd>Espace</kbd> : planter ou retirer.
          Chaque mangrove divise la vague par deux.
        </p>
      </div>
    </div>
  )
}
