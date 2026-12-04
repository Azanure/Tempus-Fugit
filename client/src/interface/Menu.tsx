import { type ButtonHTMLAttributes, type FocusEvent, type KeyboardEvent, useEffect, useRef } from 'react'
import './menus.css'

const ELEMENTS_FOCALISABLES =
  'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'

function garderLeFocusDansLeDialogue(evenement: KeyboardEvent, dialogue: HTMLElement) {
  const focalisables = Array.from(dialogue.querySelectorAll<HTMLElement>(ELEMENTS_FOCALISABLES))
  if (focalisables.length === 0) {
    return
  }

  const premier = focalisables[0]
  const dernier = focalisables[focalisables.length - 1]

  if (evenement.shiftKey && document.activeElement === premier) {
    evenement.preventDefault()
    dernier.focus()
  } else if (!evenement.shiftKey && document.activeElement === dernier) {
    evenement.preventDefault()
    premier.focus()
  }
}

function choixSuivant(touche: string, position: number, nombre: number): number | null {
  if (touche === 'ArrowDown') {
    return (position + 1) % nombre
  }
  if (touche === 'ArrowUp') {
    return (position - 1 + nombre) % nombre
  }
  if (touche === 'Home') {
    return 0
  }
  if (touche === 'End') {
    return nombre - 1
  }
  return null
}

export function useDialogueAuClavier(actif: boolean) {
  const refDialogue = useRef<HTMLDivElement>(null)
  const dernierElementFocalise = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const dialogue = refDialogue.current
    if (!actif || !dialogue) {
      return
    }

    const precedent = dernierElementFocalise.current
    if (precedent && dialogue.contains(precedent)) {
      precedent.focus()
    } else {
      const premierChoixPossible =
        dialogue.querySelector<HTMLElement>('.choix-de-menu:not([aria-disabled="true"])') ??
        dialogue.querySelector<HTMLElement>(ELEMENTS_FOCALISABLES)
      premierChoixPossible?.focus()
    }
  }, [actif])

  function auFocus(evenement: FocusEvent<HTMLDivElement>) {
    dernierElementFocalise.current = evenement.target
  }

  function auClavier(evenement: KeyboardEvent<HTMLDivElement>) {
    const dialogue = refDialogue.current
    if (!dialogue) {
      return
    }

    if (evenement.key === 'Tab') {
      garderLeFocusDansLeDialogue(evenement, dialogue)
      return
    }

    const choix = Array.from(dialogue.querySelectorAll<HTMLElement>('.choix-de-menu'))
    const position = choix.indexOf(evenement.target as HTMLElement)
    if (position === -1) {
      return
    }

    const suivant = choixSuivant(evenement.key, position, choix.length)
    if (suivant !== null) {
      evenement.preventDefault()
      choix[suivant].focus()
    }
  }

  return { refDialogue, auFocus, auClavier }
}

type ProprietesDuChoix = ButtonHTMLAttributes<HTMLButtonElement> & {
  principal?: boolean
  raccourci?: string
}

export function ChoixDeMenu({ principal = false, raccourci, children, ...autres }: ProprietesDuChoix) {
  return (
    <li>
      <button className={principal ? 'choix-de-menu choix-de-menu-principal' : 'choix-de-menu'} {...autres}>
        <span className="choix-libelle">{children}</span>
        {raccourci && (
          <kbd className="choix-raccourci" aria-hidden="true">
            {raccourci}
          </kbd>
        )}
        <span className="choix-fleche" aria-hidden="true">
          →
        </span>
      </button>
    </li>
  )
}

type ProprietesDesCommandes = {
  id?: string
  compactes?: boolean
  cachees?: boolean
}

export function ListeDesCommandes({ id, compactes = false, cachees = false }: ProprietesDesCommandes) {
  return (
    <ul id={id} className={compactes ? 'commandes commandes-compactes' : 'commandes'} hidden={cachees}>
      <li>
        <kbd>Z</kbd>
        <kbd>Q</kbd>
        <kbd>S</kbd>
        <kbd>D</kbd> marcher
      </li>
      <li>Souris : regarder</li>
      <li>
        <kbd>Maj</kbd> courir
      </li>
      <li>
        <kbd>Espace</kbd> sauter
      </li>
      <li>
        <kbd>E</kbd> interagir
      </li>
      <li>
        <kbd>M</kbd> plan et carte du monde
      </li>
      <li>
        <kbd>C</kbd> carnet de visite
      </li>
      <li>
        <kbd>Échap</kbd> pause
      </li>
    </ul>
  )
}
