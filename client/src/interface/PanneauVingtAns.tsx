import { type CSSProperties, useEffect, useRef, useState } from 'react'
import { trouverJeu } from '../../../shared/jeux'
import { MISE_MAXIMUM, MISE_MINIMUM } from '../../../shared/regles'
import type { OeuvreVue } from '../../../shared/types'
import {
  ANNEE_D_ARRIVEE,
  ANNEE_DE_DEPART,
  ARRET_DE_LA_BANQUE,
  TROP_TARD,
  aDepasse,
  anneeDeLaMain,
  estUnAs,
  estVingtAnsPile,
  friseDesAnnees,
  phraseCourte,
} from '../../../shared/vingtAns'
import type { Carte, Conseil, ReponseConseil, ReponseVingtAns, VueDeLaPartie } from '../../../shared/vingtAns'
import { appeler } from '../api'
import { useEtat } from '../etat'
import { Carte as CarteDeJeu } from './Carte'
import {
  EclatDeGain,
  type HumeurDArchive,
  type MouvementDesJetons,
  OeilDArchive,
  PileDeJetons,
  pauseDramatique,
} from './ElementsDuCasino'
import { Panneau } from './Panneau'
import './vingtAns.css'

const ANNEE_AU_BOUT_DE_LA_FRISE = ANNEE_D_ARRIVEE + 5
const ANNEES_PROCHES_DE_LA_LIMITE = 3
const GRADUATIONS = [2026, 2031, 2036, 2041, 2046]

function pluriel(nombre: number, mot: string): string {
  return `${nombre} ${mot}${Math.abs(nombre) > 1 ? 's' : ''}`
}

function pourcentage(probabilite: number): string {
  return `${Math.round(probabilite * 100)} %`
}

function billetsEnMoyenne(esperance: number): string {
  const texte = esperance.toLocaleString('fr-FR', {
    maximumFractionDigits: 1,
    minimumFractionDigits: 1,
    signDisplay: 'exceptZero',
  })
  return `${texte} billet${Math.abs(esperance) >= 2 ? 's' : ''}`
}

function texteDeLaFrise(main: Carte[], carteCachee: boolean): string {
  const annees = friseDesAnnees(main).map(String)
  if (carteCachee) {
    annees.push('?')
  }
  return annees.join(' → ')
}

function titreDeLaCarte(carte: Carte, oeuvre: OeuvreVue | undefined): string {
  if (!oeuvre || !oeuvre.details) {
    return oeuvre?.cachee ? 'Invention voilée' : 'Invention à découvrir'
  }
  return oeuvre.details.titre
}

function cleDeLaManche(partie: VueDeLaPartie): string {
  return `${partie.mainDuVisiteur[0]?.id}-${partie.mainDeLaBanque[0]?.id}`
}

type Bilan = 'gagne' | 'egalite' | 'perdu'

function bilanDeLaManche(partie: VueDeLaPartie): Bilan {
  if (partie.billetsRendus > partie.mise) {
    return 'gagne'
  }
  if (partie.billetsRendus === partie.mise) {
    return 'egalite'
  }
  return 'perdu'
}

const PRESENTATION_DU_BILAN: Record<Bilan, { symbole: string; mot: string; classe: string }> = {
  gagne: { symbole: '✓', mot: 'Gagné', classe: 'gagne' },
  egalite: { symbole: '=', mot: 'Égalité', classe: 'texte' },
  perdu: { symbole: '✗', mot: 'Perdu', classe: 'perdu' },
}

function messageDeFin(partie: VueDeLaPartie): string {
  const anneeDuVisiteur = anneeDeLaMain(partie.mainDuVisiteur)
  const anneeDeLaBanque = anneeDeLaMain(partie.mainDeLaBanque)
  const rendus = pluriel(partie.billetsRendus, 'billet')

  switch (partie.issue) {
    case 'trop-tard':
      return `${TROP_TARD} Tu arrives en ${anneeDuVisiteur}, ARCHIVE garde ta mise.`
    case 'vingt-ans-pile':
      return `${ANNEE_D_ARRIVEE} pile, en deux inventions ! La banque te rend ${rendus}.`
    case 'gagne':
      if (aDepasse(partie.mainDeLaBanque)) {
        return `ARCHIVE arrive en ${anneeDeLaBanque} : trop tard pour elle, la mer est arrivée. Tu récupères ${rendus}.`
      }
      return `Tu arrives en ${anneeDuVisiteur}, ARCHIVE en ${anneeDeLaBanque}. Tu récupères ${rendus}.`
    case 'egalite':
      if (estVingtAnsPile(partie.mainDeLaBanque)) {
        return `${ANNEE_D_ARRIVEE} pile des deux côtés : égalité, ta mise t'est rendue.`
      }
      return `Égalité en ${anneeDuVisiteur} : ta mise t'est rendue.`
    case 'perdu':
      if (estVingtAnsPile(partie.mainDeLaBanque)) {
        return `ARCHIVE atteint ${ANNEE_D_ARRIVEE} pile avec deux inventions : la banque garde ta mise.`
      }
      return `ARCHIVE arrive en ${anneeDeLaBanque}, toi en ${anneeDuVisiteur} : la banque garde ta mise.`
    default:
      return ''
  }
}

function humeurDArchive(partie: VueDeLaPartie | null, calcule: boolean): HumeurDArchive {
  if (calcule) {
    return 'calcule'
  }
  if (!partie || partie.enCours || !partie.issue) {
    return 'attentive'
  }
  const bilan = bilanDeLaManche(partie)
  if (bilan === 'gagne') {
    return 'vexee'
  }
  if (bilan === 'perdu') {
    return 'satisfaite'
  }
  return 'attentive'
}

function etatDArchive(humeur: HumeurDArchive): string {
  switch (humeur) {
    case 'calcule':
      return 'calcule…'
    case 'satisfaite':
      return 'ramasse la mise'
    case 'vexee':
      return 'paie la banque'
    default:
      return `tient la banque · tire jusqu'à ${ANNEE_DE_DEPART + ARRET_DE_LA_BANQUE}`
  }
}

// La première donne alterne les cartes (toi, ARCHIVE, toi, ARCHIVE) ; les suivantes arrivent l'une après l'autre.
function rangDeDistribution(position: number, estLaBanque: boolean): number {
  if (position < 2) {
    return position * 2 + (estLaBanque ? 1 : 0)
  }
  if (estLaBanque) {
    return Math.min(position, 5)
  }
  return 0
}

function RectoInvention({ carte }: { carte: Carte }) {
  const oeuvre = useEtat((etat) => etat.oeuvres.find((candidate) => candidate.id === carte.id))
  const voilee = !oeuvre || oeuvre.cachee || !oeuvre.details
  const titre = titreDeLaCarte(carte, oeuvre)
  const coin = estUnAs(carte) ? '+1/11' : `+${carte.valeur}`
  const avance = estUnAs(carte) ? '+1 ou +11 ans' : `+${carte.valeur} ans`

  return (
    <div className={'vingt-ans-recto' + (voilee ? ' vingt-ans-recto-voile' : '')}>
      <span className="vingt-ans-coin" aria-hidden="true">
        {coin}
      </span>
      <span className="vingt-ans-recto-annee">{carte.annee}</span>
      <span className="vingt-ans-recto-titre">{titre}</span>
      <span className="vingt-ans-recto-valeur">{avance}</span>
      <span className="vingt-ans-coin vingt-ans-coin-bas" aria-hidden="true">
        {coin}
      </span>
    </div>
  )
}

type PropsMain = {
  nom: string
  main: Carte[]
  carteCachee: boolean
  estLaBanque: boolean
  cle: string
  ternie: boolean
  gagnante: boolean
}

function Main({ nom, main, carteCachee, estLaBanque, cle, ternie, gagnante }: PropsMain) {
  const nombreDeCartes = main.length + (carteCachee ? 1 : 0)
  const classes = ['vingt-ans-cartes']
  if (nombreDeCartes >= 5) {
    classes.push('vingt-ans-cartes-serrees')
  }
  if (nombreDeCartes >= 7) {
    classes.push('vingt-ans-cartes-tres-serrees')
  }

  return (
    <section className={'vingt-ans-main' + (estLaBanque ? ' vingt-ans-main-banque' : ' vingt-ans-main-visiteur')}>
      {!estLaBanque && (
        <p className="vingt-ans-frise-texte">
          <span className="tapis-legende">{nom}</span> {texteDeLaFrise(main, carteCachee)}
        </p>
      )}
      <ul className={classes.join(' ')} aria-label={`Les cartes de ${nom}`}>
        {main.map((carte, position) => (
          <li key={`${cle}-${position}`}>
            <CarteDeJeu
              recto={<RectoInvention carte={carte} />}
              rang={rangDeDistribution(position, estLaBanque)}
              ternie={ternie}
              gagnante={gagnante}
            />
          </li>
        ))}
        {carteCachee && (
          <li key={`${cle}-${main.length}`}>
            <CarteDeJeu
              recto={null}
              montreLeVerso
              rang={rangDeDistribution(main.length, estLaBanque)}
              texteDuVerso="Carte cachée d'ARCHIVE"
            />
          </li>
        )}
        {nombreDeCartes === 0 && (
          <li className="vingt-ans-emplacement" aria-hidden="true">
            <span />
            <span />
          </li>
        )}
      </ul>
    </section>
  )
}

function positionSurLaFrise(annee: number): number {
  const part = (annee - ANNEE_DE_DEPART) / (ANNEE_AU_BOUT_DE_LA_FRISE - ANNEE_DE_DEPART)
  return Math.max(0, Math.min(1, part)) * 100
}

function precisionDuRepere(annee: number): string {
  if (annee > ANNEE_D_ARRIVEE) {
    return ' · trop tard'
  }
  if (annee === ANNEE_D_ARRIVEE) {
    return ' · à la limite'
  }
  if (annee >= ANNEE_D_ARRIVEE - ANNEES_PROCHES_DE_LA_LIMITE) {
    return ' · tout près'
  }
  return ''
}

function classeDuRepere(annee: number): string {
  if (annee > ANNEE_D_ARRIVEE) {
    return ' frise-repere-depasse'
  }
  if (annee >= ANNEE_D_ARRIVEE - ANNEES_PROCHES_DE_LA_LIMITE) {
    return ' frise-repere-proche'
  }
  return ''
}

function Frise({ partie }: { partie: VueDeLaPartie | null }) {
  const mainDuVisiteur = partie?.mainDuVisiteur ?? []
  const mainDeLaBanque = partie?.mainDeLaBanque ?? []
  const anneeDuVisiteur = anneeDeLaMain(mainDuVisiteur)
  const anneeDeLaBanque = anneeDeLaMain(mainDeLaBanque)
  const jalons = friseDesAnnees(mainDuVisiteur).slice(1, -1)
  const banqueIncomplete = partie?.carteCacheeDeLaBanque ?? false
  const visiteurProche = anneeDuVisiteur >= ANNEE_D_ARRIVEE - ANNEES_PROCHES_DE_LA_LIMITE

  const style = {
    '--avancee-visiteur': `${positionSurLaFrise(anneeDuVisiteur)}%`,
    '--avancee-banque': `${positionSurLaFrise(anneeDeLaBanque)}%`,
    '--limite': `${positionSurLaFrise(ANNEE_D_ARRIVEE)}%`,
  } as CSSProperties

  return (
    <div className={'frise' + (visiteurProche ? ' frise-visiteur-proche' : '')} style={style} aria-hidden="true">
      {partie && (
        <span
          className={
            'frise-repere frise-repere-banque' + (anneeDeLaBanque > ANNEE_D_ARRIVEE ? ' frise-repere-depasse' : '')
          }
        >
          ARCHIVE · {anneeDeLaBanque}
          {banqueIncomplete ? ' + ?' : precisionDuRepere(anneeDeLaBanque)}
        </span>
      )}

      <div className="frise-piste">
        <span className="frise-mer" />
        <span className="frise-remplissage frise-remplissage-banque" />
        <span className="frise-remplissage frise-remplissage-visiteur" />
        {jalons.map((annee, position) => (
          <span
            key={position}
            className="frise-jalon"
            style={{ left: `${positionSurLaFrise(annee)}%` } as CSSProperties}
          />
        ))}
      </div>

      <div className="frise-graduations">
        {GRADUATIONS.map((annee) => (
          <span
            key={annee}
            className={annee === ANNEE_D_ARRIVEE ? 'frise-graduation frise-graduation-limite' : 'frise-graduation'}
            style={{ left: `${positionSurLaFrise(annee)}%` } as CSSProperties}
          >
            {annee}
          </span>
        ))}
        <span className="frise-graduation frise-graduation-mer" style={{ left: '91%' }}>
          la mer
        </span>
      </div>

      {partie && (
        <span className={'frise-repere frise-repere-visiteur' + classeDuRepere(anneeDuVisiteur)}>
          Toi · {anneeDuVisiteur}
          {precisionDuRepere(anneeDuVisiteur)}
        </span>
      )}
    </div>
  )
}

function VagueQuiMonte() {
  return (
    <svg className="vingt-ans-vague" viewBox="0 0 400 100" preserveAspectRatio="none" aria-hidden="true">
      <path className="vingt-ans-vague-eau" d="M0 12 Q50 -4 100 12 T200 12 T300 12 T400 12 V100 H0 Z" />
      <path className="vingt-ans-vague-crete" d="M0 12 Q50 -4 100 12 T200 12 T300 12 T400 12" />
    </svg>
  )
}

function Sabot({ cartes }: { cartes: number | null }) {
  return (
    <div className="vingt-ans-sabot">
      <div className="vingt-ans-sabot-paquet" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <span className="pile-de-jetons-legende">{cartes === null ? 'Le paquet' : `Paquet · ${cartes}`}</span>
    </div>
  )
}

function Pot({ partie }: { partie: VueDeLaPartie }) {
  if (partie.enCours || !partie.issue) {
    return <PileDeJetons nombre={partie.mise} legende={`Mise · ${partie.mise}`} />
  }

  const bilan = bilanDeLaManche(partie)
  let mouvement: MouvementDesJetons = 'vers-joueur'
  let legende = `+${partie.billetsRendus}`
  if (bilan === 'perdu') {
    mouvement = 'vers-banque'
    legende = 'Pour ARCHIVE'
  } else if (bilan === 'egalite') {
    legende = 'Mise rendue'
  }

  return (
    <div className="vingt-ans-pot-final">
      <PileDeJetons nombre={partie.mise} legende={legende} mouvement={mouvement} />
      {bilan === 'gagne' && (
        <div className="vingt-ans-gain">
          <PileDeJetons nombre={partie.billetsRendus} couleur="laiton" />
        </div>
      )}
    </div>
  )
}

function EtiquetteDeLInvention({ carte }: { carte: Carte }) {
  const oeuvre = useEtat((etat) => etat.oeuvres.find((candidate) => candidate.id === carte.id))
  const details = oeuvre && !oeuvre.cachee ? oeuvre.details : null

  return (
    <p className="vingt-ans-etiquette" key={carte.id}>
      <span className="vingt-ans-etiquette-annee">{carte.annee}</span>{' '}
      {details ? (
        <span>
          <strong>{details.titre}.</strong> {phraseCourte(details.resume)}
        </span>
      ) : (
        <span>
          {oeuvre?.cachee ? (
            <>
              <em>Invention voilée.</em> Dévoile-la dans le musée pour lire sa fiche.
            </>
          ) : (
            <>
              <em>Invention à découvrir.</em> Avance dans le musée pour la rencontrer.
            </>
          )}
        </span>
      )}
      {estUnAs(carte) && <span> Une percée qui fait gagner une décennie.</span>}
    </p>
  )
}

function CeQueTuAsAppris({ partie }: { partie: VueDeLaPartie }) {
  const oeuvres = useEtat((etat) => etat.oeuvres)
  const cartes = [...partie.mainDuVisiteur, ...partie.mainDeLaBanque].sort((a, b) => a.annee - b.annee)

  const inventions = cartes.map((carte) => {
    const oeuvre = oeuvres.find((candidate) => candidate.id === carte.id)
    return `${carte.annee} ${titreDeLaCarte(carte, oeuvre)}`
  })

  return (
    <p className="texte vingt-ans-appris">
      <strong>Ce que tu as appris :</strong> {inventions.join(' → ')}.
    </p>
  )
}

function JaugeDeProbabilite({ probabilite, position }: { probabilite: number; position: number }) {
  return (
    <span className="jauge-du-casino vingt-ans-jauge" aria-hidden="true">
      <span
        className="jauge-du-casino-remplissage"
        style={{ width: `${probabilite * 100}%`, '--position': position } as CSSProperties}
      />
    </span>
  )
}

function AvisDArchive({ conseil, partie }: { conseil: Conseil; partie: VueDeLaPartie }) {
  const carteVisible = partie.mainDeLaBanque[0]
  const anneeVisible = anneeDeLaMain([carteVisible])

  return (
    <div className="vingt-ans-conseil" role="status">
      <div className="vingt-ans-conseil-ligne">
        <p>
          Si tu tires : <strong>{pourcentage(conseil.chancesDeNePasDepasser)}</strong> de chances de ne pas dépasser{' '}
          {ANNEE_D_ARRIVEE}.
        </p>
        <JaugeDeProbabilite probabilite={conseil.chancesDeNePasDepasser} position={0} />
      </div>
      <div className="vingt-ans-conseil-ligne">
        <p>
          ARCHIVE montre {anneeVisible} et tire jusqu'à {ANNEE_DE_DEPART + ARRET_DE_LA_BANQUE} :{' '}
          <strong>{pourcentage(conseil.chancesQueLaBanqueDepasse)}</strong> de chances qu'elle dépasse{' '}
          {ANNEE_D_ARRIVEE}.
        </p>
        <JaugeDeProbabilite probabilite={conseil.chancesQueLaBanqueDepasse} position={1} />
      </div>
      <p>
        En moyenne, avec ta mise de {pluriel(partie.mise, 'billet')} : rester{' '}
        {billetsEnMoyenne(conseil.esperanceSiTuRestes)}, tirer {billetsEnMoyenne(conseil.esperanceSiTuTires)}.
      </p>
      <p className="vingt-ans-recommandation">
        ARCHIVE recommande : <strong>{conseil.recommandation === 'tirer' ? 'Tirer' : 'Rester'}</strong>.{' '}
        {conseil.explication}
      </p>
      <p className="remarque">
        Calcul exact sur les {conseil.cartesInconnues} cartes que tu ne vois pas : le paquet et la carte cachée.
      </p>
    </div>
  )
}

function ResultatDeLaManche({ partie }: { partie: VueDeLaPartie }) {
  const bilan = PRESENTATION_DU_BILAN[bilanDeLaManche(partie)]
  const cartesTireesParLaBanque = Math.max(0, partie.mainDeLaBanque.length - 2)
  const pause = Math.min(0.95, 0.55 + cartesTireesParLaBanque * 0.16)

  return (
    <div
      className={`resultat-de-manche ${bilan.classe}`}
      style={{ '--pause-avant-resultat': `${pause}s` } as CSSProperties}
    >
      <span className="resultat-de-manche-symbole" aria-hidden="true">
        {bilan.symbole}
      </span>
      <p>
        <strong>{bilan.mot}.</strong> {messageDeFin(partie)}
      </p>
    </div>
  )
}

export function PanneauVingtAns() {
  const jeu = trouverJeu('vingtAns')!
  const visiteur = useEtat((etat) => etat.visiteur)

  const [partie, setPartie] = useState<VueDeLaPartie | null>(null)
  const [conseil, setConseil] = useState<Conseil | null>(null)
  const [mise, setMise] = useState(MISE_MINIMUM)
  const [erreur, setErreur] = useState<string | null>(null)
  const [archiveCalcule, setArchiveCalcule] = useState(false)
  const requeteEnCours = useRef(false)

  const billets = visiteur?.billets ?? 0
  const miseMaximum = Math.max(MISE_MINIMUM, Math.min(MISE_MAXIMUM, billets))
  const miseJouable = Math.min(mise, miseMaximum)
  const enCours = partie?.enCours ?? false

  async function envoyer(chemin: string, methode: string, corps?: unknown, pause = 0) {
    if (requeteEnCours.current) {
      return
    }
    requeteEnCours.current = true
    setErreur(null)
    setArchiveCalcule(pause > 0)
    try {
      const [reponse] = await Promise.all([
        appeler<ReponseVingtAns>(chemin, methode, corps),
        pauseDramatique(pause),
      ])
      setPartie(reponse.partie)
      setConseil(null)
      useEtat.getState().definirVisiteur(reponse.visiteur)
    } catch (probleme) {
      setErreur((probleme as Error).message)
    } finally {
      requeteEnCours.current = false
      setArchiveCalcule(false)
    }
  }

  async function demanderConseil() {
    if (requeteEnCours.current) {
      return
    }
    requeteEnCours.current = true
    setErreur(null)
    setArchiveCalcule(true)
    try {
      const [reponse] = await Promise.all([appeler<ReponseConseil>('/vingt-ans/conseil'), pauseDramatique(500)])
      setConseil(reponse.conseil)
      useEtat.getState().definirVisiteur(reponse.visiteur)
    } catch (probleme) {
      setErreur((probleme as Error).message)
    } finally {
      requeteEnCours.current = false
      setArchiveCalcule(false)
    }
  }

  function donner() {
    envoyer('/vingt-ans/donne', 'POST', { mise: miseJouable })
  }

  function tirer() {
    envoyer('/vingt-ans/tirer', 'POST')
  }

  function rester() {
    envoyer('/vingt-ans/rester', 'POST', undefined, 450)
  }

  function changerLaMise(ecart: number) {
    setMise(Math.max(MISE_MINIMUM, Math.min(miseMaximum, miseJouable + ecart)))
  }

  useEffect(() => {
    envoyer('/vingt-ans/etat', 'GET')
  }, [])

  useEffect(() => {
    const appui = (evenement: KeyboardEvent) => {
      if (evenement.repeat || evenement.ctrlKey || evenement.metaKey || evenement.altKey) {
        return
      }
      const touche = evenement.key.toLowerCase()

      if (enCours && touche === 't') {
        tirer()
      } else if (enCours && touche === 'r') {
        rester()
      } else if (enCours && touche === 'c') {
        demanderConseil()
      } else if (!enCours && touche === '+') {
        evenement.preventDefault()
        changerLaMise(1)
      } else if (!enCours && touche === '-') {
        evenement.preventDefault()
        changerLaMise(-1)
      }
    }
    window.addEventListener('keydown', appui)
    return () => window.removeEventListener('keydown', appui)
  })

  const humeur = humeurDArchive(partie, archiveCalcule)
  const cle = partie ? cleDeLaManche(partie) : 'aucune'
  const terminee = partie !== null && !enCours && partie.issue !== null
  const bilan = terminee ? bilanDeLaManche(partie) : null
  const derniereCarte = partie?.mainDuVisiteur[partie.mainDuVisiteur.length - 1]

  return (
    <Panneau>
      <div className="vingt-ans">
        <div className="vingt-ans-entete">
          <p className="sur-titre">{partie ? jeu.nom : 'Casino'} · ARCHIVE tient la banque</p>
          {!partie && <h2>{jeu.nom}</h2>}
          <details className="panneau-repli vingt-ans-regles" open={!partie}>
            <summary>Les règles</summary>
            <p className="texte">
              Pars de {ANNEE_DE_DEPART} et approche-toi de {ANNEE_D_ARRIVEE} sans le dépasser. Chaque invention te
              fait avancer de 1 à 10 ans. ARCHIVE tire jusqu'à {ANNEE_DE_DEPART + ARRET_DE_LA_BANQUE}, puis s'arrête.
            </p>
            <p className="texte">
              Une victoire double ta mise, l'égalité te la rend, et {ANNEE_D_ARRIVEE} pile en deux cartes la multiplie
              par 2,5.
            </p>
          </details>
        </div>

        <div className="tapis-de-jeu vingt-ans-tapis">
          <div className="vingt-ans-rangee">
            <div className="archive-incarnee">
              <OeilDArchive humeur={humeur} />
              <div className="archive-incarnee-texte">
                <span className="archive-incarnee-nom">
                  ARCHIVE{' '}
                  {partie && (
                    <span className="vingt-ans-frise-texte">
                      {texteDeLaFrise(partie.mainDeLaBanque, partie.carteCacheeDeLaBanque)}
                    </span>
                  )}
                </span>
                <span className="archive-incarnee-etat" aria-live="polite">
                  {etatDArchive(humeur)}
                </span>
              </div>
            </div>
            <Sabot cartes={partie ? partie.cartesDansLePaquet : null} />
          </div>

          <Main
            nom="ARCHIVE"
            main={partie?.mainDeLaBanque ?? []}
            carteCachee={partie?.carteCacheeDeLaBanque ?? false}
            estLaBanque
            cle={cle}
            ternie={bilan === 'gagne'}
            gagnante={false}
          />

          <Frise partie={partie} />

          <div className="vingt-ans-rangee vingt-ans-rangee-visiteur">
            <Main
              nom="Toi"
              main={partie?.mainDuVisiteur ?? []}
              carteCachee={false}
              estLaBanque={false}
              cle={cle}
              ternie={bilan === 'perdu'}
              gagnante={bilan === 'gagne'}
            />
            {partie && (
              <div className="vingt-ans-pot" key={cle}>
                <Pot partie={partie} />
              </div>
            )}
          </div>

          {partie?.issue === 'trop-tard' && <VagueQuiMonte key={cle} />}
          {bilan === 'gagne' && <EclatDeGain key={cle} />}
        </div>

        <div className="vingt-ans-jeu">
          {partie && enCours && derniereCarte && <EtiquetteDeLInvention carte={derniereCarte} />}

          {partie && enCours && (
            <>
              <div className="casino-boutons">
                <button className="bouton casino-bouton-jeu" onClick={tirer} autoFocus>
                  Tirer <kbd>T</kbd>
                </button>
                <button className="bouton casino-bouton-jeu" onClick={rester}>
                  Rester <kbd>R</kbd>
                </button>
              </div>
              <button className="bouton vingt-ans-bouton-conseil" onClick={demanderConseil}>
                Demander conseil à ARCHIVE <kbd>C</kbd>
              </button>
              {conseil && <AvisDArchive conseil={conseil} partie={partie} />}
            </>
          )}

          <div aria-live="polite">
            {partie && terminee && (
              <>
                <ResultatDeLaManche key={cle} partie={partie} />
                <CeQueTuAsAppris partie={partie} />
              </>
            )}
          </div>

          {!enCours && (
            <>
              <p className="texte vingt-ans-solde">Tu as {pluriel(billets, 'billet')}.</p>
              {billets === 0 ? (
                <p className="remarque">
                  Tu n'as plus de billet. Le gardien, à l'accueil, pourra peut-être t'aider.
                </p>
              ) : (
                <>
                  <p className="etiquette" id="vingt-ans-etiquette-mise">
                    Ta mise
                  </p>
                  <div className="mise vingt-ans-mise" role="group" aria-labelledby="vingt-ans-etiquette-mise">
                    <button
                      className="bouton"
                      onClick={() => changerLaMise(-1)}
                      disabled={miseJouable <= MISE_MINIMUM}
                      aria-label="Miser un billet de moins"
                    >
                      −
                    </button>
                    <span className="valeur-mise" aria-live="polite">
                      {miseJouable}
                    </span>
                    <button
                      className="bouton"
                      onClick={() => changerLaMise(1)}
                      disabled={miseJouable >= miseMaximum}
                      aria-label="Miser un billet de plus"
                    >
                      +
                    </button>
                    <div className="vingt-ans-mise-jetons" aria-hidden="true">
                      <PileDeJetons nombre={miseJouable} />
                    </div>
                  </div>
                  <button className="bouton bouton-principal" onClick={donner} autoFocus>
                    {partie ? 'Nouvelle manche' : 'Donner les cartes'} · {pluriel(miseJouable, 'billet')}
                  </button>
                </>
              )}
            </>
          )}

          {erreur && <p className="erreur">{erreur}</p>}
        </div>
      </div>
    </Panneau>
  )
}
