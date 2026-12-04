import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three'
import { CASES_DE_LA_ROUE, type CouleurCase } from '../../../../shared/roue'
import { hasard } from './outils'

const TITRES = '"Instrument Serif", serif'
const TEXTE = 'Jost, sans-serif'

export const OR = '#cdb07a'
const OR_PALE = '#e3cfa2'
const IVOIRE = '#f3ede0'
const FEUTRE = '#2c473d'

type Dessin = CanvasRenderingContext2D

function creerToile(largeur: number, hauteur: number, dessiner: (dessin: Dessin) => void): CanvasTexture {
  const toile = document.createElement('canvas')
  toile.width = largeur
  toile.height = hauteur
  const dessin = toile.getContext('2d')!

  const texture = new CanvasTexture(toile)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8

  const peindre = () => {
    dessin.clearRect(0, 0, largeur, hauteur)
    dessin.save()
    dessiner(dessin)
    dessin.restore()
    texture.needsUpdate = true
  }

  peindre()
  // Les polices du site peuvent arriver après le premier dessin : on repeint quand elles sont prêtes.
  Promise.all([document.fonts.load(`64px ${TITRES}`), document.fonts.load(`500 64px ${TEXTE}`)]).then(peindre)

  return texture
}

function police(taille: number, famille: 'titres' | 'texte') {
  return famille === 'titres' ? `${Math.round(taille)}px ${TITRES}` : `500 ${Math.round(taille)}px ${TEXTE}`
}

function texteEspace(dessin: Dessin, texte: string, x: number, y: number, espacement: number) {
  dessin.letterSpacing = `${espacement}px`
  dessin.fillText(texte, x + espacement / 2, y)
  dessin.letterSpacing = '0px'
}

function rectangleArrondi(dessin: Dessin, x: number, y: number, largeur: number, hauteur: number, rayon: number) {
  dessin.beginPath()
  dessin.roundRect(x, y, largeur, hauteur, rayon)
}

function cercle(dessin: Dessin, x: number, y: number, rayon: number) {
  dessin.beginPath()
  dessin.arc(x, y, rayon, 0, Math.PI * 2)
}

function grainDuFeutre(dessin: Dessin, largeur: number, hauteur: number) {
  dessin.fillStyle = FEUTRE
  dessin.fillRect(0, 0, largeur, hauteur)

  const nombre = Math.round((largeur * hauteur) / 260)
  for (let i = 0; i < nombre; i++) {
    const clair = hasard(i + 0.3) > 0.5
    dessin.fillStyle = clair ? 'rgba(255, 255, 255, 0.035)' : 'rgba(0, 0, 0, 0.06)'
    dessin.fillRect(hasard(i + 0.1) * largeur, hasard(i + 0.2) * hauteur, 2, 2)
  }
}

// Lettres posées une à une sur un arc, lisibles depuis l'extérieur, le haut tourné vers le centre.
function texteEnArc(dessin: Dessin, texte: string, centreX: number, centreY: number, rayon: number, angle: number) {
  const longueur = dessin.measureText(texte).width
  let parcouru = 0

  for (const lettre of texte) {
    const largeur = dessin.measureText(lettre).width
    const theta = angle + (longueur / 2 - parcouru - largeur / 2) / rayon

    dessin.save()
    dessin.translate(centreX + Math.cos(theta) * rayon, centreY + Math.sin(theta) * rayon)
    dessin.rotate(theta - Math.PI / 2)
    dessin.fillText(lettre, 0, 0)
    dessin.restore()

    parcouru += largeur
  }
}

export function creerTextureDeHalo() {
  return creerToile(128, 128, (dessin) => {
    const degrade = dessin.createRadialGradient(64, 64, 0, 64, 64, 64)
    degrade.addColorStop(0, '#ffffff')
    degrade.addColorStop(0.3, '#8a8a8a')
    degrade.addColorStop(0.65, '#262626')
    degrade.addColorStop(1, '#000000')
    dessin.fillStyle = degrade
    dessin.fillRect(0, 0, 128, 128)
  })
}

export function creerTextureDeFaisceau() {
  return creerToile(8, 256, (dessin) => {
    const degrade = dessin.createLinearGradient(0, 0, 0, 256)
    degrade.addColorStop(0, '#ffffff')
    degrade.addColorStop(0.25, '#6e6e6e')
    degrade.addColorStop(1, '#000000')
    dessin.fillStyle = degrade
    dessin.fillRect(0, 0, 8, 256)
  })
}

export function creerTextureDuTapis() {
  const texture = creerToile(256, 256, (dessin) => {
    dessin.fillStyle = '#302c28'
    dessin.fillRect(0, 0, 256, 256)

    for (let i = 0; i < 2500; i++) {
      dessin.fillStyle = hasard(i + 0.7) > 0.5 ? 'rgba(255, 255, 255, 0.025)' : 'rgba(0, 0, 0, 0.05)'
      dessin.fillRect(hasard(i + 0.1) * 256, hasard(i + 0.2) * 256, 2, 2)
    }

    dessin.strokeStyle = 'rgba(205, 176, 122, 0.13)'
    dessin.lineWidth = 2
    dessin.beginPath()
    dessin.moveTo(128, 0)
    dessin.lineTo(256, 128)
    dessin.lineTo(128, 256)
    dessin.lineTo(0, 128)
    dessin.closePath()
    dessin.stroke()

    dessin.fillStyle = 'rgba(205, 176, 122, 0.22)'
    for (const [x, y] of [[128, 128], [0, 0], [256, 0], [0, 256], [256, 256]]) {
      cercle(dessin, x, y, 5)
      dessin.fill()
    }
  })
  texture.wrapS = RepeatWrapping
  texture.wrapT = RepeatWrapping
  return texture
}

const COULEURS_DES_CASES: Record<CouleurCase, { poche: string; nombre: string; ville: string }> = {
  rouge: { poche: '#6f2b25', nombre: '#8c3a32', ville: '#9b4b41' },
  noir: { poche: '#141312', nombre: '#1f1e1d', ville: '#2d2b29' },
  vert: { poche: '#22463a', nombre: '#2f5b4c', ville: '#3d6b5a' },
}

export const BANDES_DE_LA_ROUE = { moyeu: 0.4, villes: 0.84, nombres: 1.05, poches: 1.22 }

// La roue est vue de dessus : l'angle polaire a tourne dans le sens inverse des aiguilles d'une montre,
// alors que sur la toile l'axe vertical descend, d'où les angles négatifs.
export function creerTextureDeLaRoue(rayon: number) {
  const taille = 2048
  const centre = taille / 2
  const echelle = centre / rayon
  const angleDUneCase = (Math.PI * 2) / CASES_DE_LA_ROUE.length
  const bandes = BANDES_DE_LA_ROUE

  return creerToile(taille, taille, (dessin) => {
    cercle(dessin, centre, centre, centre)
    dessin.fillStyle = '#2b2622'
    dessin.fill()

    CASES_DE_LA_ROUE.forEach((caseDeLaRoue, index) => {
      const debut = -(index + 1) * angleDUneCase
      const fin = -index * angleDUneCase
      const couleurs = COULEURS_DES_CASES[caseDeLaRoue.couleur]

      const secteur = (interieur: number, exterieur: number, couleur: string) => {
        dessin.beginPath()
        dessin.arc(centre, centre, exterieur * echelle, debut, fin)
        dessin.arc(centre, centre, interieur * echelle, fin, debut, true)
        dessin.closePath()
        dessin.fillStyle = couleur
        dessin.fill()
      }
      secteur(bandes.moyeu, bandes.villes, couleurs.ville)
      secteur(bandes.villes, bandes.nombres, couleurs.nombre)
      secteur(bandes.nombres, bandes.poches, couleurs.poche)

      const milieu = -(index + 0.5) * angleDUneCase
      const versLExterieur = (distance: number) => [
        centre + Math.cos(milieu) * distance * echelle,
        centre + Math.sin(milieu) * distance * echelle,
      ]

      dessin.save()
      const [nombreX, nombreY] = versLExterieur((bandes.villes + bandes.nombres) / 2)
      dessin.translate(nombreX, nombreY)
      dessin.rotate(milieu + Math.PI / 2)
      dessin.font = police(0.15 * echelle, 'titres')
      dessin.fillStyle = IVOIRE
      dessin.textAlign = 'center'
      dessin.textBaseline = 'middle'
      dessin.fillText(String(caseDeLaRoue.numero), 0, 0)
      dessin.restore()

      dessin.save()
      const [villeX, villeY] = versLExterieur((bandes.moyeu + bandes.villes) / 2)
      dessin.translate(villeX, villeY)
      dessin.rotate(milieu)
      dessin.font = police(0.056 * echelle, 'texte')
      dessin.fillStyle = '#e2d8c4'
      dessin.textAlign = 'center'
      dessin.textBaseline = 'middle'
      texteEspace(dessin, caseDeLaRoue.ville.toUpperCase(), 0, 0, 0.008 * echelle)
      dessin.restore()

      dessin.strokeStyle = OR
      dessin.lineWidth = 0.008 * echelle
      dessin.beginPath()
      const [interieurX, interieurY] = [
        centre + Math.cos(fin) * bandes.moyeu * echelle,
        centre + Math.sin(fin) * bandes.moyeu * echelle,
      ]
      dessin.moveTo(interieurX, interieurY)
      dessin.lineTo(centre + Math.cos(fin) * bandes.poches * echelle, centre + Math.sin(fin) * bandes.poches * echelle)
      dessin.stroke()
    })

    dessin.strokeStyle = OR
    for (const [distance, epaisseur] of [
      [bandes.moyeu, 0.012],
      [bandes.villes, 0.008],
      [bandes.nombres, 0.012],
    ]) {
      cercle(dessin, centre, centre, distance * echelle)
      dessin.lineWidth = epaisseur * echelle
      dessin.stroke()
    }

    cercle(dessin, centre, centre, 0.33 * echelle)
    dessin.lineWidth = 0.004 * echelle
    dessin.stroke()
    for (let i = 0; i < 26; i++) {
      const angle = (i / 26) * Math.PI * 2
      const longueur = i % 2 === 0 ? 0.33 : 0.2
      dessin.beginPath()
      dessin.moveTo(centre, centre)
      dessin.lineTo(centre + Math.cos(angle) * longueur * echelle, centre + Math.sin(angle) * longueur * echelle)
      dessin.stroke()
    }
  })
}

// Le feutre de Vingt ans est un demi-disque : la toile couvre x de -rayon à 0 et z de -rayon à +rayon.
export function creerTextureDuFeutreDeVingtAns(rayon: number) {
  const largeur = 1024
  const hauteur = 2048
  const echelle = largeur / rayon
  const centreX = largeur
  const centreY = hauteur / 2
  const versLOuest = Math.PI

  return creerToile(largeur, hauteur, (dessin) => {
    grainDuFeutre(dessin, largeur, hauteur)

    dessin.strokeStyle = OR
    dessin.fillStyle = OR
    for (const [distance, epaisseur] of [
      [rayon - 0.06, 0.006],
      [1.02, 0.007],
      [0.68, 0.005],
    ]) {
      dessin.beginPath()
      dessin.arc(centreX, centreY, distance * echelle, Math.PI / 2, (Math.PI * 3) / 2)
      dessin.lineWidth = epaisseur * echelle
      dessin.stroke()
    }

    dessin.textAlign = 'center'
    dessin.textBaseline = 'middle'
    dessin.font = police(0.085 * echelle, 'titres')
    texteEnArc(dessin, 'Vingt ans', centreX, centreY, 0.86 * echelle, versLOuest + 0.62)
    texteEnArc(dessin, 'de 2026 à 2046', centreX, centreY, 0.86 * echelle, versLOuest - 0.62)
    dessin.font = police(0.034 * echelle, 'texte')
    dessin.letterSpacing = `${0.012 * echelle}px`
    texteEnArc(dessin, 'APPROCHEZ-VOUS DE 2046', centreX, centreY, 0.9 * echelle, versLOuest)
    texteEnArc(dessin, 'SANS JAMAIS LE DÉPASSER', centreX, centreY, 0.8 * echelle, versLOuest)
    dessin.letterSpacing = '0px'

    for (const decalage of [-0.62, 0, 0.62]) {
      const angle = versLOuest + decalage
      const x = centreX + Math.cos(angle) * 1.2 * echelle
      const y = centreY + Math.sin(angle) * 1.2 * echelle
      cercle(dessin, x, y, 0.09 * echelle)
      dessin.lineWidth = 0.006 * echelle
      dessin.stroke()
      cercle(dessin, x, y, 0.075 * echelle)
      dessin.lineWidth = 0.002 * echelle
      dessin.stroke()
    }

    dessin.save()
    dessin.translate(centreX - 0.4 * echelle, centreY)
    dessin.rotate(Math.PI / 2)
    dessin.font = police(0.03 * echelle, 'texte')
    texteEspace(dessin, 'LA BANQUE TIRE LES INVENTIONS', 0, 0, 0.01 * echelle)
    dessin.restore()
  })
}

export function creerTextureDuFeutreDArchive(largeurEnMetres: number, profondeurEnMetres: number) {
  const largeur = 2048
  const echelle = largeur / largeurEnMetres
  const hauteur = Math.round(profondeurEnMetres * echelle)
  const centreX = largeur / 2
  const centreY = hauteur / 2

  return creerToile(largeur, hauteur, (dessin) => {
    grainDuFeutre(dessin, largeur, hauteur)

    dessin.strokeStyle = OR
    dessin.fillStyle = OR
    for (const [marge, epaisseur] of [
      [0.05, 0.006],
      [0.072, 0.002],
    ]) {
      rectangleArrondi(
        dessin,
        marge * echelle,
        marge * echelle,
        largeur - marge * 2 * echelle,
        hauteur - marge * 2 * echelle,
        0.05 * echelle,
      )
      dessin.lineWidth = epaisseur * echelle
      dessin.stroke()
    }

    dessin.textAlign = 'center'
    dessin.textBaseline = 'middle'

    for (const [decalage, mot] of [
      [-0.62, 'Vérité'],
      [0.62, 'Bluff'],
    ] as const) {
      const x = centreX + decalage * echelle
      rectangleArrondi(dessin, x - 0.4 * echelle, centreY - 0.2 * echelle, 0.8 * echelle, 0.4 * echelle, 0.04 * echelle)
      dessin.lineWidth = 0.006 * echelle
      dessin.stroke()
      dessin.font = police(0.15 * echelle, 'titres')
      dessin.fillText(mot, x, centreY + 0.005 * echelle)
    }

    dessin.lineWidth = 0.005 * echelle
    dessin.beginPath()
    dessin.ellipse(centreX, centreY, 0.13 * echelle, 0.07 * echelle, 0, 0, Math.PI * 2)
    dessin.stroke()
    cercle(dessin, centreX, centreY, 0.035 * echelle)
    dessin.fill()

    dessin.font = police(0.036 * echelle, 'texte')
    texteEspace(dessin, 'ARCHIVE AFFIRME', centreX, 0.13 * echelle, 0.02 * echelle)
    texteEspace(dessin, 'VOUS MISEZ', centreX, hauteur - 0.13 * echelle, 0.02 * echelle)

    for (const cote of [-1, 1]) {
      const x = centreX + cote * 1.22 * echelle
      cercle(dessin, x, centreY, 0.1 * echelle)
      dessin.lineWidth = 0.004 * echelle
      dessin.stroke()
      cercle(dessin, x, centreY, 0.02 * echelle)
      dessin.fill()
    }
  })
}

export const FACES_DES_CARTES = ['dosVingtAns', 'dosArchive', '2026', '2031', '2038', '2046', 'verite', 'bluff'] as const
export type FaceDeCarte = (typeof FACES_DES_CARTES)[number]
export const COLONNES_DE_L_ATLAS = 4
export const LIGNES_DE_L_ATLAS = 2

export function creerAtlasDesCartes() {
  const largeur = 256
  const hauteur = 384
  const marge = 10

  return creerToile(largeur * COLONNES_DE_L_ATLAS, hauteur * LIGNES_DE_L_ATLAS, (dessin) => {
    FACES_DES_CARTES.forEach((face, index) => {
      dessin.save()
      dessin.translate((index % COLONNES_DE_L_ATLAS) * largeur, Math.floor(index / COLONNES_DE_L_ATLAS) * hauteur)
      dessinerUneCarte(dessin, face, largeur, hauteur, marge)
      dessin.restore()
    })
  })
}

function dessinerUneCarte(dessin: Dessin, face: FaceDeCarte, largeur: number, hauteur: number, marge: number) {
  const interieur = { x: marge, y: marge, largeur: largeur - marge * 2, hauteur: hauteur - marge * 2 }
  const milieuX = largeur / 2
  const milieuY = hauteur / 2

  const fond = (couleur: string) => {
    rectangleArrondi(dessin, interieur.x, interieur.y, interieur.largeur, interieur.hauteur, 22)
    dessin.fillStyle = couleur
    dessin.fill()
  }
  const cadre = (couleur: string, retrait: number, epaisseur: number) => {
    rectangleArrondi(
      dessin,
      interieur.x + retrait,
      interieur.y + retrait,
      interieur.largeur - retrait * 2,
      interieur.hauteur - retrait * 2,
      14,
    )
    dessin.strokeStyle = couleur
    dessin.lineWidth = epaisseur
    dessin.stroke()
  }

  dessin.textAlign = 'center'
  dessin.textBaseline = 'middle'

  if (face === 'dosVingtAns' || face === 'dosArchive') {
    const deVingtAns = face === 'dosVingtAns'
    fond(deVingtAns ? '#23392f' : '#14161c')
    cadre(OR, 12, 4)

    dessin.save()
    rectangleArrondi(dessin, interieur.x + 20, interieur.y + 20, interieur.largeur - 40, interieur.hauteur - 40, 10)
    dessin.clip()
    dessin.strokeStyle = deVingtAns ? 'rgba(205, 176, 122, 0.35)' : 'rgba(150, 205, 235, 0.25)'
    dessin.lineWidth = 2
    for (let i = -hauteur; i < largeur + hauteur; i += 26) {
      dessin.beginPath()
      dessin.moveTo(i, 0)
      dessin.lineTo(i + hauteur, hauteur)
      dessin.moveTo(i, hauteur)
      dessin.lineTo(i + hauteur, 0)
      dessin.stroke()
    }
    dessin.restore()

    cercle(dessin, milieuX, milieuY, 58)
    dessin.fillStyle = deVingtAns ? '#23392f' : '#14161c'
    dessin.fill()
    dessin.strokeStyle = OR
    dessin.lineWidth = 4
    dessin.stroke()

    if (deVingtAns) {
      dessin.fillStyle = OR_PALE
      dessin.font = police(64, 'titres')
      dessin.fillText('XX', milieuX, milieuY + 4)
    } else {
      dessin.beginPath()
      dessin.ellipse(milieuX, milieuY, 40, 22, 0, 0, Math.PI * 2)
      dessin.strokeStyle = '#bfe6ff'
      dessin.lineWidth = 4
      dessin.stroke()
      cercle(dessin, milieuX, milieuY, 11)
      dessin.fillStyle = '#bfe6ff'
      dessin.fill()
    }
    return
  }

  fond(IVOIRE)
  cadre(OR, 12, 3)

  if (face === 'verite' || face === 'bluff') {
    const couleur = face === 'verite' ? '#2f5b4c' : '#8c3a32'
    dessin.beginPath()
    dessin.ellipse(milieuX, milieuY - 52, 34, 18, 0, 0, Math.PI * 2)
    dessin.strokeStyle = couleur
    dessin.lineWidth = 4
    dessin.stroke()
    cercle(dessin, milieuX, milieuY - 52, 8)
    dessin.fillStyle = couleur
    dessin.fill()

    dessin.font = police(68, 'titres')
    dessin.fillText(face === 'verite' ? 'Vérité' : 'Bluff', milieuX, milieuY + 30)
    return
  }

  dessin.fillStyle = face === '2046' ? '#8c3a32' : '#2b2622'
  dessin.font = police(92, 'titres')
  dessin.fillText(face, milieuX, milieuY + 4)

  dessin.font = police(30, 'titres')
  dessin.fillText(face, 52, 50)
  dessin.save()
  dessin.translate(largeur - 52, hauteur - 50)
  dessin.rotate(Math.PI)
  dessin.fillText(face, 0, 0)
  dessin.restore()

  dessin.fillStyle = OR
  dessin.fillRect(milieuX - 40, milieuY + 56, 80, 3)
  dessin.fillRect(milieuX - 40, milieuY - 52, 80, 3)
}

// Masque des inserts clairs d'un jeton : moitié gauche pour la tranche, moitié droite pour les faces.
export function creerMasqueDesJetons() {
  return creerToile(512, 256, (dessin) => {
    dessin.fillStyle = '#000000'
    dessin.fillRect(0, 0, 512, 256)
    dessin.fillStyle = '#ffffff'

    for (let i = 0; i < 6; i++) {
      dessin.fillRect(i * (256 / 6) + 12, 0, 256 / 18, 256)
    }

    dessin.save()
    dessin.translate(384, 128)
    for (let i = 0; i < 6; i++) {
      dessin.rotate(Math.PI / 3)
      dessin.fillRect(-12, 96, 24, 30)
    }
    dessin.restore()

    cercle(dessin, 384, 128, 82)
    dessin.strokeStyle = '#ffffff'
    dessin.lineWidth = 5
    dessin.stroke()
  })
}

export function creerTextureDeLIris() {
  return creerToile(256, 256, (dessin) => {
    const degrade = dessin.createRadialGradient(128, 128, 0, 128, 128, 128)
    degrade.addColorStop(0, '#05080b')
    degrade.addColorStop(0.3, '#05080b')
    degrade.addColorStop(0.36, '#f2fbff')
    degrade.addColorStop(0.62, '#8fd0ee')
    degrade.addColorStop(0.92, '#2a5a70')
    degrade.addColorStop(1, '#0c1820')
    dessin.fillStyle = degrade
    dessin.fillRect(0, 0, 256, 256)

    dessin.strokeStyle = 'rgba(230, 248, 255, 0.35)'
    dessin.lineWidth = 2
    for (let i = 0; i < 48; i++) {
      const angle = (i / 48) * Math.PI * 2
      dessin.beginPath()
      dessin.moveTo(128 + Math.cos(angle) * 48, 128 + Math.sin(angle) * 48)
      dessin.lineTo(128 + Math.cos(angle) * (90 + hasard(i) * 25), 128 + Math.sin(angle) * (90 + hasard(i) * 25))
      dessin.stroke()
    }
  })
}

// Le verre du pupitre, dessiné dans le sens de lecture du visiteur qui regarde les baies.
export function creerTextureDuPupitre(largeurEnMetres: number, hauteurEnMetres: number) {
  const largeur = 1024
  const echelle = largeur / largeurEnMetres
  const hauteur = Math.round(hauteurEnMetres * echelle)
  const milieuX = largeur / 2

  return creerToile(largeur, hauteur, (dessin) => {
    const fond = dessin.createLinearGradient(0, 0, 0, hauteur)
    fond.addColorStop(0, '#1d1b17')
    fond.addColorStop(1, '#121110')
    dessin.fillStyle = fond
    dessin.fillRect(0, 0, largeur, hauteur)

    dessin.strokeStyle = OR
    dessin.lineWidth = 3
    rectangleArrondi(dessin, 14, 14, largeur - 28, hauteur - 28, 18)
    dessin.stroke()

    dessin.textAlign = 'center'
    dessin.textBaseline = 'middle'
    dessin.fillStyle = OR_PALE
    dessin.font = police(0.1 * echelle, 'titres')
    dessin.fillText('2026', 0.16 * largeur, hauteur * 0.42)
    dessin.fillText('2046', 0.84 * largeur, hauteur * 0.42)

    const debut = 0.27 * largeur
    const fin = 0.73 * largeur
    const ligne = hauteur * 0.44
    dessin.fillStyle = OR
    dessin.fillRect(debut, ligne - 1.5, fin - debut, 3)
    for (let annee = 0; annee <= 20; annee++) {
      const x = debut + ((fin - debut) * annee) / 20
      const grande = annee % 5 === 0
      dessin.fillRect(x - 1.5, ligne - (grande ? 22 : 11), 3, grande ? 44 : 22)
    }

    dessin.fillStyle = OR_PALE
    dessin.font = police(0.034 * echelle, 'texte')
    texteEspace(dessin, "JOUEZ AVEC L'AVENIR", milieuX, hauteur * 0.73, 0.012 * echelle)
    dessin.fillStyle = 'rgba(227, 207, 162, 0.6)'
    dessin.font = police(0.022 * echelle, 'texte')
    texteEspace(dessin, 'UN BILLET, UNE INVENTION', milieuX, hauteur * 0.85, 0.01 * echelle)
  })
}
