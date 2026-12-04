import type { ReactNode } from 'react'
import { fermerLePanneau } from '../etat'

type Props = {
  children: ReactNode
  cote?: boolean
}

export function Panneau({ children, cote = false }: Props) {
  return (
    <div className={cote ? 'panneau panneau-cote' : 'panneau'}>
      {children}
      <div className="panneau-actions">
        <button className="bouton bouton-discret bouton-fermer" onClick={fermerLePanneau}>
          Fermer <kbd>Échap</kbd>
        </button>
      </div>
    </div>
  )
}
