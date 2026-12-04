import { type KeyboardEvent, useRef, useState } from 'react'
import type { OngletDesPlans } from '../etat'
import { CarteDuMonde } from './CarteDuMonde'
import { Panneau } from './Panneau'
import { PlanDuMusee } from './PlanDuMusee'
import './cartes.css'

const ONGLETS: { id: OngletDesPlans; nom: string }[] = [
  { id: 'musee', nom: 'Le musée' },
  { id: 'monde', nom: 'Le monde' },
]

export function PanneauDesPlans({ ongletDeDepart }: { ongletDeDepart: OngletDesPlans }) {
  const [onglet, setOnglet] = useState(ongletDeDepart)
  const refsDesOnglets = useRef<(HTMLButtonElement | null)[]>([])

  function auClavier(evenement: KeyboardEvent<HTMLDivElement>) {
    const position = ONGLETS.findIndex((candidat) => candidat.id === onglet)
    let suivant: number | null = null
    if (evenement.key === 'ArrowRight') {
      suivant = (position + 1) % ONGLETS.length
    } else if (evenement.key === 'ArrowLeft') {
      suivant = (position - 1 + ONGLETS.length) % ONGLETS.length
    } else if (evenement.key === 'Home') {
      suivant = 0
    } else if (evenement.key === 'End') {
      suivant = ONGLETS.length - 1
    }

    if (suivant !== null) {
      evenement.preventDefault()
      setOnglet(ONGLETS[suivant].id)
      refsDesOnglets.current[suivant]?.focus()
    }
  }

  return (
    <Panneau>
      <div className="plans">
        <div className="plans-entete">
          <p className="sur-titre">Se repérer</p>
          <div className="onglets" role="tablist" aria-label="Plans" onKeyDown={auClavier}>
            {ONGLETS.map((candidat, position) => (
              <button
                key={candidat.id}
                ref={(element) => {
                  refsDesOnglets.current[position] = element
                }}
                id={`onglet-${candidat.id}`}
                className="onglet"
                role="tab"
                aria-selected={onglet === candidat.id}
                aria-controls={`contenu-${candidat.id}`}
                tabIndex={onglet === candidat.id ? 0 : -1}
                onClick={() => setOnglet(candidat.id)}
              >
                {candidat.nom}
              </button>
            ))}
          </div>
          <p className="plans-raccourci" aria-hidden="true">
            <kbd>M</kbd> ouvrir ou fermer
          </p>
        </div>

        <div id={`contenu-${onglet}`} role="tabpanel" aria-labelledby={`onglet-${onglet}`}>
          {onglet === 'musee' ? <PlanDuMusee /> : <CarteDuMonde />}
        </div>
      </div>
    </Panneau>
  )
}
