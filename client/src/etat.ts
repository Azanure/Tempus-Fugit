import { create } from 'zustand'
import type { IdentifiantDeJeu } from '../../shared/jeux'
import type { OeuvreVue, Visiteur } from '../../shared/types'

export type Cible =
  | { type: 'oeuvre'; id: string }
  | { type: 'gardien' }
  | { type: 'jeu'; id: IdentifiantDeJeu }
  | { type: 'boutique' }
  | { type: 'plans'; onglet: OngletDesPlans }
  | { type: 'carnet' }
  | { type: 'finDuMusee' }

export type OngletDesPlans = 'musee' | 'monde'

type TirageEnCours = {
  caseTiree: number
  numero: number
}

export type Ecran = 'titre' | 'visite' | 'pause'

export type Teleportation = {
  position: [number, number]
  regard: [number, number]
}

type Etat = {
  visiteur: Visiteur | null
  oeuvres: OeuvreVue[]
  ecran: Ecran
  reglagesOuverts: boolean
  visiteSansVerrou: boolean
  cible: Cible | null
  panneau: Cible | null
  tirage: TirageEnCours | null
  gardienParle: boolean
  teleportation: Teleportation | null

  definirVisiteur: (visiteur: Visiteur) => void
  definirOeuvres: (oeuvres: OeuvreVue[]) => void
  remplacerOeuvre: (oeuvre: OeuvreVue) => void
  definirCible: (cible: Cible | null) => void
  ouvrirPanneau: (panneau: Cible) => void
  fermerPanneau: () => void
  faireTournerLaRoue: (caseTiree: number) => void
  definirGardienParle: (gardienParle: boolean) => void
  demanderTeleportation: (teleportation: Teleportation | null) => void
}

export function memeCible(a: Cible | null, b: Cible | null): boolean {
  if (a === null || b === null) {
    return a === b
  }
  if (a.type === 'oeuvre' && b.type === 'oeuvre') {
    return a.id === b.id
  }
  if (a.type === 'jeu' && b.type === 'jeu') {
    return a.id === b.id
  }
  return a.type === b.type
}

export const useEtat = create<Etat>((set) => ({
  visiteur: null,
  oeuvres: [],
  ecran: 'titre',
  reglagesOuverts: false,
  visiteSansVerrou: false,
  cible: null,
  panneau: null,
  tirage: null,
  gardienParle: false,
  teleportation: null,

  definirVisiteur: (visiteur) => set({ visiteur }),

  definirOeuvres: (oeuvres) =>
    set((etat) => (JSON.stringify(etat.oeuvres) === JSON.stringify(oeuvres) ? etat : { oeuvres })),

  remplacerOeuvre: (oeuvre) =>
    set((etat) => ({
      oeuvres: etat.oeuvres.map((existante) => (existante.id === oeuvre.id ? oeuvre : existante)),
    })),

  definirCible: (cible) =>
    set((etat) => (memeCible(etat.cible, cible) ? etat : { cible })),

  ouvrirPanneau: (panneau) => set({ panneau }),

  fermerPanneau: () => set({ panneau: null }),

  faireTournerLaRoue: (caseTiree) =>
    set((etat) => ({
      tirage: { caseTiree, numero: (etat.tirage?.numero ?? 0) + 1 },
    })),

  definirGardienParle: (gardienParle) => set({ gardienParle }),

  demanderTeleportation: (teleportation) => set({ teleportation }),
}))

const DELAI_DE_GRACE_DE_LA_PAUSE = 300

let instantDeLaPause = 0

export function commencerLaVisite(sansVerrou: boolean) {
  useEtat.setState({
    ecran: 'visite',
    visiteSansVerrou: sansVerrou,
    reglagesOuverts: false,
  })
}

function visiterSansVerrouillerLaSouris() {
  commencerLaVisite(true)
}

export function entrerDansLeMusee() {
  const canvas = document.querySelector('canvas')
  if (!canvas || !canvas.requestPointerLock) {
    visiterSansVerrouillerLaSouris()
    return
  }

  const demande = canvas.requestPointerLock()
  if (demande) {
    demande.catch(visiterSansVerrouillerLaSouris)
  }
}

export function libererLaSouris() {
  if (document.pointerLockElement) {
    document.exitPointerLock()
  }
}

export function mettreEnPause() {
  const { ecran, panneau } = useEtat.getState()
  if (ecran !== 'visite' || panneau) {
    return
  }
  instantDeLaPause = performance.now()
  useEtat.setState({ ecran: 'pause', reglagesOuverts: false })
  libererLaSouris()
}

// Selon le navigateur, l'appui sur Échap qui libère la souris peut arriver juste après
// la mise en pause : il ne doit pas relancer aussitôt la visite.
export function vientDEtreMisEnPause() {
  return performance.now() - instantDeLaPause < DELAI_DE_GRACE_DE_LA_PAUSE
}

export function revenirAuMenuPrincipal() {
  libererLaSouris()
  useEtat.setState({ ecran: 'titre', reglagesOuverts: false })
}

export function ouvrirLesReglages() {
  useEtat.setState({ reglagesOuverts: true })
}

export function fermerLesReglages() {
  useEtat.setState({ reglagesOuverts: false })
}

export function fermerLePanneau() {
  useEtat.getState().fermerPanneau()
  entrerDansLeMusee()
}
