import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three'
import { hasard } from '../casino/outils'
import { creerTextureDeDalles, DALLES_PAR_TEXTURE, TAILLE_D_UNE_DALLE } from '../textures'

type Dessin = CanvasRenderingContext2D

export type Sol = {
  creerTexture: () => CanvasTexture
  // La place que couvre une texture sur le sol, en mètres.
  metresParTexture: number
  rugosite: number
}

const TAILLE = 1024

function creerToile(dessiner: (dessin: Dessin) => void): CanvasTexture {
  const toile = document.createElement('canvas')
  toile.width = TAILLE
  toile.height = TAILLE
  dessiner(toile.getContext('2d')!)

  const texture = new CanvasTexture(toile)
  texture.colorSpace = SRGBColorSpace
  texture.wrapS = RepeatWrapping
  texture.wrapT = RepeatWrapping
  texture.anisotropy = 8
  return texture
}

function grain(dessin: Dessin, nombre: number, clair: string, sombre: string, graine: number) {
  for (let i = 0; i < nombre; i++) {
    dessin.fillStyle = hasard(graine + i * 0.37) > 0.5 ? clair : sombre
    dessin.fillRect(hasard(graine + i * 0.11) * TAILLE, hasard(graine + i * 0.23) * TAILLE, 2, 2)
  }
}

// Terrazzo : des éclats de pierre de toutes les couleurs dans un ciment clair,
// et un filet de laiton tous les trois mètres.

const COULEURS_DES_ECLATS = ['#b8644b', '#d59c55', '#8ea28a', '#5c6672', '#2b2a28', '#f7f3ea', '#c98f86']

function eclat(dessin: Dessin, x: number, y: number, rayon: number, graine: number) {
  const cotes = 5 + Math.floor(hasard(graine) * 3)
  dessin.beginPath()
  for (let i = 0; i < cotes; i++) {
    const angle = (i / cotes) * Math.PI * 2 + hasard(graine + i) * 0.6
    const distance = rayon * (0.6 + hasard(graine + i * 1.7) * 0.4)
    const px = x + Math.cos(angle) * distance
    const py = y + Math.sin(angle) * distance
    if (i === 0) {
      dessin.moveTo(px, py)
    } else {
      dessin.lineTo(px, py)
    }
  }
  dessin.closePath()
  dessin.fill()
}

function dessinerLeTerrazzo(dessin: Dessin) {
  dessin.fillStyle = '#e8e3d8'
  dessin.fillRect(0, 0, TAILLE, TAILLE)
  grain(dessin, 30000, 'rgba(255, 255, 255, 0.35)', 'rgba(90, 80, 70, 0.12)', 3.1)

  for (let i = 0; i < 1500; i++) {
    const x = hasard(i + 0.13) * TAILLE
    const y = hasard(i + 0.29) * TAILLE
    const rayon = 1.5 + Math.pow(hasard(i + 0.47), 3) * 8
    dessin.fillStyle = COULEURS_DES_ECLATS[Math.floor(hasard(i + 0.61) * COULEURS_DES_ECLATS.length)]

    // Un éclat qui touche un bord est redessiné de l'autre côté : la texture se répète sans couture.
    for (const decalageX of [-TAILLE, 0, TAILLE]) {
      for (const decalageY of [-TAILLE, 0, TAILLE]) {
        eclat(dessin, x + decalageX, y + decalageY, rayon, i)
      }
    }
  }

  dessin.fillStyle = 'rgba(176, 141, 87, 0.9)'
  dessin.fillRect(0, 0, TAILLE, 3)
  dessin.fillRect(0, 0, 3, TAILLE)
}

// Parquet en chevrons (point de Hongrie) : des colonnes de lames coupées en biais, qui alternent de sens.

const COLONNES_DE_CHEVRONS = 4
const LAMES_PAR_COLONNE = 10

type Lame = {
  x: number
  y: number
  largeur: number
  hauteur: number
  pente: number
}

function dessinerUneLame(dessin: Dessin, { x, y, largeur, hauteur, pente }: Lame, graine: number) {
  const teinte = 26 + hasard(graine) * 10
  const clarte = 40 + hasard(graine + 0.5) * 12
  dessin.fillStyle = `hsl(${teinte}, 34%, ${clarte}%)`

  dessin.beginPath()
  dessin.moveTo(x, y)
  dessin.lineTo(x + largeur, y + pente)
  dessin.lineTo(x + largeur, y + pente + hauteur)
  dessin.lineTo(x, y + hauteur)
  dessin.closePath()
  dessin.fill()

  dessin.save()
  dessin.clip()
  for (let fil = 0; fil < 14; fil++) {
    const decalage = hasard(graine + fil * 0.9) * hauteur
    dessin.strokeStyle = hasard(graine + fil) > 0.5 ? 'rgba(60, 35, 15, 0.18)' : 'rgba(255, 230, 190, 0.1)'
    dessin.lineWidth = 1 + hasard(graine + fil * 1.3) * 2
    dessin.beginPath()
    dessin.moveTo(x, y + decalage)
    dessin.lineTo(x + largeur, y + decalage + pente)
    dessin.stroke()
  }
  dessin.restore()

  dessin.strokeStyle = 'rgba(40, 24, 12, 0.55)'
  dessin.lineWidth = 2
  dessin.stroke()
}

function dessinerLesChevrons(dessin: Dessin) {
  const largeur = TAILLE / COLONNES_DE_CHEVRONS
  const hauteur = TAILLE / LAMES_PAR_COLONNE

  for (let colonne = 0; colonne < COLONNES_DE_CHEVRONS; colonne++) {
    const pente = colonne % 2 === 0 ? largeur : -largeur
    for (let lame = -LAMES_PAR_COLONNE; lame < LAMES_PAR_COLONNE * 2; lame++) {
      const graine = colonne * 31 + (((lame % LAMES_PAR_COLONNE) + LAMES_PAR_COLONNE) % LAMES_PAR_COLONNE)
      const y = lame * hauteur - Math.max(pente, 0)
      dessinerUneLame(dessin, { x: colonne * largeur, y, largeur, hauteur, pente }, graine)
    }
  }
}

// Marbre noir : quatre dalles par côté, chacune avec ses propres veines blanches et dorées.

function veine(dessin: Dessin, x: number, y: number, longueur: number, graine: number) {
  let angle = hasard(graine) * Math.PI * 2
  dessin.beginPath()
  dessin.moveTo(x, y)
  for (let pas = 0; pas < longueur; pas++) {
    angle += (hasard(graine + pas * 0.31) - 0.5) * 0.4
    x += Math.cos(angle) * 8
    y += Math.sin(angle) * 8
    dessin.lineTo(x, y)
  }
  dessin.stroke()
}

function dessinerUneDalleDeMarbreNoir(dessin: Dessin, x: number, y: number, cote: number, graine: number) {
  const nuance = 22 + Math.floor(hasard(graine) * 8)
  dessin.fillStyle = `rgb(${nuance}, ${nuance}, ${nuance + 3})`
  dessin.fillRect(x, y, cote, cote)

  dessin.save()
  dessin.beginPath()
  dessin.rect(x, y, cote, cote)
  dessin.clip()

  for (let i = 0; i < 9; i++) {
    const doree = hasard(graine + i * 2.3) > 0.7
    dessin.strokeStyle = doree ? 'rgba(214, 180, 120, 0.35)' : 'rgba(235, 235, 240, 0.22)'
    dessin.lineWidth = 0.6 + hasard(graine + i * 4.1) * 2.2
    const departX = x + hasard(graine + i) * cote
    const departY = y + hasard(graine + i * 1.9) * cote
    const longueur = 30 + hasard(graine + i * 3.3) * 60
    veine(dessin, departX, departY, longueur, graine * 7 + i)
  }
  dessin.restore()
}

function dessinerLeMarbreNoir(dessin: Dessin) {
  const cote = TAILLE / DALLES_PAR_TEXTURE

  for (let ligne = 0; ligne < DALLES_PAR_TEXTURE; ligne++) {
    for (let colonne = 0; colonne < DALLES_PAR_TEXTURE; colonne++) {
      dessinerUneDalleDeMarbreNoir(dessin, colonne * cote, ligne * cote, cote, ligne * 7 + colonne + 1)
    }
  }

  grain(dessin, 12000, 'rgba(255, 255, 255, 0.04)', 'rgba(0, 0, 0, 0.1)', 7.7)

  dessin.strokeStyle = 'rgba(0, 0, 0, 0.7)'
  dessin.lineWidth = 2
  for (let i = 0; i <= DALLES_PAR_TEXTURE; i++) {
    dessin.beginPath()
    dessin.moveTo(i * cote, 0)
    dessin.lineTo(i * cote, TAILLE)
    dessin.moveTo(0, i * cote)
    dessin.lineTo(TAILLE, i * cote)
    dessin.stroke()
  }
}

const METRES_PAR_DALLAGE = TAILLE_D_UNE_DALLE * DALLES_PAR_TEXTURE

export const SOLS: Record<string, Sol> = {
  'marbre-blanc': { creerTexture: creerTextureDeDalles, metresParTexture: METRES_PAR_DALLAGE, rugosite: 0.55 },
  terrazzo: { creerTexture: () => creerToile(dessinerLeTerrazzo), metresParTexture: 3, rugosite: 0.4 },
  chevrons: { creerTexture: () => creerToile(dessinerLesChevrons), metresParTexture: 2.4, rugosite: 0.5 },
  'marbre-noir': {
    creerTexture: () => creerToile(dessinerLeMarbreNoir),
    metresParTexture: METRES_PAR_DALLAGE,
    rugosite: 0.18,
  },
}

export function trouverSol(id: string): Sol {
  return SOLS[id] ?? SOLS['marbre-blanc']
}

const texturesDejaDessinees = new Map<string, CanvasTexture>()

// Chaque sol n'est dessiné qu'une fois, même si on change d'avis plusieurs fois.
export function textureDuSol(id: string): CanvasTexture {
  let texture = texturesDejaDessinees.get(id)
  if (!texture) {
    texture = trouverSol(id).creerTexture()
    texturesDejaDessinees.set(id, texture)
  }
  return texture
}
