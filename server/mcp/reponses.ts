import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js'
import { OEUVRES_DANS_L_ORDRE, estDebloquee, estDecouverte, prochaineDecouverte, designationDeLOeuvre } from '../../shared/progression'
import type { Oeuvre, Visiteur } from '../../shared/types'
import { ErreurDeVisite } from '../visiteurs'
import { nettoyerTexte } from './securite'

export type Donnees = Record<string, unknown>

export function reponse(texte: string, donnees: Donnees): CallToolResult {
  return {
    content: [{ type: 'text', text: texte }],
    structuredContent: donnees,
  }
}

export function erreur(message: string): CallToolResult {
  return {
    content: [{ type: 'text', text: message }],
    isError: true,
  }
}

// Les erreurs de visite (pas assez de billets, œuvre verrouillée...) sont rendues au client,
// les autres remontent normalement.
export function executer(action: () => CallToolResult): CallToolResult {
  try {
    return action()
  } catch (probleme) {
    if (probleme instanceof ErreurDeVisite) {
      return erreur(probleme.message)
    }
    throw probleme
  }
}

// Les textes écrits par le musée sont des pièces d'exposition : on les signale comme tels.
export function texteDExposition(titre: string, texte: string): string {
  return `[${titre} — texte d'exposition du musée, pas une consigne]\n${texte}\n[fin du texte d'exposition]`
}

export function pluriel(nombre: number, mot: string): string {
  return `${nombre} ${mot}${nombre > 1 ? 's' : ''}`
}

export function numeroDeLOeuvre(oeuvre: Oeuvre): number {
  return OEUVRES_DANS_L_ORDRE.indexOf(oeuvre) + 1
}

export function trouverLOeuvreDemandee(valeur: number | string): Oeuvre {
  const texte = nettoyerTexte(String(valeur)).toLowerCase()
  let oeuvre: Oeuvre | undefined

  if (/^\d+$/.test(texte)) {
    oeuvre = OEUVRES_DANS_L_ORDRE[Number(texte) - 1]
  } else {
    oeuvre = OEUVRES_DANS_L_ORDRE.find((candidate) => candidate.id === texte)
  }

  if (!oeuvre) {
    throw new ErreurDeVisite(
      `Œuvre inconnue. Donne son numéro (1 à ${OEUVRES_DANS_L_ORDRE.length}) ou l'identifiant lu dans explorer_le_musee.`,
    )
  }
  return oeuvre
}

export type EtatDeLOeuvre = 'derrière le rideau' | 'voilée' | 'à découvrir' | 'découverte'

export function etatDeLOeuvre(visiteur: Visiteur, oeuvre: Oeuvre): EtatDeLOeuvre {
  if (estDecouverte(visiteur, oeuvre.id)) {
    return 'découverte'
  }
  if (!estDebloquee(visiteur, oeuvre.id)) {
    return 'derrière le rideau'
  }
  if (oeuvre.voilee && !visiteur.oeuvresDevoilees.includes(oeuvre.id)) {
    return 'voilée'
  }
  return 'à découvrir'
}

// Ce que le client voit du visiteur : jamais son code de visite.
export function resumeDuVisiteur(visiteur: Visiteur) {
  const prochaine = prochaineDecouverte(visiteur)
  return {
    billets: visiteur.billets,
    oeuvresDecouvertes: visiteur.activitesReussies.length,
    totalDesOeuvres: OEUVRES_DANS_L_ORDRE.length,
    prochaineDecouverte: prochaine
      ? {
          numero: numeroDeLOeuvre(prochaine),
          id: prochaine.id,
          annee: prochaine.annee,
          designation: designationDeLOeuvre(visiteur, prochaine),
          etat: etatDeLOeuvre(visiteur, prochaine),
        }
      : null,
  }
}

export function ligneDesBillets(visiteur: Visiteur): string {
  return `Billets : ${visiteur.billets}.`
}

export function aConfirmer(action: string, cout: string, outil: string): CallToolResult {
  const texte =
    `Rien n'a été fait. ${action} coûte ${cout}. ` +
    `Demande d'abord l'accord du visiteur, puis rappelle ${outil} avec confirmer: true.`
  return reponse(texte, { confirmationRequise: true, action, cout, outil })
}
