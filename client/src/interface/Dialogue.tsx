import { useEffect, useState } from 'react'
import {
  ACCUEIL_APRES_LA_FIN,
  DEMANDER_DES_BILLETS,
  DIALOGUE,
  FIN_DU_DIALOGUE,
  NOM_DU_GARDIEN,
  OUVRIR_LA_BOUTIQUE,
  PREMIERE_REPLIQUE,
  REPLIQUE_HABITUELLE,
  type ChoixDeReponse,
} from '../../../shared/gardien'
import { ACCUEIL_DU_GARDIEN, aVecu, FIN_DU_MONDE } from '../../../shared/recit'
import { api } from '../api'
import { fermerLePanneau, useEtat } from '../etat'
import { noterLeMoment } from '../recit'
import { useMouvementsReduits } from '../reglages'
import { Panneau } from './Panneau'

const LETTRES_PAR_SECONDE = 45

function useTexteQuiApparait(texte: string): string {
  const mouvementsReduits = useMouvementsReduits()
  const [nombreDeLettres, setNombreDeLettres] = useState(0)

  useEffect(() => {
    if (mouvementsReduits) {
      setNombreDeLettres(texte.length)
      return
    }

    setNombreDeLettres(0)
    const intervalle = setInterval(() => {
      setNombreDeLettres((nombre) => {
        if (nombre >= texte.length) {
          clearInterval(intervalle)
          return nombre
        }
        return nombre + 1
      })
    }, 1000 / LETTRES_PAR_SECONDE)

    return () => clearInterval(intervalle)
  }, [texte, mouvementsReduits])

  return texte.slice(0, nombreDeLettres)
}

// La première fois, le gardien se présente ; ensuite, il reprend là où on se retrouve d'habitude.
function premiereRepliqueDuDialogue(): string {
  const visiteur = useEtat.getState().visiteur
  return aVecu(visiteur, ACCUEIL_DU_GARDIEN) ? REPLIQUE_HABITUELLE : PREMIERE_REPLIQUE
}

function texteDeLaReplique(cle: string, histoireConnue: boolean): string {
  if (cle === REPLIQUE_HABITUELLE && histoireConnue) {
    return ACCUEIL_APRES_LA_FIN
  }
  return DIALOGUE[cle].texte
}

export function Dialogue() {
  const definirVisiteur = useEtat((etat) => etat.definirVisiteur)
  const histoireConnue = useEtat((etat) => aVecu(etat.visiteur, FIN_DU_MONDE))

  const [cle, setCle] = useState(premiereRepliqueDuDialogue)
  const [reponseAuxBillets, setReponseAuxBillets] = useState<string | null>(null)

  const replique = DIALOGUE[cle]
  const texte = reponseAuxBillets ?? texteDeLaReplique(cle, histoireConnue)
  const choix: ChoixDeReponse[] = reponseAuxBillets
    ? [{ texte: 'Merci.', suivant: REPLIQUE_HABITUELLE }]
    : replique.choix

  const texteAffiche = useTexteQuiApparait(texte)
  const enTrainDeParler = texteAffiche.length < texte.length

  useEffect(() => {
    useEtat.getState().definirGardienParle(enTrainDeParler)
  }, [enTrainDeParler])

  useEffect(() => {
    if (!aVecu(useEtat.getState().visiteur, ACCUEIL_DU_GARDIEN)) {
      noterLeMoment(ACCUEIL_DU_GARDIEN).catch(() => {})
    }
    return () => useEtat.getState().definirGardienParle(false)
  }, [])

  async function choisir(suivant: string) {
    if (suivant === FIN_DU_DIALOGUE) {
      fermerLePanneau()
      return
    }

    if (suivant === OUVRIR_LA_BOUTIQUE) {
      useEtat.getState().ouvrirPanneau({ type: 'boutique' })
      return
    }

    if (suivant === DEMANDER_DES_BILLETS) {
      try {
        const reponse = await api.demanderDesBillets()
        definirVisiteur(reponse.visiteur)
        setReponseAuxBillets(reponse.message)
      } catch {
        setReponseAuxBillets('Le gardien ne semble pas vous entendre. Réessayez plus tard.')
      }
      return
    }

    setReponseAuxBillets(null)
    setCle(suivant)
  }

  return (
    <Panneau cote>
      <p className="sur-titre">{NOM_DU_GARDIEN}</p>
      <p className="replique">
        « {texteAffiche}
        {enTrainDeParler && <span className="replique-curseur" aria-hidden="true" />} »
      </p>

      <div className="choix">
        {choix.map((reponse, index) => (
          <button key={reponse.texte} className="bouton bouton-choix" onClick={() => choisir(reponse.suivant)}>
            <span className="numero-choix">{index + 1}.</span> {reponse.texte}
          </button>
        ))}
      </div>
    </Panneau>
  )
}
