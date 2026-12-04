export const BILLETS_AU_DEPART = 3

export const PRIX_DEVOILEMENT = 1

// Le gardien redonne des billets tout de suite à qui en a moins que le seuil, sans délai entre deux dons.
export const BILLETS_DONNES_PAR_LE_GARDIEN = 3
export const SEUIL_D_AIDE_DU_GARDIEN = 2

export const MISE_MINIMUM = 1
export const MISE_MAXIMUM = 10

export const BILLETS_PAR_ACTIVITE_REUSSIE = 2
export const BONUS_DE_SALLE_TERMINEE = 3

// Après ce nombre d'essais ratés, un mini-jeu peut être passé : l'œuvre suivante s'ouvre, sans billet gagné.
export const ECHECS_AVANT_DE_POUVOIR_PASSER = 2

// Prix pour faire apparaître une invention sur la carte, selon sa salle.
export const PRIX_DES_INVENTIONS: Record<string, number> = {
  sursaut: 1,
  bascule: 1,
  montee: 2,
  depart: 2,
}

// Table d'ARCHIVE : ce que rapporte une bonne réponse, directe ou après vérification.
export function gainSiJuste(mise: number, verifiee: boolean): number {
  if (verifiee) {
    return Math.ceil((mise * 12) / 10)
  }
  return mise * 2
}

export function billetsRendusEnSeCouchant(mise: number): number {
  return Math.floor(mise / 2)
}
