import picocolors from 'picocolors'
import stringWidth from 'string-width'
import wrapAnsi from 'wrap-ansi'

export const LARGEUR = 80

export const couleurs = picocolors.createColors(true)

const c = couleurs

// Une ligne qui tient déjà garde ses espaces de début : les dessins en ont besoin.
export function couper(texte: string, largeur = LARGEUR): string[] {
  if (stringWidth(texte) <= largeur) {
    return [texte]
  }
  return wrapAnsi(texte, largeur, { hard: true }).split('\n')
}

export function completer(texte: string, largeur: number): string {
  const manque = largeur - stringWidth(texte)
  return manque > 0 ? texte + ' '.repeat(manque) : texte
}

export function centrer(texte: string, largeur = LARGEUR): string {
  const manque = largeur - stringWidth(texte)
  return manque > 0 ? ' '.repeat(Math.floor(manque / 2)) + texte : texte
}

// Raccourcit un texte sans couleur pour qu'il tienne dans une colonne.
export function tronquer(texte: string, largeur: number): string {
  if (stringWidth(texte) <= largeur) {
    return texte
  }
  let resultat = ''
  for (const lettre of texte) {
    if (stringWidth(resultat + lettre) > largeur - 1) {
      break
    }
    resultat += lettre
  }
  return resultat + '…'
}

export function aligner(gauche: string, droite: string, largeur = LARGEUR): string {
  const espace = largeur - stringWidth(gauche) - stringWidth(droite)
  return gauche + ' '.repeat(Math.max(1, espace)) + droite
}

export function encadrer(lignes: string[], couleurDuBord = c.yellow): string[] {
  const largeurInterieure = LARGEUR - 4
  const haut = couleurDuBord('╭' + '─'.repeat(LARGEUR - 2) + '╮')
  const bas = couleurDuBord('╰' + '─'.repeat(LARGEUR - 2) + '╯')

  const milieu = lignes
    .flatMap((ligne) => couper(ligne, largeurInterieure))
    .map((ligne) => couleurDuBord('│') + ' ' + completer(ligne, largeurInterieure) + ' ' + couleurDuBord('│'))

  return [haut, ...milieu, bas]
}

export function section(titre: string): string[] {
  return ['', c.bold(c.yellow(titre.toUpperCase())), c.dim('─'.repeat(LARGEUR))]
}

export function paragraphe(texte: string, retrait = 0): string[] {
  const marge = ' '.repeat(retrait)
  return couper(texte, LARGEUR - retrait).map((ligne) => marge + ligne)
}

export function barre(valeur: number, total: number, longueur: number, couleur = c.green): string {
  const proportion = total > 0 ? Math.min(1, Math.max(0, valeur / total)) : 0
  const pleines = Math.round(proportion * longueur)
  return couleur('█'.repeat(pleines)) + c.dim('░'.repeat(longueur - pleines))
}

// Une commande à copier-coller : la description, puis la commande entière sur sa propre ligne.
export function commande(ligneDeCommande: string, description: string): string[] {
  const retrait = stringWidth(ligneDeCommande) <= LARGEUR - 4 ? '    ' : ''
  return [c.yellow('  ▸ ') + description, retrait + c.cyan(ligneDeCommande)]
}

export function limiterA80Colonnes(lignes: string[]): string[] {
  return lignes.flatMap((ligne) => (stringWidth(ligne) > LARGEUR ? couper(ligne, LARGEUR) : [ligne]))
}
