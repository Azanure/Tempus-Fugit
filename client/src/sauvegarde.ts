import type { Visiteur } from '../../shared/types'
import { useEtat } from './etat'

// Une copie de la visite reste dans ce navigateur : si le serveur redémarre, il la reprend
// (voir server/sauvegarde.ts). Elle ne sert que dans ce navigateur.
const CLE_DE_LA_SAUVEGARDE = 'tempus-fugit-visite'

export function lireLaSauvegarde(): unknown {
  try {
    const texte = window.localStorage.getItem(CLE_DE_LA_SAUVEGARDE)
    return texte ? JSON.parse(texte) : null
  } catch {
    return null
  }
}

function sauvegarder(visiteur: Visiteur) {
  try {
    window.localStorage.setItem(CLE_DE_LA_SAUVEGARDE, JSON.stringify(visiteur))
  } catch {
    // Navigation privée ou stockage plein : la visite continue, sans copie locale.
  }
}

export function suivreLaSauvegarde() {
  return useEtat.subscribe((etat, avant) => {
    if (etat.visiteur && etat.visiteur !== avant.visiteur) {
      sauvegarder(etat.visiteur)
    }
  })
}
