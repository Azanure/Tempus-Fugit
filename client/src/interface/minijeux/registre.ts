import { type ComponentType, lazy, type LazyExoticComponent } from 'react'
import type { Moteur } from '../../../../shared/miniJeux'
import type { PropsDuMiniJeu } from './types'

type ComposantDuMiniJeu = ComponentType<PropsDuMiniJeu<any>>

export type MiniJeuACharger = {
  Composant: LazyExoticComponent<ComposantDuMiniJeu>
  // À appeler dès que la fiche s'ouvre : le jeu est prêt quand on clique sur « Jouer ».
  precharger: () => void
}

// Chaque jeu n'est téléchargé que la première fois qu'on en a besoin.
function charger<Module>(
  importer: () => Promise<Module>,
  choisir: (module: Module) => ComposantDuMiniJeu,
): MiniJeuACharger {
  let telechargement: Promise<{ default: ComposantDuMiniJeu }> | undefined

  function telecharger() {
    if (!telechargement) {
      telechargement = importer()
        .then((module) => ({ default: choisir(module) }))
        .catch((probleme) => {
          // Un échec réseau ne doit pas bloquer le jeu pour toujours : on retentera la prochaine fois.
          telechargement = undefined
          throw probleme
        })
    }
    return telechargement
  }

  return {
    Composant: lazy(telecharger),
    precharger: () => {
      telecharger().catch(() => {})
    },
  }
}

// Un composant par jeu, sous le même nom que dans shared/miniJeux/index.ts.
export const COMPOSANTS_DES_MINI_JEUX: Record<Moteur, MiniJeuACharger> = {
  fronde: charger(() => import('./Fronde'), (module) => module.Fronde),
  tri: charger(() => import('./Tri'), (module) => module.Tri),
  paillasse: charger(() => import('./Paillasse'), (module) => module.Paillasse),
  circuitAuSel: charger(() => import('./CircuitAuSel'), (module) => module.CircuitAuSel),
  moustiquaire: charger(() => import('./Moustiquaire'), (module) => module.Moustiquaire),
  calendrierDesPiqures: charger(() => import('./CalendrierDesPiqures'), (module) => module.CalendrierDesPiqures),
  leconDesLangues: charger(() => import('./LeconDesLangues'), (module) => module.LeconDesLangues),
  coffrage: charger(() => import('./Coffrage'), (module) => module.Coffrage),
  passerelles: charger(() => import('./Passerelles'), (module) => module.Passerelles),
  recolte: charger(() => import('./Recolte'), (module) => module.Recolte),
  negociation: charger(() => import('./Negociation'), (module) => module.Negociation),
  memoire: charger(() => import('./Memoire'), (module) => module.Memoire),
  impression: charger(() => import('./Impression'), (module) => module.Impression),
  aspirateur: charger(() => import('./Aspirateur'), (module) => module.Aspirateur),
  plasma: charger(() => import('./Plasma'), (module) => module.Plasma),
  coda: charger(() => import('./Coda'), (module) => module.Coda),
  lettreFautive: charger(() => import('./LettreFautive'), (module) => module.LettreFautive),
  balayage: charger(() => import('./Balayage'), (module) => module.Balayage),
  jumeau: charger(() => import('./Jumeau'), (module) => module.Jumeau),
  miroirs: charger(() => import('./Miroirs'), (module) => module.Miroirs),
  flottaison: charger(() => import('./Flottaison'), (module) => module.Flottaison),
  horloges: charger(() => import('./Horloges'), (module) => module.Horloges),
  compteARebours: charger(() => import('./CompteARebours'), (module) => module.CompteARebours),
  raies: charger(() => import('./Raies'), (module) => module.Raies),
  croisementDeCoraux: charger(() => import('./CroisementDeCoraux'), (module) => module.CroisementDeCoraux),
  mangroves: charger(() => import('./Mangroves'), (module) => module.Mangroves),
  qubits: charger(() => import('./Qubits'), (module) => module.Qubits),
  encodageAdn: charger(() => import('./EncodageAdn'), (module) => module.EncodageAdn),
  miseALAbri: charger(() => import('./MiseALAbri'), (module) => module.MiseALAbri),
  atterrissage: charger(() => import('./Atterrissage'), (module) => module.Atterrissage),
  vannes: charger(() => import('./Vannes'), (module) => module.Vannes),
  prevision: charger(() => import('./Prevision'), (module) => module.Prevision),
  muraille: charger(() => import('./Muraille'), (module) => module.Muraille),
  dessalement: charger(() => import('./Dessalement'), (module) => module.Dessalement),
  bonjour: charger(() => import('./Bonjour'), (module) => module.Bonjour),
  levitation: charger(() => import('./Levitation'), (module) => module.Levitation),
}
