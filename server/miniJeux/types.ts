import type { Moteur } from '../../shared/miniJeux'
import type { LigneDeBilan, TextesDuMiniJeu } from '../../shared/miniJeux/types'

// Une partie lancée par un visiteur, gardée en mémoire jusqu'à sa fin.
// « secret » : ce que le jeu garde pour la vérifier (solution, coups déjà joués…).
export type PartieEnCours<Secret = unknown> = {
  id: string
  idOeuvre: string
  codeDuVisiteur: string
  moteur: Moteur
  secret: Secret
  debut: number
}

export type Verification = {
  reussi: boolean
  score: number
  scoreMaximum: number
  bilan: string
  lignes?: LigneDeBilan[]
}

// Ce que chaque jeu fournit au serveur (un fichier par jeu dans ce dossier).
// Une réponse invalide (champ manquant, valeur impossible, partie trop rapide) lève une ErreurDeVisite.
export type ModuleDeMiniJeu<Donnees, Secret> = {
  textes: TextesDuMiniJeu

  commencer(): { donnees: Donnees; secret: Secret }

  // Facultatif : pour un jeu qui a besoin du serveur pendant la partie (révéler une réponse…).
  jouerUnCoup?(partie: PartieEnCours<Secret>, coup: unknown): unknown

  verifier(partie: PartieEnCours<Secret>, reponse: unknown): Verification
}
