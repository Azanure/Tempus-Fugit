import { MeshDistortMaterial } from '@react-three/drei'
import type { JSX } from 'react'
import type { FormeOeuvre } from '../../../shared/types'
import * as Bascule from './formes/FormesDeLaBascule'
import * as Montee from './formes/FormesDeLaMontee'
import * as Depart from './formes/FormesDuDepart'
import * as Sursaut from './formes/FormesDuSursaut'

const FORMES: Record<FormeOeuvre, () => JSX.Element> = {
  capsuleLunaire: Sursaut.CapsuleLunaire,
  laboratoire: Sursaut.Laboratoire,
  batterie: Sursaut.Batterie,
  moustique: Sursaut.Moustique,
  seringue: Sursaut.Seringue,
  tuteur: Sursaut.Tuteur,
  beton: Sursaut.Beton,
  organe: Sursaut.Organe,
  captureCarbone: Sursaut.CaptureCarbone,

  fusion: Bascule.Fusion,
  cachalot: Bascule.Cachalot,
  helice: Bascule.Helice,
  cerveau: Bascule.Cerveau,
  barrage: Bascule.Barrage,
  meteo: Bascule.Meteo,
  arbres: Bascule.Arbres,
  dessalement: Bascule.Dessalement,
  traducteur: Bascule.Traducteur,

  levitation: Montee.Levitation,
  corail: Montee.Corail,
  mangrove: Montee.Mangrove,
  quantique: Montee.Quantique,
  goutte: Montee.Goutte,
  graines: Montee.Graines,
  mars: Montee.Mars,
  globe: Montee.Globe,
  satelliteSolaire: Montee.SatelliteSolaire,

  maisonAmphibie: Depart.MaisonAmphibie,
  traite: Depart.Traite,
  cellule: Depart.Cellule,
  fusee: Depart.Fusee,
  exoplanete: Depart.Exoplanete,
  cite: Depart.CiteFlottante,
  algues: Depart.Algues,
  pacte: Depart.Pacte,
  archive: Depart.Archive,
}

export function FormeDeLOeuvre({ forme }: { forme: FormeOeuvre }) {
  const Forme = FORMES[forme]
  return <Forme />
}

export function FormeVoilee() {
  return (
    <mesh castShadow>
      <sphereGeometry args={[0.55, 64, 64]} />
      <MeshDistortMaterial color="#f4f2ed" distort={0.3} speed={1.2} roughness={0.85} />
    </mesh>
  )
}
