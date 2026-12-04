import { create } from 'zustand'
import {
  type ArticleDeStyle,
  STYLE_PAR_DEFAUT,
  type StyleDuMusee,
  styleInstalle,
} from '../../../../shared/styleDuMusee'
import type { Visiteur } from '../../../../shared/types'
import { useEtat } from '../../etat'

export const DUREE_D_UN_ESSAI = 10_000

type Essai = {
  article: ArticleDeStyle
  fin: number
}

type EtatDeLEssai = {
  essai: Essai | null
  essayer: (article: ArticleDeStyle) => void
  arreterLEssai: () => void
}

let minuterie: number | undefined

export const useEssai = create<EtatDeLEssai>((set) => ({
  essai: null,

  essayer: (article) => {
    window.clearTimeout(minuterie)
    minuterie = window.setTimeout(() => set({ essai: null }), DUREE_D_UN_ESSAI)
    set({ essai: { article, fin: Date.now() + DUREE_D_UN_ESSAI } })
  },

  arreterLEssai: () => {
    window.clearTimeout(minuterie)
    set({ essai: null })
  },
}))

function calculerLeStyle(visiteur: Visiteur | null): StyleDuMusee {
  return visiteur ? styleInstalle(visiteur.styleEquipe ?? []) : STYLE_PAR_DEFAUT
}

export function useStyleInstalle(): StyleDuMusee {
  const visiteur = useEtat((etat) => etat.visiteur)
  return calculerLeStyle(visiteur)
}

type CategorieAChoixUnique = 'lumiere' | 'sol' | 'accent' | 'interface'

// Le choix à montrer dans une catégorie : celui du visiteur, ou l'article qu'il est en train d'essayer.
export function useChoixActif(categorie: CategorieAChoixUnique): string {
  const essai = useEssai((etat) => etat.essai)
  const installe = useEtat((etat) => calculerLeStyle(etat.visiteur)[categorie])
  return essai?.article.categorie === categorie ? essai.article.id : installe
}

export function useEstActif(idArticle: string): boolean {
  const essaye = useEssai((etat) => etat.essai?.article.id === idArticle)
  const installe = useEtat((etat) => etat.visiteur?.styleEquipe?.includes(idArticle) ?? false)
  return essaye || installe
}
