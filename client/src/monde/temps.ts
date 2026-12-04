import { create } from 'zustand'
import { NIVEAU_DE_L_EAU } from './agencement'

// Valeurs qui changent à chaque image : on les lit dans useFrame, sans passer par React.
export const tempsDuMonde = {
  niveauDeLEau: NIVEAU_DE_L_EAU,
  fonteDesGlaciers: 1,
}

export type EtapeDeLaFin = 'aucune' | 'decollage' | 'engloutissement' | 'terminee'

type Fin = {
  etape: EtapeDeLaFin
  debutDuDecollage: number
  definirEtape: (etape: EtapeDeLaFin) => void
}

export const useFin = create<Fin>((set) => ({
  etape: 'aucune',
  debutDuDecollage: 0,
  definirEtape: (etape) =>
    set(etape === 'decollage' ? { etape, debutDuDecollage: performance.now() / 1000 } : { etape }),
}))

export const DUREE_DU_DECOLLAGE = 7
const ACCELERATION_DE_LA_FUSEE = 5

// La dernière fusée continue de monter après le décollage, pendant que la mer engloutit tout.
export function altitudeDeLaFusee(): number {
  const t = performance.now() / 1000 - useFin.getState().debutDuDecollage
  return 0.5 * ACCELERATION_DE_LA_FUSEE * t * t
}

// Quand une invention apparaît, la caméra s'envole vers elle, la regarde sortir de terre
// pendant que la mer monte, puis revient au visiteur.
export const DUREE_DU_VOL = 1.6
export const DUREE_DE_L_OBSERVATION = 4.6
export const DUREE_DE_LA_CINEMATIQUE = DUREE_DU_VOL * 2 + DUREE_DE_L_OBSERVATION

type Cinematique = {
  invention: string | null
  debut: number
  lancer: (invention: string) => void
  terminer: () => void
}

export const useCinematique = create<Cinematique>((set) => ({
  invention: null,
  debut: 0,
  lancer: (invention) => set({ invention, debut: performance.now() / 1000 }),
  terminer: () => set({ invention: null }),
}))

export function tempsDeLaCinematique(): number {
  return performance.now() / 1000 - useCinematique.getState().debut
}

// Pendant le vol aller, l'invention attend encore sous terre et la mer ne bouge pas.
export function cameraEnRoute(invention?: string): boolean {
  const enCours = useCinematique.getState().invention
  if (!enCours || (invention && invention !== enCours)) {
    return false
  }
  return tempsDeLaCinematique() < DUREE_DU_VOL
}
