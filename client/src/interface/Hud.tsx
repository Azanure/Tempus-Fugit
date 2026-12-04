import { type CSSProperties, useEffect, useRef, useState } from 'react'
import { anneeActuelle } from '../../../shared/avenir'
import { motifPorte } from '../../../shared/boutique'
import { trouverJeu } from '../../../shared/jeux'
import { estDebloquee, nomDeLaSalle, prochaineDecouverte } from '../../../shared/progression'
import { type Cible, useEtat } from '../etat'
import { useMouvementsReduits } from '../reglages'
import { ouvrirLeCarnet, ouvrirLesPlans } from './raccourcis'
import './boutique.css'
import './cartes.css'

const DUREE_DU_ROULEMENT = 700
const DUREE_DE_L_ECART = 1800

type Ecart = {
  montant: number
  numero: number
}

function texteDeLAction(cible: Cible, oeuvreCachee: boolean, oeuvreVerrouillee: boolean): string {
  if (cible.type === 'gardien') {
    return 'Parler au gardien'
  }
  if (cible.type === 'jeu') {
    const jeu = trouverJeu(cible.id)!
    return jeu.disponible ? `Jouer · ${jeu.nom}` : `Voir la table · ${jeu.nom}`
  }
  if (oeuvreVerrouillee) {
    return "Regarder l'œuvre à découvrir"
  }
  return oeuvreCachee ? "S'approcher de l'œuvre voilée" : "Lire la fiche"
}

function ralentirALaFin(progression: number): number {
  return 1 - Math.pow(1 - progression, 3)
}

function useNombreQuiRoule(valeur: number): number {
  const mouvementsReduits = useMouvementsReduits()
  const [affiche, setAffiche] = useState(valeur)
  const afficheActuel = useRef(valeur)

  useEffect(() => {
    if (mouvementsReduits) {
      afficheActuel.current = valeur
      setAffiche(valeur)
      return
    }

    const depart = afficheActuel.current
    const debut = performance.now()
    let image = 0

    function avancer(maintenant: number) {
      const progression = Math.min((maintenant - debut) / DUREE_DU_ROULEMENT, 1)
      const nombre = Math.round(depart + (valeur - depart) * ralentirALaFin(progression))
      afficheActuel.current = nombre
      setAffiche(nombre)
      if (progression < 1) {
        image = requestAnimationFrame(avancer)
      }
    }

    image = requestAnimationFrame(avancer)
    return () => cancelAnimationFrame(image)
  }, [valeur, mouvementsReduits])

  return affiche
}

function useEcart(valeur: number): Ecart | null {
  const [ecart, setEcart] = useState<Ecart | null>(null)
  const precedente = useRef(valeur)

  useEffect(() => {
    const montant = valeur - precedente.current
    precedente.current = valeur
    if (montant === 0) {
      return
    }

    setEcart((ancien) => ({ montant, numero: (ancien?.numero ?? 0) + 1 }))
    const minuterie = window.setTimeout(() => setEcart(null), DUREE_DE_L_ECART)
    return () => window.clearTimeout(minuterie)
  }, [valeur])

  return ecart
}

function CompteurDeBillets({ billets, motif }: { billets: number; motif: string | null }) {
  const nombreAffiche = useNombreQuiRoule(billets)
  const ecart = useEcart(billets)

  const classes = ['hud-billets']
  if (motif) {
    classes.push(motif)
  }
  if (ecart) {
    classes.push(ecart.montant > 0 ? 'hud-billets-gain' : 'hud-billets-perte')
  }

  return (
    <div className={classes.join(' ')}>
      <span className="hud-compte">
        <span className="visuellement-cache">
          {billets} billet{billets > 1 ? 's' : ''}
        </span>
        <span aria-hidden="true">
          <span key={ecart?.numero} className="hud-nombre">
            {nombreAffiche}
          </span>
          billet{nombreAffiche > 1 ? 's' : ''}
        </span>

        {ecart && (
          <span
            key={ecart.numero}
            className={ecart.montant > 0 ? 'hud-ecart hud-ecart-gain' : 'hud-ecart hud-ecart-perte'}
            aria-hidden="true"
          >
            {ecart.montant > 0 ? `+${ecart.montant}` : `−${-ecart.montant}`}
          </span>
        )}
      </span>
    </div>
  )
}

export function Hud() {
  const visiteur = useEtat((etat) => etat.visiteur)
  const cible = useEtat((etat) => etat.cible)
  const enVisite = useEtat((etat) => etat.ecran === 'visite' && etat.panneau === null)
  const oeuvres = useEtat((etat) => etat.oeuvres)

  const oeuvreVisee = cible?.type === 'oeuvre' ? oeuvres.find((o) => o.id === cible.id) : undefined
  const nombreDeDecouvertes = visiteur?.activitesReussies.length ?? 0
  const motif = visiteur ? motifPorte(visiteur.ameliorations) : null
  const oeuvreVerrouillee = oeuvreVisee ? !estDebloquee(visiteur, oeuvreVisee.id) : false
  const texteDeLaCible = cible ? texteDeLAction(cible, oeuvreVisee?.cachee ?? false, oeuvreVerrouillee) : ''
  const prochaine = prochaineDecouverte(visiteur)
  const partDecouverte = oeuvres.length > 0 ? nombreDeDecouvertes / oeuvres.length : 0

  return (
    <div className="hud">
      {visiteur && <CompteurDeBillets billets={visiteur.billets} motif={motif} />}

      {oeuvres.length > 0 && (
        <div className="hud-oeuvres">
          <span>
            <strong>{nombreDeDecouvertes}</strong> / {oeuvres.length} découvertes
            {visiteur && <span className="hud-annee"> · Dehors : {anneeActuelle(visiteur)}</span>}
          </span>
          <span className="barre-progression" aria-hidden="true">
            <span className="barre-progression-remplie" style={{ '--part': partDecouverte } as CSSProperties} />
          </span>
          {prochaine && (
            <span className="hud-prochaine">
              Prochaine découverte : {prochaine.annee}, {nomDeLaSalle(prochaine)}
            </span>
          )}
        </div>
      )}

      {enVisite && <div className={cible ? 'hud-viseur hud-viseur-actif' : 'hud-viseur'} />}

      {enVisite && cible && (
        <div key={texteDeLaCible} className="hud-action">
          <kbd>E</kbd> {texteDeLaCible}
        </div>
      )}

      {enVisite && (
        <nav className="hud-reperes" aria-label="Se repérer">
          <button className="hud-repere" onClick={() => ouvrirLesPlans()} aria-keyshortcuts="M">
            Plan <kbd aria-hidden="true">M</kbd>
          </button>
          <button className="hud-repere" onClick={ouvrirLeCarnet} aria-keyshortcuts="C">
            Carnet <kbd aria-hidden="true">C</kbd>
          </button>
        </nav>
      )}
    </div>
  )
}
