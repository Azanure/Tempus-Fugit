import {
  CanvasTexture,
  DataTexture,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  RGBAFormat,
  SRGBColorSpace,
} from 'three'

type Vague = {
  frequenceX: number
  frequenceY: number
  amplitude: number
  decalage: number
}

// Les fréquences sont entières pour que la texture se répète sans couture.
// Les petites vagues sont plus nombreuses et plus faibles que les grandes, comme sur la mer.
function creerDesVagues(nombre: number): Vague[] {
  const vagues: Vague[] = []

  for (let i = 0; vagues.length < nombre; i++) {
    const direction = hasard(i + 0.31) * Math.PI * 2
    const finesse = 3 + Math.pow(hasard(i + 0.73), 1.2) * 22
    const frequenceX = Math.round(Math.cos(direction) * finesse)
    const frequenceY = Math.round(Math.sin(direction) * finesse)
    if (frequenceX === 0 && frequenceY === 0) {
      continue
    }

    vagues.push({
      frequenceX,
      frequenceY,
      amplitude: 1 / Math.pow(Math.hypot(frequenceX, frequenceY), 1.5),
      decalage: hasard(i + 0.97) * Math.PI * 2,
    })
  }

  return vagues
}

export function creerTextureDeVagues(taille = 256): DataTexture {
  const pixels = new Uint8Array(taille * taille * 4)
  const vagues = creerDesVagues(64)
  const relief = 0.25

  for (let y = 0; y < taille; y++) {
    for (let x = 0; x < taille; x++) {
      const u = (x / taille) * Math.PI * 2
      const v = (y / taille) * Math.PI * 2

      let penteX = 0
      let penteY = 0
      for (const vague of vagues) {
        const angle = vague.frequenceX * u + vague.frequenceY * v + vague.decalage
        penteX += vague.amplitude * vague.frequenceX * Math.cos(angle)
        penteY += vague.amplitude * vague.frequenceY * Math.cos(angle)
      }

      const nx = -penteX * relief
      const ny = -penteY * relief
      const longueur = Math.hypot(nx, ny, 1)

      const i = (y * taille + x) * 4
      pixels[i] = ((nx / longueur) * 0.5 + 0.5) * 255
      pixels[i + 1] = ((ny / longueur) * 0.5 + 0.5) * 255
      pixels[i + 2] = ((1 / longueur) * 0.5 + 0.5) * 255
      pixels[i + 3] = 255
    }
  }

  const texture = new DataTexture(pixels, taille, taille, RGBAFormat)
  texture.wrapS = RepeatWrapping
  texture.wrapT = RepeatWrapping
  texture.generateMipmaps = true
  texture.minFilter = LinearMipmapLinearFilter
  texture.needsUpdate = true
  return texture
}

export const TAILLE_D_UNE_DALLE = 1.5
export const DALLES_PAR_TEXTURE = 4

function hasard(graine: number): number {
  const x = Math.sin(graine * 91.7) * 43758.5453
  return x - Math.floor(x)
}

export function creerTextureDeDalles(): CanvasTexture {
  const taille = 1024
  const cote = taille / DALLES_PAR_TEXTURE
  const canvas = document.createElement('canvas')
  canvas.width = taille
  canvas.height = taille
  const dessin = canvas.getContext('2d')!

  for (let ligne = 0; ligne < DALLES_PAR_TEXTURE; ligne++) {
    for (let colonne = 0; colonne < DALLES_PAR_TEXTURE; colonne++) {
      const nuance = 232 + Math.floor(hasard(ligne * 7 + colonne) * 10)
      dessin.fillStyle = `rgb(${nuance}, ${nuance - 3}, ${nuance - 9})`
      dessin.fillRect(colonne * cote, ligne * cote, cote, cote)
    }
  }

  for (let i = 0; i < 9000; i++) {
    const clarte = hasard(i + 0.5) > 0.5 ? 255 : 180
    dessin.fillStyle = `rgba(${clarte}, ${clarte}, ${clarte - 10}, 0.05)`
    dessin.fillRect(hasard(i + 0.1) * taille, hasard(i + 0.2) * taille, 2, 2)
  }

  dessin.strokeStyle = 'rgba(120, 112, 100, 0.35)'
  dessin.lineWidth = 2
  for (let i = 0; i <= DALLES_PAR_TEXTURE; i++) {
    dessin.beginPath()
    dessin.moveTo(i * cote, 0)
    dessin.lineTo(i * cote, taille)
    dessin.moveTo(0, i * cote)
    dessin.lineTo(taille, i * cote)
    dessin.stroke()
  }

  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.wrapS = RepeatWrapping
  texture.wrapT = RepeatWrapping
  texture.anisotropy = 8
  return texture
}

// Une carte de la Lune dessinée à la main : de grandes mers sombres, puis des cratères
// dont le bord éclairé et le creux ombré donnent du relief.
export function creerTextureDeLaLune(): CanvasTexture {
  const largeur = 1024
  const hauteur = 512
  const canvas = document.createElement('canvas')
  canvas.width = largeur
  canvas.height = hauteur
  const dessin = canvas.getContext('2d')!

  dessin.fillStyle = '#c9c5bb'
  dessin.fillRect(0, 0, largeur, hauteur)

  for (let i = 0; i < 14; i++) {
    const x = hasard(i + 0.11) * largeur
    const y = hauteur * (0.25 + hasard(i + 0.23) * 0.5)
    const rayon = 50 + hasard(i + 0.37) * 110
    const mer = dessin.createRadialGradient(x, y, 0, x, y, rayon)
    mer.addColorStop(0, 'rgba(95, 93, 90, 0.55)')
    mer.addColorStop(1, 'rgba(95, 93, 90, 0)')
    dessin.fillStyle = mer
    dessin.fillRect(x - rayon, y - rayon, rayon * 2, rayon * 2)
  }

  for (let i = 0; i < 6000; i++) {
    const clarte = hasard(i + 0.41) > 0.5 ? 235 : 150
    dessin.fillStyle = `rgba(${clarte}, ${clarte}, ${clarte - 6}, 0.08)`
    dessin.fillRect(hasard(i + 0.53) * largeur, hasard(i + 0.67) * hauteur, 2, 2)
  }

  for (let i = 0; i < 260; i++) {
    const x = hasard(i + 0.71) * largeur
    const y = hasard(i + 0.83) * hauteur
    const rayon = 2 + Math.pow(hasard(i + 0.89), 3) * 26

    dessin.beginPath()
    dessin.arc(x + rayon * 0.15, y + rayon * 0.15, rayon, 0, Math.PI * 2)
    dessin.fillStyle = 'rgba(240, 238, 230, 0.5)'
    dessin.fill()

    dessin.beginPath()
    dessin.arc(x, y, rayon * 0.85, 0, Math.PI * 2)
    dessin.fillStyle = 'rgba(105, 102, 96, 0.45)'
    dessin.fill()
  }

  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return texture
}
