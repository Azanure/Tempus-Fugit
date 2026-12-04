import { estDebloquee, rangDeLOeuvre } from '../../../shared/progression'
import type { OeuvreVue, Visiteur } from '../../../shared/types'

export type EtatDeLOeuvre = 'reussie' | 'devoilee' | 'voilee' | 'a-faire' | 'verrouillee'

export const ETATS_DES_OEUVRES: EtatDeLOeuvre[] = ['reussie', 'devoilee', 'a-faire', 'voilee', 'verrouillee']

export const LIBELLES_DES_ETATS: Record<EtatDeLOeuvre, string> = {
  reussie: 'Activité réussie',
  devoilee: 'Dévoilée, activité à faire',
  'a-faire': 'À découvrir maintenant',
  voilee: 'Œuvre voilée',
  verrouillee: 'Pas encore accessible',
}

export function etatDeLOeuvre(oeuvre: OeuvreVue, visiteur: Visiteur | null): EtatDeLOeuvre {
  if (visiteur?.activitesReussies.includes(oeuvre.id)) {
    return 'reussie'
  }
  if (!estDebloquee(visiteur, oeuvre.id)) {
    return 'verrouillee'
  }
  if (oeuvre.cachee) {
    return 'voilee'
  }
  if (visiteur?.oeuvresDevoilees.includes(oeuvre.id)) {
    return 'devoilee'
  }
  return 'a-faire'
}

export function titreDeLOeuvre(oeuvre: OeuvreVue, visiteur: Visiteur | null): string {
  if (!estDebloquee(visiteur, oeuvre.id)) {
    return 'À découvrir'
  }
  return oeuvre.details?.titre ?? 'Œuvre voilée'
}

export function oeuvresDeLaSalle(oeuvres: OeuvreVue[], idSalle: string): OeuvreVue[] {
  return oeuvres
    .filter((oeuvre) => oeuvre.salle === idSalle)
    .sort((a, b) => rangDeLOeuvre(a.id) - rangDeLOeuvre(b.id))
}
