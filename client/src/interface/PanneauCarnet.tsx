import { type CSSProperties, type KeyboardEvent, useEffect, useRef, useState } from 'react'
import type { PenseeDArchive, ReponseDeLaTable } from '../../../shared/affirmations'
import { anneeActuelle, INVENTIONS_DANS_L_ORDRE } from '../../../shared/avenir'
import { type Salle, SALLES } from '../../../shared/salles'
import type { OeuvreVue, Visiteur } from '../../../shared/types'
import { appeler } from '../api'
import { useEtat } from '../etat'
import { useFichesLuesDuVisiteur } from '../fichesLues'
import { etatDeLOeuvre, LIBELLES_DES_ETATS, oeuvresDeLaSalle, titreDeLOeuvre } from './etatsDesOeuvres'
import { Panneau } from './Panneau'
import { ouvrirLesPlans } from './raccourcis'
import './carnet.css'

type BilanDeLaSalle = {
  salle: Salle
  oeuvres: OeuvreVue[]
  reussies: number
  lues: number
}

function bilanDesSalles(oeuvres: OeuvreVue[], visiteur: Visiteur | null, fichesLues: string[]): BilanDeLaSalle[] {
  return SALLES.map((salle) => {
    const oeuvresIci = oeuvresDeLaSalle(oeuvres, salle.id)
    return {
      salle,
      oeuvres: oeuvresIci,
      reussies: oeuvresIci.filter((oeuvre) => visiteur?.activitesReussies.includes(oeuvre.id)).length,
      lues: oeuvresIci.filter((oeuvre) => fichesLues.includes(oeuvre.id)).length,
    }
  })
}

function usePenseeDArchive(): PenseeDArchive | null {
  const [pensee, setPensee] = useState<PenseeDArchive | null>(null)

  useEffect(() => {
    let encoreOuvert = true
    appeler<ReponseDeLaTable>('/archive/etat')
      .then((reponse) => {
        if (encoreOuvert) {
          setPensee(reponse.pensee)
        }
      })
      .catch(() => {})
    return () => {
      encoreOuvert = false
    }
  }, [])

  return pensee
}

function Progression({ valeur, total, libelle }: { valeur: number; total: number; libelle: string }) {
  return (
    <div className="carnet-progression">
      <p>
        <span className="chiffre">{valeur}</span> / {total} <span className="carnet-libelle">{libelle}</span>
      </p>
      <span className="barre-progression" aria-hidden="true">
        <span className="barre-progression-remplie" style={{ '--part': total > 0 ? valeur / total : 0 } as CSSProperties} />
      </span>
    </div>
  )
}

function OngletDeSalle({
  bilan,
  pensee,
  choisie,
  choisir,
  refBouton,
}: {
  bilan: BilanDeLaSalle
  pensee: PenseeDArchive | null
  choisie: boolean
  choisir: () => void
  refBouton: (element: HTMLButtonElement | null) => void
}) {
  const { salle, oeuvres, reussies, lues } = bilan
  const estimation = pensee?.estimations.find((candidate) => candidate.salle === salle.id)

  return (
    <button
      ref={refBouton}
      id={`carnet-onglet-${salle.id}`}
      className="carnet-onglet"
      role="tab"
      aria-selected={choisie}
      aria-controls="carnet-vue"
      tabIndex={choisie ? 0 : -1}
      onClick={choisir}
    >
      <span className="carnet-onglet-nom">
        <span className="carnet-numero">{salle.numero}</span> {salle.nom}
      </span>
      <span className="carnet-onglet-chiffres">
        {reussies}/{oeuvres.length} réussies · {lues}/{oeuvres.length} lues
        {estimation && (
          <>
            {' '}
            · ARCHIVE : {estimation.connaissance} %{estimation.certitude === 'faible' ? ' (au jugé)' : ''}
          </>
        )}
      </span>
      <span className="barre-progression" aria-hidden="true">
        <span
          className="barre-progression-remplie"
          style={{ '--part': oeuvres.length > 0 ? reussies / oeuvres.length : 0 } as CSSProperties}
        />
      </span>
    </button>
  )
}

function OeuvreDuCarnet({ oeuvre, visiteur, lue }: { oeuvre: OeuvreVue; visiteur: Visiteur | null; lue: boolean }) {
  const etat = etatDeLOeuvre(oeuvre, visiteur)

  return (
    <li className={`carnet-oeuvre carnet-oeuvre-${etat}`}>
      <span className={`symbole-d-oeuvre symbole-${etat}`} aria-hidden="true" />
      <div>
        <p className="carnet-oeuvre-titre">
          {titreDeLOeuvre(oeuvre, visiteur)} <span className="carnet-oeuvre-annee">{oeuvre.annee}</span>
          <span className="visuellement-cache">
            {' '}
            : {LIBELLES_DES_ETATS[etat]}
            {lue ? ', fiche lue' : ''}
          </span>
          {lue && (
            <span className="carnet-lue" aria-hidden="true">
              lue
            </span>
          )}
        </p>
        {etat === 'reussie' && oeuvre.details && (
          <p className="carnet-appris">
            <span className="visuellement-cache">Ce que j'ai appris : </span>
            {oeuvre.details.resume}
          </p>
        )}
      </div>
    </li>
  )
}

function Certificat({ visiteur }: { visiteur: Visiteur }) {
  const date = new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })

  return (
    <section className="certificat" aria-labelledby="titre-du-certificat">
      <p className="certificat-musee">Musée des Réussites de l'Humanité · 2026 — 2046</p>
      <h3 id="titre-du-certificat">Certificat de visite</h3>
      <p className="certificat-texte">
        Ce visiteur a parcouru les quatre salles et réussi les{' '}
        {INVENTIONS_DANS_L_ORDRE.length} épreuves du musée. Il sait désormais ce que l'Humanité a accompli, et ce
        qu'il lui en a coûté.
      </p>
      <p className="certificat-signature">
        Le {date}, pour le musée : <em>ARCHIVE</em> et le gardien
      </p>
      <button className="bouton bouton-principal certificat-imprimer" onClick={() => window.print()}>
        Imprimer le certificat
      </button>
    </section>
  )
}

function CeQuIlReste({ bilans }: { bilans: BilanDeLaSalle[] }) {
  const restantes = bilans.reduce((total, bilan) => total + bilan.oeuvres.length - bilan.reussies, 0)
  const salleSuivante = bilans.find((bilan) => bilan.reussies < bilan.oeuvres.length)

  return (
    <p className="carnet-teaser">
      <strong>Certificat de visite :</strong> encore {restantes} épreuve{restantes > 1 ? 's' : ''} à réussir pour le
      recevoir.
      {salleSuivante && (
        <>
          {' '}
          La salle {salleSuivante.salle.numero}, « {salleSuivante.salle.nom} », vous attend.
        </>
      )}
    </p>
  )
}

function SalleDuCarnet({
  bilan,
  visiteur,
  fichesLues,
}: {
  bilan: BilanDeLaSalle
  visiteur: Visiteur | null
  fichesLues: string[]
}) {
  return (
    <>
      <p className="etiquette carnet-periode">
        Salle {bilan.salle.numero} · {bilan.salle.periode}
      </p>
      <h3>{bilan.salle.nom}</h3>
      <p className="carnet-sous-titre">Ce que j'ai appris</p>
      <ul className="carnet-oeuvres">
        {bilan.oeuvres.map((oeuvre) => (
          <OeuvreDuCarnet key={oeuvre.id} oeuvre={oeuvre} visiteur={visiteur} lue={fichesLues.includes(oeuvre.id)} />
        ))}
      </ul>
    </>
  )
}

const CERTIFICAT = 'certificat'

function vueDeDepart(bilans: BilanDeLaSalle[], visiteTerminee: boolean): string {
  if (visiteTerminee) {
    return CERTIFICAT
  }
  const inachevee = bilans.find((bilan) => bilan.reussies < bilan.oeuvres.length)
  return (inachevee ?? bilans[0]).salle.id
}

export function PanneauCarnet() {
  const visiteur = useEtat((etat) => etat.visiteur)
  const oeuvres = useEtat((etat) => etat.oeuvres)
  const fichesLues = useFichesLuesDuVisiteur()
  const pensee = usePenseeDArchive()

  const bilans = bilanDesSalles(oeuvres, visiteur, fichesLues)
  const total = oeuvres.length
  const reussies = bilans.reduce((somme, bilan) => somme + bilan.reussies, 0)
  const lues = bilans.reduce((somme, bilan) => somme + bilan.lues, 0)
  const visiteTerminee = total > 0 && reussies === total

  const [vue, setVue] = useState(() => vueDeDepart(bilans, visiteTerminee))
  const refsDesOnglets = useRef<(HTMLButtonElement | null)[]>([])

  const vues = bilans.map((bilan) => bilan.salle.id)
  if (visiteTerminee) {
    vues.push(CERTIFICAT)
  }
  const salleChoisie = bilans.find((bilan) => bilan.salle.id === vue)

  function auClavier(evenement: KeyboardEvent<HTMLDivElement>) {
    const position = vues.indexOf(vue)
    let suivant: number | null = null
    if (evenement.key === 'ArrowDown' || evenement.key === 'ArrowRight') {
      suivant = (position + 1) % vues.length
    } else if (evenement.key === 'ArrowUp' || evenement.key === 'ArrowLeft') {
      suivant = (position - 1 + vues.length) % vues.length
    }
    if (suivant !== null) {
      evenement.preventDefault()
      setVue(vues[suivant])
      refsDesOnglets.current[suivant]?.focus()
    }
  }

  function retenirLOnglet(position: number) {
    return (element: HTMLButtonElement | null) => {
      refsDesOnglets.current[position] = element
    }
  }

  if (!visiteur) {
    return null
  }

  const inventions = visiteur.inventionsSurLaCarte.length

  return (
    <Panneau>
      <div className="carnet">
        <div className="panneau-colonne carnet-colonne-bilan">
          <p className="sur-titre">Carnet de visite</p>
          <h2>Ma visite</h2>

          <div className="carnet-chiffres">
            <Progression valeur={reussies} total={total} libelle="épreuves réussies" />
            <Progression valeur={lues} total={total} libelle="fiches lues" />
            <p className="carnet-chiffre">
              <span className="chiffre">{visiteur.billets}</span>
              <span className="carnet-libelle">billet{visiteur.billets > 1 ? 's' : ''} en poche</span>
            </p>
            <p className="carnet-chiffre">
              <span className="chiffre">{anneeActuelle(visiteur)}</span>
              <span className="carnet-libelle">
                dehors, {inventions} / {INVENTIONS_DANS_L_ORDRE.length} invention{inventions > 1 ? 's' : ''} sur la
                carte ·{' '}
                <button className="bouton-lien" onClick={() => ouvrirLesPlans('monde')}>
                  voir la carte
                </button>
              </span>
            </p>
          </div>

          <div className="carnet-onglets" role="tablist" aria-label="Les salles du carnet" onKeyDown={auClavier}>
            {bilans.map((bilan, position) => (
              <OngletDeSalle
                key={bilan.salle.id}
                bilan={bilan}
                pensee={pensee}
                choisie={bilan.salle.id === vue}
                choisir={() => setVue(bilan.salle.id)}
                refBouton={retenirLOnglet(position)}
              />
            ))}
            {visiteTerminee && (
              <button
                ref={retenirLOnglet(bilans.length)}
                id="carnet-onglet-certificat"
                className="carnet-onglet carnet-onglet-certificat"
                role="tab"
                aria-selected={vue === CERTIFICAT}
                aria-controls="carnet-vue"
                tabIndex={vue === CERTIFICAT ? 0 : -1}
                onClick={() => setVue(CERTIFICAT)}
              >
                <span className="carnet-onglet-nom">Mon certificat de visite</span>
                <span className="carnet-onglet-chiffres">Toutes les épreuves sont réussies</span>
              </button>
            )}
          </div>

          {pensee && <p className="carnet-archive">ARCHIVE pense : « {pensee.remarque} »</p>}
          {!visiteTerminee && <CeQuIlReste bilans={bilans} />}
        </div>

        <div
          id="carnet-vue"
          className="panneau-colonne carnet-colonne-salle"
          role="tabpanel"
          aria-labelledby={`carnet-onglet-${vue}`}
        >
          {salleChoisie ? (
            <SalleDuCarnet bilan={salleChoisie} visiteur={visiteur} fichesLues={fichesLues} />
          ) : (
            <Certificat visiteur={visiteur} />
          )}
        </div>
      </div>
    </Panneau>
  )
}
