import { useSyncExternalStore } from 'react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const CHAMP_DE_VISION = { minimum: 50, maximum: 110, parDefaut: 70 }
export const SENSIBILITE = { minimum: 0.2, maximum: 3, parDefaut: 1 }
export const VOLUME_DE_L_AMBIANCE_PAR_DEFAUT = 0.5

export type TailleDuTexte = 'normale' | 'grande' | 'tres-grande'

export const TAILLES_DU_TEXTE: { valeur: TailleDuTexte; libelle: string }[] = [
  { valeur: 'normale', libelle: 'Normale' },
  { valeur: 'grande', libelle: 'Grande' },
  { valeur: 'tres-grande', libelle: 'Très grande' },
]

type Reglages = {
  champDeVision: number
  sensibilite: number
  tailleDuTexte: TailleDuTexte
  contrasteEleve: boolean
  reduireLesMouvements: boolean
  volumeDeLAmbiance: number

  definirChampDeVision: (champDeVision: number) => void
  definirSensibilite: (sensibilite: number) => void
  definirTailleDuTexte: (tailleDuTexte: TailleDuTexte) => void
  definirContrasteEleve: (contrasteEleve: boolean) => void
  definirReduireLesMouvements: (reduireLesMouvements: boolean) => void
  definirVolumeDeLAmbiance: (volumeDeLAmbiance: number) => void
}

export const useReglages = create<Reglages>()(
  persist(
    (set) => ({
      champDeVision: CHAMP_DE_VISION.parDefaut,
      sensibilite: SENSIBILITE.parDefaut,
      tailleDuTexte: 'normale',
      contrasteEleve: false,
      reduireLesMouvements: false,
      volumeDeLAmbiance: VOLUME_DE_L_AMBIANCE_PAR_DEFAUT,

      definirChampDeVision: (champDeVision) => set({ champDeVision }),
      definirSensibilite: (sensibilite) => set({ sensibilite }),
      definirTailleDuTexte: (tailleDuTexte) => set({ tailleDuTexte }),
      definirContrasteEleve: (contrasteEleve) => set({ contrasteEleve }),
      definirReduireLesMouvements: (reduireLesMouvements) => set({ reduireLesMouvements }),
      definirVolumeDeLAmbiance: (volumeDeLAmbiance) => set({ volumeDeLAmbiance }),
    }),
    { name: 'tempus-fugit-reglages' },
  ),
)

const requeteMouvementsReduits = window.matchMedia('(prefers-reduced-motion: reduce)')

function suivreLeSysteme(prevenir: () => void) {
  requeteMouvementsReduits.addEventListener('change', prevenir)
  return () => requeteMouvementsReduits.removeEventListener('change', prevenir)
}

function leSystemeDemandeMoinsDeMouvements() {
  return requeteMouvementsReduits.matches
}

// Pour la scène 3D, qui lit les réglages à chaque image sans passer par React.
export function mouvementsReduits() {
  return useReglages.getState().reduireLesMouvements || leSystemeDemandeMoinsDeMouvements()
}

export function useMouvementsReduits() {
  const reglage = useReglages((reglages) => reglages.reduireLesMouvements)
  const systeme = useSyncExternalStore(suivreLeSysteme, leSystemeDemandeMoinsDeMouvements)
  return reglage || systeme
}

function appliquerALaPage() {
  const { tailleDuTexte, contrasteEleve, reduireLesMouvements } = useReglages.getState()
  const classes = document.documentElement.classList

  classes.toggle('texte-grand', tailleDuTexte === 'grande')
  classes.toggle('texte-tres-grand', tailleDuTexte === 'tres-grande')
  classes.toggle('contraste-eleve', contrasteEleve)
  classes.toggle('mouvements-reduits', reduireLesMouvements || requeteMouvementsReduits.matches)
}

appliquerALaPage()
useReglages.subscribe(appliquerALaPage)
requeteMouvementsReduits.addEventListener('change', appliquerALaPage)
