import { type CSSProperties, useState } from 'react'
import type { IdentifiantDeJeu } from '../../../shared/jeux'
import { SALLES } from '../../../shared/salles'
import type { OeuvreVue, Visiteur } from '../../../shared/types'
import { useEtat } from '../etat'
import {
  BANC,
  BORD_DES_MARCHES,
  BUREAU_D_ACCUEIL,
  centreDe,
  EMPLACEMENTS_DES_OEUVRES,
  HALL,
  MURS,
  PASSAGE,
  PLANS_DES_SALLES,
  POSITION_DU_GARDIEN,
  POSITIONS_DES_JEUX,
  RAYON_DES_TABLES_RONDES,
  type Rectangle,
  SOCLE_DU_BATIMENT,
  TAILLE_DE_LA_TABLE_DE_DES,
  TAILLE_DU_BANC,
  TAILLE_DU_BUREAU,
  TAILLE_DU_PUPITRE,
  TAPIS_DU_CASINO,
  TERRASSE,
} from '../monde/agencement'
import { decouperMur, rectangleAuSol, rectangleAutourDe } from '../monde/construction'
import { positionDuJoueur } from '../monde/positionDuJoueur'
import {
  ETATS_DES_OEUVRES,
  etatDeLOeuvre,
  LIBELLES_DES_ETATS,
  oeuvresDeLaSalle,
  titreDeLOeuvre,
} from './etatsDesOeuvres'

const MARGE = 1.5

const BORNES: Rectangle = {
  x: [SOCLE_DU_BATIMENT.x[0] - MARGE, SOCLE_DU_BATIMENT.x[1] + MARGE],
  z: [BORD_DES_MARCHES.z[0] - MARGE, SOCLE_DU_BATIMENT.z[1] + MARGE],
}
const LARGEUR = BORNES.x[1] - BORNES.x[0]
const PROFONDEUR = BORNES.z[1] - BORNES.z[0]

type TraitDeMur = {
  rectangle: Rectangle
  vitre: boolean
}

// Vus de haut, on ne garde que les morceaux de mur posés au sol : les autres passent au-dessus des portes.
// Un morceau plus bas que son mur est l'allège d'une baie vitrée.
const TRAITS_DES_MURS: TraitDeMur[] = MURS.flatMap((mur) =>
  decouperMur(mur)
    .filter((boite) => Math.abs(boite.centre[1] - boite.taille[1] / 2) < 0.001)
    .map((boite) => ({ rectangle: rectangleAuSol(boite), vitre: boite.taille[1] < mur.hauteur })),
)

const DIRECTIONS = ['le nord', 'le nord-est', "l'est", 'le sud-est', 'le sud', 'le sud-ouest', "l'ouest", 'le nord-ouest']

function dedans(zone: Rectangle, x: number, z: number): boolean {
  return x >= zone.x[0] && x <= zone.x[1] && z >= zone.z[0] && z <= zone.z[1]
}

function lieuDuVisiteur(x: number, z: number): string {
  const plan = PLANS_DES_SALLES.find((candidat) => dedans(candidat.zone, x, z))
  const salle = SALLES.find((candidate) => candidate.id === plan?.id)
  if (salle) {
    return `la salle ${salle.numero}, « ${salle.nom} »`
  }
  if (dedans(TAPIS_DU_CASINO, x, z)) {
    return 'le casino du hall'
  }
  if (dedans(HALL, x, z)) {
    return 'le hall'
  }
  if (dedans(PASSAGE, x, z)) {
    return 'le passage vers la terrasse'
  }
  if (dedans(TERRASSE, x, z)) {
    return 'la terrasse'
  }
  return 'le musée'
}

// Le haut du plan est le nord : les baies du hall regardent l'est, vers la campagne.
function directionDuRegard(regardX: number, regardZ: number): string {
  const angle = Math.atan2(regardX, -regardZ)
  const secteur = Math.round(angle / (Math.PI / 4))
  return DIRECTIONS[(secteur + 8) % 8]
}

function placeSurLePlan(x: number, z: number): CSSProperties {
  return {
    left: `${((x - BORNES.x[0]) / LARGEUR) * 100}%`,
    top: `${((z - BORNES.z[0]) / PROFONDEUR) * 100}%`,
  }
}

function coteDeLEtiquette(x: number): string {
  const part = (x - BORNES.x[0]) / LARGEUR
  if (part < 0.3) {
    return 'repere-a-gauche'
  }
  if (part > 0.7) {
    return 'repere-a-droite'
  }
  return ''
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

function Etiquette({ x, z, children, className = 'plan-etiquette' }: { x: number; z: number; children: string; className?: string }) {
  return (
    <text className={className} x={x} y={z} textAnchor="middle" dominantBaseline="middle">
      {children}
    </text>
  )
}

function positionDuJeu(id: IdentifiantDeJeu): [number, number] {
  return [POSITIONS_DES_JEUX[id][0], POSITIONS_DES_JEUX[id][2]]
}

function Mobilier() {
  const [largeurDesDes, , profondeurDesDes] = TAILLE_DE_LA_TABLE_DE_DES
  const [roulette, vingtAns] = [positionDuJeu('roulette'), positionDuJeu('vingtAns')]

  return (
    <g>
      <Rect zone={TAPIS_DU_CASINO} className="plan-tapis" />
      <circle className="plan-table" cx={roulette[0]} cy={roulette[1]} r={RAYON_DES_TABLES_RONDES} />
      <circle className="plan-table" cx={vingtAns[0]} cy={vingtAns[1]} r={RAYON_DES_TABLES_RONDES} />
      <Rect zone={rectangleAutourDe(POSITIONS_DES_JEUX.archive, largeurDesDes, profondeurDesDes)} className="plan-table" />
      <Rect
        zone={rectangleAutourDe(POSITIONS_DES_JEUX.avenir, TAILLE_DU_PUPITRE[0], TAILLE_DU_PUPITRE[2])}
        className="plan-pupitre"
      />
      <Rect zone={rectangleAutourDe(BUREAU_D_ACCUEIL, TAILLE_DU_BUREAU[0], TAILLE_DU_BUREAU[2])} className="plan-bureau" />
      <circle className="plan-gardien" cx={POSITION_DU_GARDIEN[0]} cy={POSITION_DU_GARDIEN[2]} r={0.45} />
      <Rect zone={rectangleAutourDe(BANC, TAILLE_DU_BANC[0], TAILLE_DU_BANC[2])} className="plan-banc" />
    </g>
  )
}

type PositionDuJoueur = typeof positionDuJoueur

function Joueur({ joueur }: { joueur: PositionDuJoueur }) {
  const angle = (Math.atan2(joueur.regardZ, joueur.regardX) * 180) / Math.PI

  return (
    <g className="plan-joueur" transform={`translate(${joueur.x} ${joueur.z}) rotate(${angle})`}>
      <path className="plan-joueur-champ" d="M0 0 L7 -3.6 A8 8 0 0 1 7 3.6 Z" />
      <circle className="plan-joueur-point" r={1} />
      <path className="plan-joueur-fleche" d="M2.6 0 L0.9 -1.1 L0.9 1.1 Z" />
    </g>
  )
}

const TABLES: { id: IdentifiantDeJeu; nom: string }[] = [
  { id: 'roulette', nom: 'Roue' },
  { id: 'vingtAns', nom: 'Vingt ans' },
  { id: 'archive', nom: 'ARCHIVE' },
]

function Dessin({ joueur }: { joueur: PositionDuJoueur }) {
  const pupitre = positionDuJeu('avenir')

  return (
    <svg
      className="plan-dessin"
      viewBox={`${BORNES.x[0]} ${BORNES.z[0]} ${LARGEUR} ${PROFONDEUR}`}
      aria-hidden="true"
      focusable="false"
    >
      <Rect zone={SOCLE_DU_BATIMENT} className="plan-socle" />
      <Rect zone={TERRASSE} className="plan-socle" />
      <Rect zone={BORD_DES_MARCHES} className="plan-marches" />
      <Rect zone={PASSAGE} className="plan-sol" />
      <Rect zone={HALL} className="plan-sol" />
      {PLANS_DES_SALLES.map((plan) => (
        <Rect key={plan.id} zone={plan.zone} className="plan-salle" />
      ))}

      <Mobilier />

      {TRAITS_DES_MURS.map((trait, index) => (
        <Rect key={index} zone={trait.rectangle} className={trait.vitre ? 'plan-baie' : 'plan-mur'} />
      ))}

      {PLANS_DES_SALLES.map((plan) => {
        const salle = SALLES.find((candidate) => candidate.id === plan.id)
        const [x, z] = centreDe(plan.zone)
        return (
          <g key={plan.id}>
            <Etiquette x={x} z={z - 1.4} className="plan-numero">
              {salle?.numero ?? ''}
            </Etiquette>
            <Etiquette x={x} z={z + 1.3}>
              {salle?.nom ?? ''}
            </Etiquette>
          </g>
        )
      })}

      <Etiquette x={-6} z={-4} className="plan-numero">
        Hall
      </Etiquette>
      <Etiquette x={BUREAU_D_ACCUEIL[0]} z={BUREAU_D_ACCUEIL[2] + 2}>
        Accueil
      </Etiquette>
      {TABLES.map(({ id, nom }) => {
        const [x, z] = positionDuJeu(id)
        return (
          <Etiquette key={id} x={x} z={z} className="plan-etiquette-table">
            {nom}
          </Etiquette>
        )
      })}
      <Etiquette x={pupitre[0] - 1.4} z={pupitre[1] - 2.6} className="plan-etiquette-table">
        Pupitre de l'Avenir
      </Etiquette>
      <Etiquette x={0} z={-41}>
        Terrasse
      </Etiquette>
      <Etiquette x={0} z={21.6}>
        Grande porte
      </Etiquette>

      <g className="plan-nord" transform={`translate(${BORNES.x[1] - 3} ${BORNES.z[0] + 4})`}>
        <path d="M0 -2.6 L1.2 1 L0 0.3 L-1.2 1 Z" />
        <text y={3.4} textAnchor="middle">
          N
        </text>
      </g>

      <Joueur joueur={joueur} />
    </svg>
  )
}

function Repere({ oeuvre, visiteur, nomDeLaSalle }: { oeuvre: OeuvreVue; visiteur: Visiteur | null; nomDeLaSalle: string }) {
  const emplacement = EMPLACEMENTS_DES_OEUVRES.find((place) => place.id === oeuvre.id)
  if (!emplacement) {
    return null
  }

  const [x, , z] = emplacement.position
  const etat = etatDeLOeuvre(oeuvre, visiteur)
  const titre = titreDeLOeuvre(oeuvre, visiteur)

  return (
    <span
      className={`repere ${coteDeLEtiquette(x)}`}
      style={placeSurLePlan(x, z)}
      role="img"
      tabIndex={0}
      aria-label={`${titre}, ${oeuvre.annee}, ${nomDeLaSalle} : ${LIBELLES_DES_ETATS[etat].toLowerCase()}`}
    >
      <span className={`symbole-d-oeuvre symbole-${etat}`} aria-hidden="true" />
      <span className="repere-nom" aria-hidden="true">
        <strong>{titre}</strong> {oeuvre.annee} · {LIBELLES_DES_ETATS[etat]}
      </span>
    </span>
  )
}

function ListeDesSalles({ oeuvres, visiteur }: { oeuvres: OeuvreVue[]; visiteur: Visiteur | null }) {
  return (
    <div className="plan-salles">
      {SALLES.map((salle) => {
        const oeuvresIci = oeuvresDeLaSalle(oeuvres, salle.id)
        const reussies = oeuvresIci.filter((oeuvre) => etatDeLOeuvre(oeuvre, visiteur) === 'reussie').length

        return (
          <section key={salle.id} className="plan-salle-liste" aria-labelledby={`plan-salle-${salle.id}`}>
            <h3 id={`plan-salle-${salle.id}`}>
              {salle.numero} · {salle.nom}
              <span className="plan-compte">
                {reussies} / {oeuvresIci.length}
                <span className="visuellement-cache"> activités réussies</span>
              </span>
            </h3>
            <ul>
              {oeuvresIci.map((oeuvre) => {
                const etat = etatDeLOeuvre(oeuvre, visiteur)
                return (
                  <li key={oeuvre.id}>
                    <span className={`symbole-d-oeuvre symbole-${etat}`} aria-hidden="true" />
                    <span className="plan-titre">{titreDeLOeuvre(oeuvre, visiteur)}</span>
                    <span className="plan-annee">{oeuvre.annee}</span>
                    <span className="visuellement-cache"> : {LIBELLES_DES_ETATS[etat]}</span>
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
    </div>
  )
}

function Legende({ oeuvres, visiteur }: { oeuvres: OeuvreVue[]; visiteur: Visiteur | null }) {
  return (
    <ul className="legende" aria-label="Légende du plan">
      {ETATS_DES_OEUVRES.map((etat) => {
        const nombre = oeuvres.filter((oeuvre) => etatDeLOeuvre(oeuvre, visiteur) === etat).length
        return (
          <li key={etat}>
            <span className={`symbole-d-oeuvre symbole-${etat}`} aria-hidden="true" />
            {LIBELLES_DES_ETATS[etat]} <span className="legende-nombre">({nombre})</span>
          </li>
        )
      })}
      <li>
        <span className="legende-joueur" aria-hidden="true" />
        Vous
      </li>
      <li>
        <span className="legende-pupitre" aria-hidden="true" />
        Pupitre de l'Avenir
      </li>
    </ul>
  )
}

export function PlanDuMusee() {
  const oeuvres = useEtat((etat) => etat.oeuvres)
  const visiteur = useEtat((etat) => etat.visiteur)
  const [joueur] = useState(() => ({ ...positionDuJoueur }))

  const lieu = lieuDuVisiteur(joueur.x, joueur.z)
  const direction = directionDuRegard(joueur.regardX, joueur.regardZ)
  const exterieur = visiteur?.dansLePasse ? 'plan-dans-le-passe' : 'plan-sous-la-mer'

  return (
    <div className="plans-contenu">
      <div className={`plan ${exterieur}`} style={{ aspectRatio: `${LARGEUR} / ${PROFONDEUR}` }}>
        <Dessin joueur={joueur} />
        {SALLES.map((salle) =>
          oeuvresDeLaSalle(oeuvres, salle.id).map((oeuvre) => (
            <Repere
              key={oeuvre.id}
              oeuvre={oeuvre}
              visiteur={visiteur}
              nomDeLaSalle={`salle ${salle.numero}, ${salle.nom}`}
            />
          )),
        )}
      </div>

      <div className="panneau-colonne plans-colonne">
        <p className="plans-position">
          Vous êtes dans {lieu}, et vous regardez vers {direction}.
        </p>
        <Legende oeuvres={oeuvres} visiteur={visiteur} />
        <ListeDesSalles oeuvres={oeuvres} visiteur={visiteur} />
      </div>
    </div>
  )
}
