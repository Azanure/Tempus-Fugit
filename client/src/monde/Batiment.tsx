import { Text } from '@react-three/drei'
import { useEffect, useMemo } from 'react'
import type { Material } from 'three'
import { POLICE_DES_TITRES, POLICE_DU_TEXTE_MOYENNE } from '../polices'
import {
  EPAISSEUR_DES_PLAFONDS,
  GRANDE_PORTE,
  HALL,
  HAUTEUR_DE_LA_LIGNE_DE_CRUE,
  HAUTEUR_DES_SALLES,
  HAUTEUR_DU_HALL,
  MURS,
  PLANS_DES_SALLES,
  PUITS_DE_LUMIERE_DU_HALL,
  type Rectangle,
  SOCLE_DU_BATIMENT,
  TERRASSE,
  TITRE_DU_HALL,
} from './agencement'
import {
  type Boite,
  dalleAvecOuverture,
  decouperMur,
  fusionnerLesBoites,
  puitsAuCentre,
} from './construction'
import { BRONZE, LAITON, LIGNE_DE_CRUE, PIERRE_BLANCHE, PIERRE_DU_SOCLE } from './materiaux'
import { useChoixActif } from './style/styleActif'
import { textureDuSol, trouverSol } from './style/sols'

const PROFONDEUR_DU_SOCLE = 8
const COTE_DES_PUITS_DES_SALLES = 4

const NOMBRE_DE_MARCHES = 14
const HAUTEUR_D_UNE_MARCHE = 0.18
const PROFONDEUR_D_UNE_MARCHE = 0.45

export function Batiment() {
  const boitesEnPierreBlanche = useMemo(() => [...MURS.flatMap(decouperMur), ...boitesDesPlafonds()], [])
  const boitesEnPierreDuSocle = useMemo(() => [...boitesDuSocle(), ...boitesDesMarches()], [])
  const boitesDesLignesDeCrue = useMemo(lignesDeCrue, [])

  return (
    <group>
      <BlocsFusionnes boites={boitesEnPierreDuSocle} materiau={PIERRE_DU_SOCLE} ombres />
      <Sols />
      <BlocsFusionnes boites={boitesEnPierreBlanche} materiau={PIERRE_BLANCHE} ombres />
      <BlocsFusionnes boites={boitesDesLignesDeCrue} materiau={LIGNE_DE_CRUE} />
      <GrandePorte />
      <TitreDuHall />
    </group>
  )
}

type ProprietesDesBlocsFusionnes = {
  boites: Boite[]
  materiau: Material
  ombres?: boolean
}

function BlocsFusionnes({ boites, materiau, ombres = false }: ProprietesDesBlocsFusionnes) {
  const geometrieFusionnee = useMemo(() => fusionnerLesBoites(boites), [boites])

  useEffect(() => {
    return () => geometrieFusionnee.dispose()
  }, [geometrieFusionnee])

  return (
    <mesh
      geometry={geometrieFusionnee}
      material={materiau}
      castShadow={ombres}
      receiveShadow={ombres}
    />
  )
}

function boiteSousLeSol(zone: Rectangle): Boite {
  return {
    centre: [(zone.x[0] + zone.x[1]) / 2, -PROFONDEUR_DU_SOCLE / 2 - 0.01, (zone.z[0] + zone.z[1]) / 2],
    taille: [zone.x[1] - zone.x[0], PROFONDEUR_DU_SOCLE, zone.z[1] - zone.z[0]],
  }
}

function boitesDuSocle(): Boite[] {
  return [boiteSousLeSol(SOCLE_DU_BATIMENT), boiteSousLeSol(TERRASSE)]
}

const SOL_DE_LA_TERRASSE: Rectangle = { x: TERRASSE.x, z: [TERRASSE.z[0], SOCLE_DU_BATIMENT.z[0]] }

function Sols() {
  return (
    <group>
      <Sol zone={SOCLE_DU_BATIMENT} />
      <Sol zone={SOL_DE_LA_TERRASSE} />
    </group>
  )
}

function Sol({ zone }: { zone: Rectangle }) {
  const largeur = zone.x[1] - zone.x[0]
  const profondeur = zone.z[1] - zone.z[0]
  const idDuSol = useChoixActif('sol')
  const sol = trouverSol(idDuSol)

  const texture = useMemo(() => {
    const dessin = textureDuSol(idDuSol).clone()
    dessin.repeat.set(largeur / sol.metresParTexture, profondeur / sol.metresParTexture)
    dessin.offset.set(zone.x[0] / sol.metresParTexture, -zone.z[1] / sol.metresParTexture)
    return dessin
  }, [idDuSol, sol, largeur, profondeur, zone])

  useEffect(() => {
    return () => texture.dispose()
  }, [texture])

  return (
    <mesh
      position={[(zone.x[0] + zone.x[1]) / 2, 0, (zone.z[0] + zone.z[1]) / 2]}
      rotation-x={-Math.PI / 2}
      receiveShadow
    >
      <planeGeometry args={[largeur, profondeur]} />
      <meshStandardMaterial map={texture} roughness={sol.rugosite} />
    </mesh>
  )
}

function lignesDeCrue(): Boite[] {
  const lignes: Boite[] = []

  for (const mur of MURS) {
    if (!mur.ligneDeCrue) {
      continue
    }
    for (const boite of decouperMur(mur)) {
      const posee = Math.abs(boite.centre[1] - boite.taille[1] / 2) < 0.001
      if (!posee) {
        continue
      }
      const [largeur, , profondeur] = boite.taille
      lignes.push({
        centre: [boite.centre[0], HAUTEUR_DE_LA_LIGNE_DE_CRUE, boite.centre[2]],
        taille: [largeur + 0.006, 0.022, profondeur + 0.006],
      })
    }
  }
  return lignes
}

function boitesDesPlafonds(): Boite[] {
  const plafondDuHall = dalleAvecOuverture(
    HALL,
    PUITS_DE_LUMIERE_DU_HALL,
    HAUTEUR_DU_HALL,
    EPAISSEUR_DES_PLAFONDS,
  )
  const plafondsDesSalles = PLANS_DES_SALLES.flatMap((plan) =>
    dalleAvecOuverture(
      plan.zone,
      puitsAuCentre(plan.zone, COTE_DES_PUITS_DES_SALLES),
      HAUTEUR_DES_SALLES,
      EPAISSEUR_DES_PLAFONDS,
    ),
  )
  return [...plafondDuHall, ...plafondsDesSalles]
}

function boitesDesMarches(): Boite[] {
  const marches: Boite[] = []
  for (let i = 0; i < NOMBRE_DE_MARCHES; i++) {
    const dessus = -(i + 1) * HAUTEUR_D_UNE_MARCHE
    const avant = TERRASSE.z[0] - i * PROFONDEUR_D_UNE_MARCHE
    marches.push({
      centre: [0, (dessus - PROFONDEUR_DU_SOCLE) / 2, avant - PROFONDEUR_D_UNE_MARCHE / 2],
      taille: [TERRASSE.x[1] - TERRASSE.x[0], PROFONDEUR_DU_SOCLE + dessus, PROFONDEUR_D_UNE_MARCHE],
    })
  }
  return marches
}

const LARGEUR_DE_LA_PORTE = 3.6
const HAUTEUR_DE_LA_PORTE = 6.4

function GrandePorte() {
  const demiLargeur = LARGEUR_DE_LA_PORTE / 2
  const cadre = 0.35

  return (
    <group position={GRANDE_PORTE} rotation-y={Math.PI}>
      <mesh position={[0, HAUTEUR_DE_LA_PORTE / 2, 0.02]} material={BRONZE} receiveShadow>
        <boxGeometry args={[LARGEUR_DE_LA_PORTE, HAUTEUR_DE_LA_PORTE, 0.06]} />
      </mesh>
      <mesh position={[0, HAUTEUR_DE_LA_PORTE / 2, 0.055]}>
        <boxGeometry args={[0.012, HAUTEUR_DE_LA_PORTE, 0.01]} />
        <meshBasicMaterial color="#15110d" />
      </mesh>

      {[-0.18, 0.18].map((x) => (
        <mesh key={x} position={[x, 1.25, 0.09]} material={LAITON} castShadow>
          <boxGeometry args={[0.035, 0.9, 0.035]} />
        </mesh>
      ))}

      <mesh position={[-demiLargeur - cadre / 2, (HAUTEUR_DE_LA_PORTE + cadre) / 2, 0.04]} material={PIERRE_BLANCHE} castShadow receiveShadow>
        <boxGeometry args={[cadre, HAUTEUR_DE_LA_PORTE + cadre, 0.1]} />
      </mesh>
      <mesh position={[demiLargeur + cadre / 2, (HAUTEUR_DE_LA_PORTE + cadre) / 2, 0.04]} material={PIERRE_BLANCHE} castShadow receiveShadow>
        <boxGeometry args={[cadre, HAUTEUR_DE_LA_PORTE + cadre, 0.1]} />
      </mesh>
      <mesh position={[0, HAUTEUR_DE_LA_PORTE + cadre / 2, 0.04]} material={PIERRE_BLANCHE} castShadow receiveShadow>
        <boxGeometry args={[LARGEUR_DE_LA_PORTE + cadre * 2, cadre, 0.1]} />
      </mesh>
    </group>
  )
}

function TitreDuHall() {
  return (
    <group position={TITRE_DU_HALL}>
      <Text
        font={POLICE_DES_TITRES}
        fontSize={1.1}
        position={[0, 0.45, 0]}
        color="#3a3834"
        anchorY="middle"
      >
        Tempus Fugit
      </Text>
      <Text
        font={POLICE_DU_TEXTE_MOYENNE}
        fontSize={0.24}
        letterSpacing={0.32}
        position={[0, -0.45, 0]}
        color="#5b5852"
        anchorY="middle"
      >
        {"MUSÉE DES RÉUSSITES DE L'HUMANITÉ  ·  2026 — 2046"}
      </Text>
    </group>
  )
}
