import { type KeyboardEvent, useEffect, useRef } from 'react'

// Appelle « avancer » à chaque image avec le temps écoulé en secondes, tant que « active » est vrai.
export function useBoucle(avancer: (secondes: number) => void, active: boolean) {
  const rappel = useRef(avancer)
  rappel.current = avancer

  useEffect(() => {
    if (!active) {
      return
    }
    let image = 0
    let precedent = performance.now()

    function suivante(maintenant: number) {
      const secondes = Math.min((maintenant - precedent) / 1000, 0.1)
      precedent = maintenant
      rappel.current(secondes)
      image = requestAnimationFrame(suivante)
    }

    image = requestAnimationFrame(suivante)
    return () => cancelAnimationFrame(image)
  }, [active])
}

function activeUnElement(evenement: KeyboardEvent): boolean {
  const activation = evenement.key === ' ' || evenement.key === 'Enter'
  const cible = evenement.target as HTMLElement
  return activation && cible.closest('button, a, input, select, textarea') !== null
}

// Les touches du jeu ne font pas défiler la page et n'arrivent pas jusqu'aux déplacements dans le musée.
// Sur un bouton, Espace et Entrée gardent leur rôle habituel (le clic).
export function touchesDuJeu(actions: Record<string, () => void>) {
  return (evenement: KeyboardEvent) => {
    const action = actions[evenement.key]
    if (!action || activeUnElement(evenement)) {
      return
    }
    evenement.preventDefault()
    evenement.stopPropagation()
    if (!evenement.repeat) {
      action()
    }
  }
}

export function useFocusAuDemarrage<Element extends HTMLElement>() {
  const ref = useRef<Element>(null)
  useEffect(() => {
    ref.current?.focus({ preventScroll: true })
  }, [])
  return ref
}
