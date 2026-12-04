import { type CSSProperties, useEffect, useRef, useState } from 'react'
import { ANNEE_DE_DEPART, ANNEE_DU_RETOUR, anneeActuelle, INVENTIONS_DANS_L_ORDRE } from '../../../shared/avenir'
import type { OeuvreVue, Visiteur } from '../../../shared/types'
import { useEtat } from '../etat'
import { type Rectangle, SOCLE_DU_BATIMENT, TERRASSE } from '../monde/agencement'
import { CONSTRUCTIONS } from '../monde/constructions'
import { BAIE, CONSTRUCTIONS_SUR_LA_CARTE, NIVEAU_EN_2026, niveauDeLaMer, niveauDeLaMerEn } from '../monde/relief'
import { useReglages } from '../reglages'
import {
  CASES_PAR_COTE,
  colorierLaCarte,
  collinesAuSec,
  COTE_DE_LA_CARTE,
  dansLaCarte,
  EMPRISE_DE_LA_CARTE,
  partDesTerresNoyees,
  placeSurLaCarte,
  type ReliefDeLaCarte,
  reliefDeLaCarte,
} from './reliefDeLaCarte'

const DUREE_D_UNE_ANNEE = 700
const GRADUATIONS = [2026, 2031, 2036, 2041, 2046]
const NOMBRE_DE_COLLINES = 8

type InventionSurLaCarte = {
  id: string
  titre: string
  annee: number
  x: number
  z: number
  lieu: string
}

function inventionsApparues(visiteur: Visiteur | null, oeuvres: OeuvreVue[]): InventionSurLaCarte[] {
  if (!visiteur) {
    return []
  }

  return CONSTRUCTIONS_SUR_LA_CARTE.filter((construction) => visiteur.inventionsSurLaCarte.includes(construction.id)).map(
    (construction) => {
      const invention = INVENTIONS_DANS_L_ORDRE.find((candidate) => candidate.id === construction.id)
      const oeuvre = oeuvres.find((candidate) => candidate.id === construction.id)
      return {
        id: construction.id,
        titre: oeuvre?.details?.titre ?? 'Invention voilée',
        annee: invention?.annee ?? ANNEE_DE_DEPART,
        x: construction.position[0],
        z: construction.position[2],
        lieu: CONSTRUCTIONS[construction.id]?.lieu ?? 'colline',
      }
    },
  )
}

function niveauDeLAnnee(annee: number, visiteur: Visiteur | null): number {
  if (visiteur && annee === anneeActuelle(visiteur)) {
    return niveauDeLaMer(visiteur.dansLePasse, visiteur.inventionsSurLaCarte.length)
  }
  return niveauDeLaMerEn(annee)
}

function enMetres(hauteur: number): string {
  const arrondie = Math.round(hauteur)
  return `${arrondie} mètre${arrondie > 1 ? 's' : ''}`
}

function descriptionDeLAnnee(annee: number, niveau: number, relief: ReliefDeLaCarte | null): string {
  const part = relief ? Math.round(partDesTerresNoyees(relief, niveau) * 100) : null
  const recouvert = part === null ? '' : `En ${annee}, la mer a recouvert ${part} % des terres de 2026. `

  if (annee >= ANNEE_DU_RETOUR) {
    return recouvert + 'Après le grand départ, elle a tout englouti : seul le musée dépasse encore des flots.'
  }

  const montee = niveau - NIVEAU_EN_2026
  const collines = collinesAuSec(niveau)
  const texteDesCollines =
    collines === NOMBRE_DE_COLLINES ? 'Les huit collines restent au sec.' : `${collines} collines sur huit restent au sec.`
  if (montee < 0.5) {
    return `${recouvert}La plaine descend en pente douce jusqu'à la mer. ${texteDesCollines}`
  }
  return `${recouvert}Elle est montée de ${enMetres(montee)} depuis 2026. ${texteDesCollines}`
}

function Rect({ zone, className }: { zone: Rectangle; className: string }) {
  return (
    <rect
      className={className}
      x={zone.x[0]}
      y={zone.z[0]}
      width={zone.x[1] - zone.x[0]}
      height={zone.z[1] - zone.z[0]}
    />
  )
}

function Surimpression() {
  return (
    <svg
      className="carte-surimpression"
      viewBox={`${EMPRISE_DE_LA_CARTE.x[0]} ${EMPRISE_DE_LA_CARTE.z[0]} ${COTE_DE_LA_CARTE} ${COTE_DE_LA_CARTE}`}
      aria-hidden="true"
      focusable="false"
    >
      <Rect zone={SOCLE_DU_BATIMENT} className="carte-musee" />
      <Rect zone={TERRASSE} className="carte-musee" />
      <text className="carte-nom-du-musee" x={-7} y={42} textAnchor="middle">
        Le musée
      </text>
      <text className="carte-nom" x={BAIE.x} y={BAIE.z} textAnchor="middle" dominantBaseline="middle">
        La baie
      </text>
      <g className="carte-nord" transform={`translate(${EMPRISE_DE_LA_CARTE.x[1] - 22} ${EMPRISE_DE_LA_CARTE.z[0] + 28})`}>
        <path d="M0 -14 L6 5 L0 1.5 L-6 5 Z" />
        <text y={20} textAnchor="middle">
          N
        </text>
      </g>
    </svg>
  )
}

function Repere({ invention, engloutie }: { invention: InventionSurLaCarte; engloutie: boolean }) {
  const place = placeSurLaCarte(invention.x, invention.z)
  const part = (invention.x - EMPRISE_DE_LA_CARTE.x[0]) / COTE_DE_LA_CARTE
  const cote = part > 0.7 ? 'repere-a-droite' : part < 0.3 ? 'repere-a-gauche' : ''
  const classes = ['repere', 'repere-invention', `repere-${invention.lieu}`, cote]
  if (engloutie) {
    classes.push('repere-englouti')
  }
  const etat = engloutie ? ', sous la mer' : ''

  return (
    <span className={classes.join(' ')} style={place} role="img" tabIndex={0} aria-label={`${invention.titre}, ${invention.annee}${etat}`}>
      <span className="symbole-d-invention" aria-hidden="true" />
      <span className="repere-nom" aria-hidden="true">
        <strong>{invention.titre}</strong> {invention.annee}
        {etat}
      </span>
    </span>
  )
}

function Chronologie({
  annee,
  actuelle,
  enLecture,
  choisir,
  basculerLaLecture,
}: {
  annee: number
  actuelle: number
  enLecture: boolean
  choisir: (annee: number) => void
  basculerLaLecture: () => void
}) {
  const partActuelle = (actuelle - ANNEE_DE_DEPART) / (ANNEE_DU_RETOUR - ANNEE_DE_DEPART)

  return (
    <div className="chronologie">
      <button
        className="bouton bouton-discret chronologie-lecture"
        onClick={basculerLaLecture}
        aria-label={enLecture ? 'Arrêter le défilement des années' : 'Faire défiler les années'}
      >
        <span aria-hidden="true">{enLecture ? '❚❚' : '▶'}</span>
      </button>

      <div className="chronologie-piste">
        <input
          className="curseur"
          type="range"
          min={ANNEE_DE_DEPART}
          max={ANNEE_DU_RETOUR}
          step={1}
          value={annee}
          onChange={(evenement) => choisir(Number(evenement.target.value))}
          aria-label="Année affichée sur la carte"
          aria-valuetext={annee === actuelle ? `${annee}, l'année où vous êtes` : String(annee)}
        />
        <div className="chronologie-graduations" aria-hidden="true">
          {GRADUATIONS.map((graduation) => (
            <span
              key={graduation}
              style={{ '--part': (graduation - ANNEE_DE_DEPART) / (ANNEE_DU_RETOUR - ANNEE_DE_DEPART) } as CSSProperties}
            >
              {graduation}
            </span>
          ))}
          <span className="chronologie-vous" style={{ '--part': partActuelle } as CSSProperties}>
            Vous
          </span>
        </div>
      </div>

      <output className="chronologie-annee chiffre">{annee}</output>
    </div>
  )
}

function useLectureDesAnnees(annee: number, choisir: (annee: number) => void) {
  const [enLecture, setEnLecture] = useState(false)

  useEffect(() => {
    if (!enLecture) {
      return
    }
    if (annee >= ANNEE_DU_RETOUR) {
      setEnLecture(false)
      return
    }
    const minuterie = window.setTimeout(() => choisir(annee + 1), DUREE_D_UNE_ANNEE)
    return () => window.clearTimeout(minuterie)
  }, [enLecture, annee, choisir])

  function basculerLaLecture() {
    if (enLecture) {
      setEnLecture(false)
      return
    }
    if (annee >= ANNEE_DU_RETOUR) {
      choisir(ANNEE_DE_DEPART)
    }
    setEnLecture(true)
  }

  return { enLecture, basculerLaLecture }
}

export function CarteDuMonde() {
  const visiteur = useEtat((etat) => etat.visiteur)
  const oeuvres = useEtat((etat) => etat.oeuvres)
  const contrasteEleve = useReglages((reglages) => reglages.contrasteEleve)

  const actuelle = visiteur ? anneeActuelle(visiteur) : ANNEE_DU_RETOUR
  const [annee, setAnnee] = useState(actuelle)
  const [relief, setRelief] = useState<ReliefDeLaCarte | null>(null)
  const { enLecture, basculerLaLecture } = useLectureDesAnnees(annee, setAnnee)

  const refCanvas = useRef<HTMLCanvasElement>(null)
  const refImage = useRef<ImageData | null>(null)

  const niveau = niveauDeLAnnee(annee, visiteur)
  const englouties = annee >= ANNEE_DU_RETOUR
  const inventions = inventionsApparues(visiteur, oeuvres).filter((invention) => invention.annee <= annee)
  const surLaTerre = inventions.filter((invention) => dansLaCarte(invention.x, invention.z))
  const dansLeCiel = inventions.filter((invention) => !dansLaCarte(invention.x, invention.z))

  // Laisser le panneau s'afficher avant de calculer le relief, la première fois.
  useEffect(() => {
    const minuterie = window.setTimeout(() => setRelief(reliefDeLaCarte()), 30)
    return () => window.clearTimeout(minuterie)
  }, [])

  useEffect(() => {
    const dessin = refCanvas.current?.getContext('2d')
    if (!dessin || !relief) {
      return
    }
    refImage.current ??= dessin.createImageData(CASES_PAR_COTE, CASES_PAR_COTE)
    colorierLaCarte(refImage.current, relief, niveau, contrasteEleve)
    dessin.putImageData(refImage.current, 0, 0)
  }, [relief, niveau, contrasteEleve])

  return (
    <div className="plans-contenu">
      <div className="carte-et-chronologie">
        <div className="carte-du-monde">
          <canvas ref={refCanvas} width={CASES_PAR_COTE} height={CASES_PAR_COTE} aria-hidden="true" />
          {!relief && <p className="carte-chargement">Le cartographe trace les rivages…</p>}
          <Surimpression />
          {surLaTerre.map((invention) => (
            <Repere key={invention.id} invention={invention} engloutie={englouties} />
          ))}
        </div>
        <Chronologie
          annee={annee}
          actuelle={actuelle}
          enLecture={enLecture}
          choisir={setAnnee}
          basculerLaLecture={basculerLaLecture}
        />
      </div>

      <div className="panneau-colonne plans-colonne">
        <p className="carte-annee">
          <span className="chiffre">{annee}</span>
          {annee === actuelle && <span className="pastille">L'année où vous êtes</span>}
        </p>
        <p className="texte carte-description" aria-live={enLecture ? 'off' : 'polite'}>
          {descriptionDeLAnnee(annee, niveau, relief)}
        </p>

        {visiteur && !visiteur.dansLePasse && (
          <p className="remarque">
            Vous revenez de 2046 : dehors, la mer a tout recouvert. Au Pupitre de l'Avenir, dans le casino, on peut
            rembobiner le monde jusqu'en 2026.
          </p>
        )}

        <ul className="legende" aria-label="Légende de la carte">
          <li>
            <span className="legende-couleur legende-mer" aria-hidden="true" />
            La mer
          </li>
          <li>
            <span className="legende-couleur legende-terre" aria-hidden="true" />
            Les terres
          </li>
          <li>
            <span className="legende-couleur legende-collines" aria-hidden="true" />
            Les collines
          </li>
          <li>
            <span className="legende-couleur legende-musee" aria-hidden="true" />
            Le musée
          </li>
          <li>
            <span className="symbole-d-invention" aria-hidden="true" />
            Une invention
          </li>
        </ul>

        <InventionsDeLAnnee inventions={inventions} dansLeCiel={dansLeCiel} englouties={englouties} />
      </div>
    </div>
  )
}

function InventionsDeLAnnee({
  inventions,
  dansLeCiel,
  englouties,
}: {
  inventions: InventionSurLaCarte[]
  dansLeCiel: InventionSurLaCarte[]
  englouties: boolean
}) {
  if (inventions.length === 0) {
    return (
      <p className="remarque">
        Aucune invention n'est encore apparue sur la carte. Chacune s'achète au Pupitre de l'Avenir, une fois le monde
        rembobiné.
      </p>
    )
  }

  const total = INVENTIONS_DANS_L_ORDRE.length
  return (
    <details className="panneau-repli carte-inventions">
      <summary>
        {inventions.length} / {total} inventions apparues
      </summary>
      {englouties && <p className="remarque">Celles de la terre ferme sont aujourd'hui sous la mer.</p>}
      <ul>
        {inventions.map((invention) => (
          <li key={invention.id}>
            <span className="carte-inventions-annee">{invention.annee}</span> {invention.titre}
          </li>
        ))}
      </ul>
      {dansLeCiel.length > 0 && (
        <p className="remarque">
          Autour de la Lune, hors de la carte : {dansLeCiel.map((invention) => invention.titre).join(', ')}.
        </p>
      )}
    </details>
  )
}
