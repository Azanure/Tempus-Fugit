import { useEffect, useRef, useState } from 'react'
import {
  PORTES_DU_TEMPS,
  PROMESSE_DU_MUSEE,
  indicesAchetes,
} from '../../../shared/boutique'
import { SALLES } from '../../../shared/salles'
import type { Visiteur } from '../../../shared/types'
import { appeler } from '../api'
import { fermerLePanneau, type Teleportation, useEtat } from '../etat'
import { PLANS_DES_SALLES, POSITION_DU_GARDIEN, centreDe, type PlanDeSalle } from '../monde/agencement'
import { useEssai } from '../monde/style/styleActif'
import { AtelierDeStyle, type Onglet } from './AtelierDeStyle'
import { EssaiEnCours } from './EssaiEnCours'
import { Panneau } from './Panneau'
import './boutique.css'

const REPLIQUE_D_ACCUEIL = "Change la lumière, le sol, le décor. C'est ton musée, après tout."
const REPLIQUE_APRES_UN_ESSAI = 'Alors ? Il te plaisait ?'
const PROFONDEUR_DANS_LA_SALLE = 1.5
const DISTANCE_DU_GARDIEN = 3

type Porte = {
  nom: string
  teleportation: Teleportation
}

type ReponseDuGardien = {
  visiteur: Visiteur
  message: string
}

export type Commande = {
  chemin: string
  idArticle: string
}

function entreeDeLaSalle(plan: PlanDeSalle): Teleportation {
  const [centreX, centreZ] = centreDe(plan.zone)
  const versLeFondX = Math.sign(centreX - plan.entree[0])
  const versLeFondZ = Math.sign(centreZ - plan.entree[1])

  return {
    position: [
      plan.entree[0] + versLeFondX * PROFONDEUR_DANS_LA_SALLE,
      plan.entree[1] + versLeFondZ * PROFONDEUR_DANS_LA_SALLE,
    ],
    regard: [centreX, centreZ],
  }
}

function creerPortes(): Porte[] {
  const accueil: Porte = {
    nom: "L'accueil",
    teleportation: {
      position: [POSITION_DU_GARDIEN[0], POSITION_DU_GARDIEN[2] + DISTANCE_DU_GARDIEN],
      regard: [POSITION_DU_GARDIEN[0], POSITION_DU_GARDIEN[2]],
    },
  }

  const salles = PLANS_DES_SALLES.map((plan) => {
    const salle = SALLES.find((s) => s.id === plan.id)
    return {
      nom: salle ? `${salle.numero} · ${salle.nom}` : plan.id,
      teleportation: entreeDeLaSalle(plan),
    }
  })

  return [accueil, ...salles]
}

const PORTES = creerPortes()

export function PanneauBoutique() {
  const visiteur = useEtat((etat) => etat.visiteur)
  const definirVisiteur = useEtat((etat) => etat.definirVisiteur)

  const [message, setMessage] = useState<string | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [enCours, setEnCours] = useState(false)
  const [dernierAchat, setDernierAchat] = useState<string | null>(null)
  const [onglet, setOnglet] = useState<Onglet>('lumiere')

  const essai = useEssai((etat) => etat.essai)
  const essaiPrecedent = useRef(essai)

  // Quand un essai se termine sans achat, le gardien demande ce qu'on en a pensé.
  useEffect(() => {
    if (!essaiPrecedent.current && essai) {
      setMessage(null)
      setErreur(null)
    }
    if (essaiPrecedent.current && !essai) {
      setMessage((actuel) => actuel ?? REPLIQUE_APRES_UN_ESSAI)
    }
    essaiPrecedent.current = essai
  }, [essai])

  useEffect(() => useEssai.getState().arreterLEssai, [])

  useEffect(() => {
    appeler<{ visiteur: Visiteur }>('/boutique')
      .then((reponse) => definirVisiteur(reponse.visiteur))
      .catch(() => {})
  }, [definirVisiteur])

  async function commander({ chemin, idArticle }: Commande): Promise<boolean> {
    setEnCours(true)
    setErreur(null)
    setMessage(null)
    try {
      const reponse = await appeler<ReponseDuGardien>(chemin, 'POST')
      definirVisiteur(reponse.visiteur)
      setMessage(reponse.message)
      setDernierAchat(idArticle)
      return true
    } catch (probleme) {
      setErreur(probleme instanceof Error ? probleme.message : 'Le gardien ne semble pas vous entendre.')
      return false
    } finally {
      setEnCours(false)
    }
  }

  if (essai) {
    return (
      <EssaiEnCours
        essai={essai}
        billets={visiteur?.billets ?? 0}
        erreur={erreur}
        enCours={enCours}
        commander={commander}
      />
    )
  }

  return (
    <Panneau cote>
      <div className="boutique">
        <div className="panneau-colonne boutique-colonne-accueil">
          <p className="sur-titre">Accueil</p>
          <h2>La boutique du gardien</h2>

          <div role="status">
            <p className={message ? 'boutique-replique boutique-message' : 'boutique-replique'} key={message}>
              « {message ?? REPLIQUE_D_ACCUEIL} »
            </p>
            {erreur && <p className="erreur">{erreur}</p>}
          </div>

          <p className="boutique-solde">
            Tu as <strong>{visiteur?.billets ?? 0}</strong> billet{(visiteur?.billets ?? 0) > 1 ? 's' : ''}.
          </p>
          <p className="boutique-promesse">{PROMESSE_DU_MUSEE}</p>

          <PortesDuTemps ameliorations={visiteur?.ameliorations ?? []} />
          <CarnetDesIndices ameliorations={visiteur?.ameliorations ?? []} />
        </div>

        <AtelierDeStyle
          onglet={onglet}
          setOnglet={setOnglet}
          enCours={enCours}
          dernierAchat={dernierAchat}
          commander={commander}
        />
      </div>
    </Panneau>
  )
}

function PortesDuTemps({ ameliorations }: { ameliorations: string[] }) {
  if (!ameliorations.includes(PORTES_DU_TEMPS)) {
    return null
  }

  function passerLaPorte(porte: Porte) {
    useEtat.getState().demanderTeleportation(porte.teleportation)
    fermerLePanneau()
  }

  return (
    <>
      <p className="etiquette">Les portes du temps</p>
      <div className="boutique-portes">
        {PORTES.map((porte) => (
          <button key={porte.nom} className="bouton" onClick={() => passerLaPorte(porte)}>
            {porte.nom}
          </button>
        ))}
      </div>
    </>
  )
}

function CarnetDesIndices({ ameliorations }: { ameliorations: string[] }) {
  const indices = indicesAchetes(ameliorations)
  if (indices.length === 0) {
    return null
  }

  return (
    <details className="panneau-repli boutique-carnet">
      <summary>Ce que le gardien t'a dit · {indices.length}</summary>
      <ul className="boutique-indices">
        {indices.map((indice) => (
          <li key={indice.id}>
            <span className="boutique-nom">{indice.nom}</span>
            <span className="boutique-description">{indice.ou}</span>
          </li>
        ))}
      </ul>
    </details>
  )
}
