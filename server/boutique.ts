import { Router } from 'express'
import {
  PREFIXE_DES_INDICES,
  PROMESSE_DU_MUSEE,
  prochainIndice,
  trouverArticle,
  vitrine,
  type Article,
} from '../shared/boutique'
import {
  type ArticleDeStyle,
  estGratuit,
  trouverArticleDeStyle,
  trouverCategorie,
} from '../shared/styleDuMusee'
import type { Visiteur } from '../shared/types'
import { ErreurDeVisite, retrouverOuCreerVisiteur } from './visiteurs'

export const routesBoutique = Router()

function payer(visiteur: Visiteur, article: Article | ArticleDeStyle) {
  if (visiteur.billets < article.prix) {
    const manque = article.prix - visiteur.billets
    throw new ErreurDeVisite(
      `Il te manque ${manque} billet${manque > 1 ? 's' : ''}. Les œuvres et le casino du hall t'en donneront.`,
    )
  }
  visiteur.billets -= article.prix
}

function acheterUnIndice(visiteur: Visiteur, article: Article): string {
  const indice = prochainIndice(visiteur.ameliorations)
  if (!indice) {
    throw new ErreurDeVisite("Je n'ai plus rien à t'apprendre. Le reste, tu l'as déjà vu.")
  }

  payer(visiteur, article)
  visiteur.ameliorations.push(PREFIXE_DES_INDICES + indice.id)
  return `Un indice : ${indice.nom}. ${indice.ou}.`
}

function porterLeMotif(visiteur: Visiteur, article: Article): string {
  if (!visiteur.ameliorations.includes(article.id)) {
    payer(visiteur, article)
  }

  visiteur.ameliorations = visiteur.ameliorations.filter((id) => id !== article.id)
  visiteur.ameliorations.push(article.id)
  return `${article.nom}. Il te va bien.`
}

function acheterPourToujours(visiteur: Visiteur, article: Article): string {
  if (visiteur.ameliorations.includes(article.id)) {
    throw new ErreurDeVisite("Tu l'as déjà. Je ne vends rien deux fois.")
  }

  payer(visiteur, article)
  visiteur.ameliorations.push(article.id)
  return `${article.nom}. C'est à toi, maintenant.`
}

function installer(visiteur: Visiteur, article: ArticleDeStyle) {
  const memeCategorie = (id: string) => trouverArticleDeStyle(id)?.categorie === article.categorie
  const cumulable = trouverCategorie(article.categorie).cumulable

  visiteur.styleEquipe = visiteur.styleEquipe.filter((id) => id !== article.id && (cumulable || !memeCategorie(id)))
  if (!estGratuit(article)) {
    visiteur.styleEquipe.push(article.id)
  }
}

function retirer(visiteur: Visiteur, article: ArticleDeStyle) {
  visiteur.styleEquipe = visiteur.styleEquipe.filter((id) => id !== article.id)
}

function acheterUnStyle(visiteur: Visiteur, article: ArticleDeStyle): string {
  if (estGratuit(article) || visiteur.ameliorations.includes(article.id)) {
    throw new ErreurDeVisite("Tu l'as déjà. Il t'attend dans ton atelier.")
  }

  payer(visiteur, article)
  visiteur.ameliorations.push(article.id)
  installer(visiteur, article)
  return `${article.nom}. Regarde autour de toi.`
}

function choisirUnStyle(visiteur: Visiteur, idArticle: string, installe: boolean): string {
  const article = trouverArticleDeStyle(idArticle)
  if (!article) {
    throw new ErreurDeVisite('Je ne vends pas ça.')
  }
  if (!estGratuit(article) && !visiteur.ameliorations.includes(article.id)) {
    throw new ErreurDeVisite("Il faut d'abord l'acheter. Tu peux l'essayer, si tu veux.")
  }

  if (installe) {
    installer(visiteur, article)
    return `${article.nom}, c'est installé.`
  }
  retirer(visiteur, article)
  return `J'ai rangé : ${article.nom}.`
}

export function vitrineDu(visiteur: Visiteur) {
  return {
    visiteur,
    articles: vitrine(visiteur.ameliorations),
    promesse: PROMESSE_DU_MUSEE,
  }
}

export function acheter(visiteur: Visiteur, idArticle: string): string {
  const articleDeStyle = trouverArticleDeStyle(idArticle)
  if (articleDeStyle) {
    return acheterUnStyle(visiteur, articleDeStyle)
  }

  const article = trouverArticle(idArticle)
  if (!article) {
    throw new ErreurDeVisite('Je ne vends pas ça.')
  }

  if (article.type === 'consommable') {
    return acheterUnIndice(visiteur, article)
  }
  if (article.type === 'cosmetique') {
    return porterLeMotif(visiteur, article)
  }
  return acheterPourToujours(visiteur, article)
}

routesBoutique.get('/boutique', (req, res) => {
  res.json(vitrineDu(retrouverOuCreerVisiteur(req, res)))
})

routesBoutique.post('/boutique/:idArticle/installer', (req, res) => {
  const visiteur = retrouverOuCreerVisiteur(req, res)
  const message = choisirUnStyle(visiteur, req.params.idArticle, true)
  res.json({ visiteur, message })
})

routesBoutique.post('/boutique/:idArticle/retirer', (req, res) => {
  const visiteur = retrouverOuCreerVisiteur(req, res)
  const message = choisirUnStyle(visiteur, req.params.idArticle, false)
  res.json({ visiteur, message })
})

routesBoutique.post('/boutique/:idArticle', (req, res) => {
  const visiteur = retrouverOuCreerVisiteur(req, res)
  const message = acheter(visiteur, req.params.idArticle)
  res.json({ visiteur, message })
})
