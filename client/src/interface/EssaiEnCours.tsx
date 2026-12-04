import { type CSSProperties, useEffect, useRef, useState } from 'react'
import { DUREE_D_UN_ESSAI, useEssai } from '../monde/style/styleActif'
import type { ArticleDeStyle } from '../../../shared/styleDuMusee'
import type { Commande } from './PanneauBoutique'

type Proprietes = {
  essai: { article: ArticleDeStyle; fin: number }
  billets: number
  erreur: string | null
  enCours: boolean
  commander: (commande: Commande) => Promise<boolean>
}

function useSecondesRestantes(fin: number) {
  const [maintenant, setMaintenant] = useState(Date.now())

  useEffect(() => {
    const intervalle = window.setInterval(() => setMaintenant(Date.now()), 250)
    return () => window.clearInterval(intervalle)
  }, [])

  return Math.max(0, Math.ceil((fin - maintenant) / 1000))
}

// Pendant l'essai, la boutique s'efface pour laisser voir le musée : il ne reste qu'un bandeau.
export function EssaiEnCours({ essai, billets, erreur, enCours, commander }: Proprietes) {
  const { article } = essai
  const arreterLEssai = useEssai((etat) => etat.arreterLEssai)
  const secondes = useSecondesRestantes(essai.fin)
  const boutonGarder = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    boutonGarder.current?.focus()
  }, [])

  async function garder() {
    const achete = await commander({ chemin: `/boutique/${article.id}`, idArticle: article.id })
    if (achete) {
      arreterLEssai()
    }
  }

  const part = (secondes * 1000) / DUREE_D_UN_ESSAI
  const manque = article.prix - billets

  return (
    <div className="boutique-essai" role="dialog" aria-label={`Essai : ${article.nom}`}>
      <div className="boutique-essai-tete">
        <span className={`boutique-apercu apercu-${article.id}`} aria-hidden="true" />
        <div>
          <p className="sur-titre">Essai · encore {secondes} s</p>
          <p className="boutique-essai-nom">{article.nom}</p>
        </div>
      </div>

      <span className="boutique-essai-temps" aria-hidden="true">
        <span style={{ '--part': part } as CSSProperties} />
      </span>

      {erreur && <p className="erreur">{erreur}</p>}
      {!erreur && manque > 0 && (
        <p className="boutique-essai-conseil">
          Il te manque {manque} billet{manque > 1 ? 's' : ''}. Le casino du hall peut t'aider.
        </p>
      )}

      <div className="boutique-essai-actions">
        <button ref={boutonGarder} className="bouton bouton-principal" disabled={enCours} onClick={garder}>
          Le garder · {article.prix} billet{article.prix > 1 ? 's' : ''}
        </button>
        <button className="bouton bouton-discret" onClick={arreterLEssai}>
          Revenir à la boutique
        </button>
      </div>
    </div>
  )
}
