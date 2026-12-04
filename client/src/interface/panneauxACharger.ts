import { lazy } from 'react'

// Les panneaux qu'on n'ouvre pas tout de suite : ils ne retardent pas l'arrivée dans le musée.
// Une fois la page prête, on les télécharge en arrière-plan pour qu'ils s'ouvrent sans attendre.
const IMPORTS = {
  casino: () => import('./PanneauCasino'),
  vingtAns: () => import('./PanneauVingtAns'),
  archive: () => import('./PanneauArchive'),
  avenir: () => import('./PanneauAvenir'),
  boutique: () => import('./PanneauBoutique'),
  plans: () => import('./PanneauDesPlans'),
  carnet: () => import('./PanneauCarnet'),
  finDuMusee: () => import('./FinDuMusee'),
}

export const PanneauCasino = lazy(() => IMPORTS.casino().then((module) => ({ default: module.PanneauCasino })))
export const PanneauVingtAns = lazy(() => IMPORTS.vingtAns().then((module) => ({ default: module.PanneauVingtAns })))
export const PanneauArchive = lazy(() => IMPORTS.archive().then((module) => ({ default: module.PanneauArchive })))
export const PanneauAvenir = lazy(() => IMPORTS.avenir().then((module) => ({ default: module.PanneauAvenir })))
export const PanneauBoutique = lazy(() => IMPORTS.boutique().then((module) => ({ default: module.PanneauBoutique })))
export const PanneauDesPlans = lazy(() => IMPORTS.plans().then((module) => ({ default: module.PanneauDesPlans })))
export const PanneauCarnet = lazy(() => IMPORTS.carnet().then((module) => ({ default: module.PanneauCarnet })))
export const FinDuMusee = lazy(() => IMPORTS.finDuMusee().then((module) => ({ default: module.FinDuMusee })))

const DELAI_AVANT_LE_PRECHARGEMENT = 4000

export function prechargerLesPanneaux() {
  const minuterie = window.setTimeout(() => {
    for (const importer of Object.values(IMPORTS)) {
      importer().catch(() => {})
    }
  }, DELAI_AVANT_LE_PRECHARGEMENT)
  return () => window.clearTimeout(minuterie)
}
