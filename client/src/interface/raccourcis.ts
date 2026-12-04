import { useEffect } from 'react'
import { fermerLePanneau, libererLaSouris, type OngletDesPlans, useEtat } from '../etat'

type PanneauDeVisite = 'plans' | 'carnet'

function estUnPanneauDeVisite(type: string | undefined): boolean {
  return type === 'plans' || type === 'carnet'
}

export function ouvrirLesPlans(onglet: OngletDesPlans = 'musee') {
  useEtat.getState().ouvrirPanneau({ type: 'plans', onglet })
  libererLaSouris()
}

export function ouvrirLeCarnet() {
  useEtat.getState().ouvrirPanneau({ type: 'carnet' })
  libererLaSouris()
}

// Le plan et le carnet s'ouvrent pendant la visite, ou l'un à la place de l'autre ; jamais par-dessus une fiche ou un jeu.
function basculer(voulu: PanneauDeVisite) {
  const { ecran, panneau } = useEtat.getState()
  if (ecran !== 'visite') {
    return
  }
  if (panneau?.type === voulu) {
    fermerLePanneau()
    return
  }
  if (panneau && !estUnPanneauDeVisite(panneau.type)) {
    return
  }

  if (voulu === 'plans') {
    ouvrirLesPlans()
  } else {
    ouvrirLeCarnet()
  }
}

function enTrainDEcrire(cible: EventTarget | null): boolean {
  if (!(cible instanceof HTMLElement)) {
    return false
  }
  const champDeTexte = cible instanceof HTMLInputElement && cible.type !== 'range' && cible.type !== 'checkbox'
  return champDeTexte || cible instanceof HTMLTextAreaElement || cible.isContentEditable
}

export function useRaccourcisDeLaVisite() {
  useEffect(() => {
    const appui = (evenement: KeyboardEvent) => {
      if (evenement.repeat || evenement.ctrlKey || evenement.altKey || evenement.metaKey) {
        return
      }
      if (enTrainDEcrire(evenement.target)) {
        return
      }

      const touche = evenement.key.toLowerCase()
      if (touche === 'm') {
        basculer('plans')
      } else if (touche === 'c') {
        basculer('carnet')
      }
    }

    window.addEventListener('keydown', appui)
    return () => window.removeEventListener('keydown', appui)
  }, [])
}
