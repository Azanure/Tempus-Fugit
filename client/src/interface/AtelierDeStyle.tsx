import type { KeyboardEvent } from 'react'
import { type ArticleEnVitrine, vitrine } from '../../../shared/boutique'
import {
  type ArticleDeStyle,
  articlesDeLaCategorie,
  CATEGORIES_DE_STYLE,
  type CategorieDeStyle,
  estInstalle,
  possedeLeStyle,
  trouverCategorie,
} from '../../../shared/styleDuMusee'
import { useEtat } from '../etat'
import { useEssai, useStyleInstalle } from '../monde/style/styleActif'
import type { Commande } from './PanneauBoutique'

export type Onglet = CategorieDeStyle | 'confort'

const ONGLETS: { id: Onglet; nom: string }[] = [
  ...CATEGORIES_DE_STYLE.map((categorie) => ({ id: categorie.id, nom: categorie.nom })),
  { id: 'confort', nom: 'Confort' },
]

type Proprietes = {
  enCours: boolean
  dernierAchat: string | null
  commander: (commande: Commande) => Promise<boolean>
}

function billets(nombre: number) {
  return `${nombre} billet${nombre > 1 ? 's' : ''}`
}

type ProprietesDeLAtelier = Proprietes & {
  onglet: Onglet
  setOnglet: (onglet: Onglet) => void
}

export function AtelierDeStyle({ onglet, setOnglet, enCours, dernierAchat, commander }: ProprietesDeLAtelier) {
  function auClavier(evenement: KeyboardEvent) {
    const sens = { ArrowRight: 1, ArrowLeft: -1 }[evenement.key]
    if (!sens) {
      return
    }
    const position = ONGLETS.findIndex((o) => o.id === onglet)
    const suivant = ONGLETS[(position + sens + ONGLETS.length) % ONGLETS.length]
    setOnglet(suivant.id)
    document.getElementById(`boutique-onglet-${suivant.id}`)?.focus()
  }

  return (
    <div className="panneau-colonne boutique-colonne-vitrine">
      <p className="sur-titre">L'atelier de style</p>

      <div className="boutique-onglets" role="tablist" aria-label="Rayons de la boutique" onKeyDown={auClavier}>
        {ONGLETS.map(({ id, nom }) => (
          <button
            key={id}
            id={`boutique-onglet-${id}`}
            className="boutique-onglet"
            role="tab"
            aria-selected={onglet === id}
            aria-controls="boutique-rayon"
            tabIndex={onglet === id ? 0 : -1}
            onClick={() => setOnglet(id)}
          >
            {nom}
          </button>
        ))}
      </div>

      <div
        key={onglet}
        id="boutique-rayon"
        className="boutique-rayon apparait"
        role="tabpanel"
        aria-labelledby={`boutique-onglet-${onglet}`}
      >
        {onglet === 'confort' ? (
          <RayonConfort enCours={enCours} dernierAchat={dernierAchat} commander={commander} />
        ) : (
          <RayonDeStyle categorie={onglet} enCours={enCours} dernierAchat={dernierAchat} commander={commander} />
        )}
      </div>
    </div>
  )
}

function RayonDeStyle({ categorie, enCours, dernierAchat, commander }: Proprietes & { categorie: CategorieDeStyle }) {
  const cumulable = trouverCategorie(categorie).cumulable

  return (
    <>
      <p className="boutique-consigne">
        {cumulable ? 'Installe-en autant que tu veux.' : 'Un seul à la fois. Tu peux changer quand tu veux.'}
      </p>
      <ul className="boutique-cartes">
        {articlesDeLaCategorie(categorie).map((article) => (
          <CarteDeStyle
            key={article.id}
            article={article}
            enCours={enCours}
            vientDArriver={dernierAchat === article.id}
            commander={commander}
          />
        ))}
      </ul>
    </>
  )
}

type ProprietesDeLaCarte = {
  article: ArticleDeStyle
  enCours: boolean
  vientDArriver: boolean
  commander: (commande: Commande) => Promise<boolean>
}

function CarteDeStyle({ article, enCours, vientDArriver, commander }: ProprietesDeLaCarte) {
  const visiteur = useEtat((etat) => etat.visiteur)
  const ameliorations = visiteur?.ameliorations ?? []
  const style = useStyleInstalle()
  const essayer = useEssai((etat) => etat.essayer)

  const possede = possedeLeStyle(ameliorations, article)
  const installe = estInstalle(style, article)
  const cumulable = trouverCategorie(article.categorie).cumulable

  const classes = ['boutique-carte']
  if (installe) {
    classes.push('boutique-carte-installee')
  }
  if (vientDArriver) {
    classes.push('boutique-carte-arrivee')
  }

  return (
    <li className={classes.join(' ')}>
      <span className={`boutique-apercu apercu-${article.id}`} aria-hidden="true" />
      <p className="boutique-nom">
        {article.nom}
        {!possede && <span className="boutique-prix">{billets(article.prix)}</span>}
      </p>
      <p className="boutique-description">{article.description}</p>

      <div className="boutique-actions">
        {!possede && (
          <>
            <button className="bouton bouton-discret" disabled={enCours} onClick={() => essayer(article)}>
              Essayer
            </button>
            <button
              className="bouton boutique-bouton"
              disabled={enCours}
              onClick={() => commander({ chemin: `/boutique/${article.id}`, idArticle: article.id })}
              aria-label={`Acheter ${article.nom} pour ${billets(article.prix)}`}
            >
              Acheter
            </button>
          </>
        )}

        {possede && !installe && (
          <button
            className="bouton boutique-bouton"
            disabled={enCours}
            onClick={() => commander({ chemin: `/boutique/${article.id}/installer`, idArticle: article.id })}
          >
            Installer
          </button>
        )}

        {installe && <span className="boutique-installe">Installé</span>}

        {installe && cumulable && (
          <button
            className="bouton bouton-discret"
            disabled={enCours}
            onClick={() => commander({ chemin: `/boutique/${article.id}/retirer`, idArticle: '' })}
            aria-label={`Retirer ${article.nom}`}
          >
            Retirer
          </button>
        )}
      </div>
    </li>
  )
}

function texteDuBouton(article: ArticleEnVitrine): string {
  if (article.type === 'definitif' && article.possede) {
    return 'Acquis'
  }
  if (article.type === 'consommable' && article.epuise) {
    return 'Plus rien à dire'
  }
  if (article.type === 'cosmetique' && article.porte) {
    return 'Porté'
  }
  if (article.type === 'cosmetique' && article.possede) {
    return 'Porter'
  }
  return billets(article.prix)
}

function estIndisponible(article: ArticleEnVitrine): boolean {
  if (article.type === 'definitif') {
    return article.possede
  }
  if (article.type === 'consommable') {
    return article.epuise
  }
  return article.porte
}

function RayonConfort({ enCours, dernierAchat, commander }: Proprietes) {
  const visiteur = useEtat((etat) => etat.visiteur)
  const ameliorations = visiteur?.ameliorations ?? []

  return (
    <>
      <p className="boutique-consigne">De quoi marcher moins, chercher mieux, et un billet à ton goût.</p>
      <ul className="boutique-cartes">
        {vitrine(ameliorations).map((article) => (
          <li
            key={article.id}
            className={dernierAchat === article.id ? 'boutique-carte boutique-carte-arrivee' : 'boutique-carte'}
          >
            <span className={`boutique-apercu apercu-${article.id}`} aria-hidden="true" />
            <p className="boutique-nom">{article.nom}</p>
            <p className="boutique-description">{article.description}</p>
            <div className="boutique-actions">
              <button
                className="bouton boutique-bouton"
                disabled={enCours || estIndisponible(article)}
                onClick={() => commander({ chemin: `/boutique/${article.id}`, idArticle: article.id })}
                aria-label={`${article.nom} : ${texteDuBouton(article)}`}
              >
                {texteDuBouton(article)}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}
