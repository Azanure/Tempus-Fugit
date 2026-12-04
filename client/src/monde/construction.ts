import { BoxGeometry, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {
  EPAISSEUR_DES_MURS,
  type Intervalle,
  type Mur,
  type Position,
  type Rectangle,
} from './agencement'

export type Boite = {
  centre: Position
  taille: Position
}

type MorceauDeMur = {
  leLong: Intervalle
  hauteur: Intervalle
}

function morceauxDuMur(mur: Mur, debut: number, fin: number): MorceauDeMur[] {
  const morceaux: MorceauDeMur[] = []
  const ouvertures = [...(mur.ouvertures ?? [])].sort((a, b) => a.centre - b.centre)
  let curseur = debut

  for (const ouverture of ouvertures) {
    const gauche = ouverture.centre - ouverture.largeur / 2
    const droite = ouverture.centre + ouverture.largeur / 2

    if (gauche > curseur) {
      morceaux.push({ leLong: [curseur, gauche], hauteur: [0, mur.hauteur] })
    }
    if (ouverture.haut < mur.hauteur) {
      morceaux.push({ leLong: [gauche, droite], hauteur: [ouverture.haut, mur.hauteur] })
    }
    if (ouverture.bas) {
      morceaux.push({ leLong: [gauche, droite], hauteur: [0, ouverture.bas] })
    }
    curseur = droite
  }

  if (curseur < fin) {
    morceaux.push({ leLong: [curseur, fin], hauteur: [0, mur.hauteur] })
  }
  return morceaux
}

export function decouperMur(mur: Mur): Boite[] {
  const demiEpaisseur = EPAISSEUR_DES_MURS / 2
  const suitLAxeX = mur.de[1] === mur.a[1]

  const position = suitLAxeX ? mur.de[1] : mur.de[0]
  const debut = Math.min(suitLAxeX ? mur.de[0] : mur.de[1], suitLAxeX ? mur.a[0] : mur.a[1])
  const fin = Math.max(suitLAxeX ? mur.de[0] : mur.de[1], suitLAxeX ? mur.a[0] : mur.a[1])

  return morceauxDuMur(mur, debut - demiEpaisseur, fin + demiEpaisseur).map((morceau) => {
    const longueur = morceau.leLong[1] - morceau.leLong[0]
    const milieu = (morceau.leLong[0] + morceau.leLong[1]) / 2
    const hauteur = morceau.hauteur[1] - morceau.hauteur[0]
    const y = (morceau.hauteur[0] + morceau.hauteur[1]) / 2

    if (suitLAxeX) {
      return { centre: [milieu, y, position], taille: [longueur, hauteur, EPAISSEUR_DES_MURS] }
    }
    return { centre: [position, y, milieu], taille: [EPAISSEUR_DES_MURS, hauteur, longueur] }
  })
}

function boiteEntre(x: Intervalle, y: Intervalle, z: Intervalle): Boite {
  return {
    centre: [(x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2],
    taille: [x[1] - x[0], y[1] - y[0], z[1] - z[0]],
  }
}

export function dalleAvecOuverture(
  zone: Rectangle,
  trou: Rectangle,
  altitude: number,
  epaisseur: number,
): Boite[] {
  const demiEpaisseur = EPAISSEUR_DES_MURS / 2
  const x: Intervalle = [zone.x[0] - demiEpaisseur, zone.x[1] + demiEpaisseur]
  const z: Intervalle = [zone.z[0] - demiEpaisseur, zone.z[1] + demiEpaisseur]
  const y: Intervalle = [altitude, altitude + epaisseur]

  return [
    boiteEntre([x[0], trou.x[0]], y, z),
    boiteEntre([trou.x[1], x[1]], y, z),
    boiteEntre(trou.x, y, [z[0], trou.z[0]]),
    boiteEntre(trou.x, y, [trou.z[1], z[1]]),
  ]
}

export function puitsAuCentre(zone: Rectangle, cote: number): Rectangle {
  const centreX = (zone.x[0] + zone.x[1]) / 2
  const centreZ = (zone.z[0] + zone.z[1]) / 2
  return {
    x: [centreX - cote / 2, centreX + cote / 2],
    z: [centreZ - cote / 2, centreZ + cote / 2],
  }
}

export function rectangleAuSol(boite: Boite): Rectangle {
  const [x, , z] = boite.centre
  const [largeur, , profondeur] = boite.taille
  return {
    x: [x - largeur / 2, x + largeur / 2],
    z: [z - profondeur / 2, z + profondeur / 2],
  }
}

export function fusionnerLesBoites(boites: Boite[]): BufferGeometry {
  const geometries = boites.map((boite) => {
    const geometrie = new BoxGeometry(...boite.taille)
    geometrie.translate(...boite.centre)
    return geometrie
  })

  const geometrieFusionnee = mergeGeometries(geometries)

  for (const geometrie of geometries) {
    geometrie.dispose()
  }
  return geometrieFusionnee
}

export function rectangleAutourDe(position: Position, largeur: number, profondeur: number): Rectangle {
  return {
    x: [position[0] - largeur / 2, position[0] + largeur / 2],
    z: [position[2] - profondeur / 2, position[2] + profondeur / 2],
  }
}
