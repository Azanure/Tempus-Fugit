import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { estDebloquee } from '../../shared/progression'
import { useEtat } from './etat'

// Le serveur ne retient pas les fiches lues : le navigateur s'en souvient, pour chaque code visiteur.
type FichesLues = {
  parVisiteur: Record<string, string[]>
  noter: (code: string, idOeuvre: string) => void
}

const AUCUNE: string[] = []

export const useFichesLues = create<FichesLues>()(
  persist(
    (set) => ({
      parVisiteur: {},
      noter: (code, idOeuvre) =>
        set((etat) => {
          const lues = etat.parVisiteur[code] ?? AUCUNE
          if (lues.includes(idOeuvre)) {
            return etat
          }
          return { parVisiteur: { ...etat.parVisiteur, [code]: [...lues, idOeuvre] } }
        }),
    }),
    { name: 'tempus-fugit-fiches-lues' },
  ),
)

function noterLaFicheOuverte() {
  const { panneau, oeuvres, visiteur } = useEtat.getState()
  if (panneau?.type !== 'oeuvre' || !visiteur) {
    return
  }
  const oeuvre = oeuvres.find((candidate) => candidate.id === panneau.id)
  if (oeuvre && !oeuvre.cachee && estDebloquee(visiteur, oeuvre.id)) {
    useFichesLues.getState().noter(visiteur.code, oeuvre.id)
  }
}

export function suivreLesFichesLues() {
  return useEtat.subscribe(noterLaFicheOuverte)
}

export function useFichesLuesDuVisiteur(): string[] {
  const code = useEtat((etat) => etat.visiteur?.code)
  return useFichesLues((etat) => (code ? (etat.parVisiteur[code] ?? AUCUNE) : AUCUNE))
}
