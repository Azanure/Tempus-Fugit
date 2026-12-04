import type { Visiteur } from './types'

export const ANNEE_DE_DEPART = 2026
export const ANS_A_PARCOURIR = 20
export const ANNEE_D_ARRIVEE = ANNEE_DE_DEPART + ANS_A_PARCOURIR
export const ARRET_DE_LA_BANQUE = 17

export const GAIN_SI_ON_GAGNE = 2
export const GAIN_DES_VINGT_ANS_PILE = 2.5

export const TROP_TARD = 'Trop tard : la mer est arrivée.'

// Comme dans un vrai paquet : beaucoup de 10, quelques as (valeur 1).
export const VALEURS_DES_CARTES: Record<string, number> = {
  'laboratoire-autonome': 1,
  fusion: 1,
  'ordinateur-quantique': 1,

  'artemis-2': 10,
  'fin-du-paludisme': 10,
  'guerir-en-une-injection': 10,
  'eau-de-mer-potable': 10,
  'traducteur-universel': 10,
  'premiers-pas-sur-mars': 10,
  'vieillir-sans-maladie': 10,
  'grand-depart': 10,
  'planete-habitable': 10,
  'cites-flottantes': 10,
  archive: 10,

  supraconducteur: 9,
  'solaire-spatial': 9,

  'organes-imprimes': 8,
  'parler-par-la-pensee': 8,

  'capture-du-carbone': 7,
  'bouclier-de-rotterdam': 7,
  'jumeau-numerique': 7,

  'batterie-au-sel': 6,
  'grande-muraille-verte': 6,
  'fermes-de-la-mer': 6,

  'vih-deux-piqures': 5,
  'meteo-a-trente-jours': 5,
  'maisons-amphibies': 5,

  'professeur-pour-tous': 4,
  'bibliotheque-adn': 4,
  'pacte-des-marees': 4,

  'beton-carbone': 3,
  'langage-des-cachalots': 3,
  'traite-de-geneve': 3,

  'coraux-resistants': 2,
  'mangroves-boucliers': 2,
  'arche-des-graines': 2,
}

export type Carte = {
  id: string
  annee: number
  valeur: number
}

export type IssueDeLaManche = 'vingt-ans-pile' | 'gagne' | 'egalite' | 'perdu' | 'trop-tard'

export type VueDeLaPartie = {
  enCours: boolean
  mise: number
  mainDuVisiteur: Carte[]
  mainDeLaBanque: Carte[]
  carteCacheeDeLaBanque: boolean
  cartesDansLePaquet: number
  issue: IssueDeLaManche | null
  billetsRendus: number
}

export type ReponseVingtAns = {
  partie: VueDeLaPartie | null
  visiteur: Visiteur
}

export type Recommandation = 'tirer' | 'rester'

export type Conseil = {
  chancesDeNePasDepasser: number
  chancesQueLaBanqueDepasse: number
  esperanceSiTuRestes: number
  esperanceSiTuTires: number
  recommandation: Recommandation
  explication: string
  cartesInconnues: number
}

export type ReponseConseil = {
  conseil: Conseil
  visiteur: Visiteur
}

export function valeurDeLaCarte(idOeuvre: string): number {
  return VALEURS_DES_CARTES[idOeuvre] ?? 5
}

export function estUnAs(carte: Carte): boolean {
  return carte.valeur === 1
}

export function totalDeLaMain(main: Carte[]): number {
  return totalDesValeurs(main.map((carte) => carte.valeur))
}

function sommeBrute(valeurs: number[]): number {
  let somme = 0
  for (const valeur of valeurs) {
    somme += valeur
  }
  return somme
}

export function totalDesValeurs(valeurs: number[]): number {
  const total = sommeBrute(valeurs)
  const contientUnAs = valeurs.includes(1)
  if (contientUnAs && total + 10 <= ANS_A_PARCOURIR) {
    return total + 10
  }
  return total
}

export function aDepasse(main: Carte[]): boolean {
  return totalDeLaMain(main) > ANS_A_PARCOURIR
}

export function estVingtAnsPile(main: Carte[]): boolean {
  return main.length === 2 && totalDeLaMain(main) === ANS_A_PARCOURIR
}

export function anneeDeLaMain(main: Carte[]): number {
  return ANNEE_DE_DEPART + totalDeLaMain(main)
}

export function friseDesAnnees(main: Carte[]): number[] {
  const annees = [ANNEE_DE_DEPART]
  for (let i = 1; i <= main.length; i++) {
    annees.push(anneeDeLaMain(main.slice(0, i)))
  }
  return annees
}

export function billetsRendus(issue: IssueDeLaManche, mise: number): number {
  if (issue === 'vingt-ans-pile') {
    return Math.round(mise * GAIN_DES_VINGT_ANS_PILE)
  }
  if (issue === 'gagne') {
    return mise * GAIN_SI_ON_GAGNE
  }
  if (issue === 'egalite') {
    return mise
  }
  return 0
}

export function issueDeLaManche(mainDuVisiteur: Carte[], mainDeLaBanque: Carte[]): IssueDeLaManche {
  if (aDepasse(mainDuVisiteur)) {
    return 'trop-tard'
  }

  const visiteurPile = estVingtAnsPile(mainDuVisiteur)
  const banquePile = estVingtAnsPile(mainDeLaBanque)
  if (visiteurPile && banquePile) {
    return 'egalite'
  }
  if (visiteurPile) {
    return 'vingt-ans-pile'
  }
  if (banquePile) {
    return 'perdu'
  }

  if (aDepasse(mainDeLaBanque)) {
    return 'gagne'
  }

  const totalDuVisiteur = totalDeLaMain(mainDuVisiteur)
  const totalDeLaBanque = totalDeLaMain(mainDeLaBanque)
  if (totalDuVisiteur > totalDeLaBanque) {
    return 'gagne'
  }
  if (totalDuVisiteur === totalDeLaBanque) {
    return 'egalite'
  }
  return 'perdu'
}

export function phraseCourte(resume: string): string {
  const finDePhrase = resume.indexOf('. ')
  const phrase = finDePhrase === -1 ? resume : resume.slice(0, finDePhrase + 1)
  if (phrase.length <= 90) {
    return phrase
  }
  const coupure = phrase.lastIndexOf(' ', 88)
  return phrase.slice(0, coupure) + '…'
}

// Calcul exact des probabilités, à partir des cartes que le visiteur ne voit pas.
// Les cartes inconnues sont comptées par valeur : comptes[v] = nombre de cartes de valeur v.

export function compterLesValeurs(cartes: Carte[]): number[] {
  const comptes = new Array(11).fill(0)
  for (const carte of cartes) {
    comptes[carte.valeur]++
  }
  return comptes
}

type IssuesDeLaBanque = {
  depasse: number
  vingtAnsPile: number
  parTotal: number[]
}

type Memoire = Map<string, unknown>

function issuesVides(): IssuesDeLaBanque {
  return { depasse: 0, vingtAnsPile: 0, parTotal: new Array(ANS_A_PARCOURIR + 1).fill(0) }
}

function ajouterIssues(cible: IssuesDeLaBanque, source: IssuesDeLaBanque, poids: number) {
  cible.depasse += source.depasse * poids
  cible.vingtAnsPile += source.vingtAnsPile * poids
  for (let total = 0; total <= ANS_A_PARCOURIR; total++) {
    cible.parTotal[total] += source.parTotal[total] * poids
  }
}

function issuesDeLaBanque(valeursDeLaBanque: number[], comptes: number[], memoire: Memoire): IssuesDeLaBanque {
  const total = totalDesValeurs(valeursDeLaBanque)
  const issues = issuesVides()

  if (total > ANS_A_PARCOURIR) {
    issues.depasse = 1
    return issues
  }

  const cartesRestantes = comptes.reduce((somme, nombre) => somme + nombre, 0)
  if (total >= ARRET_DE_LA_BANQUE || cartesRestantes === 0) {
    if (valeursDeLaBanque.length === 2 && total === ANS_A_PARCOURIR) {
      issues.vingtAnsPile = 1
    } else {
      issues.parTotal[total] = 1
    }
    return issues
  }

  const cle = [
    'banque',
    sommeBrute(valeursDeLaBanque),
    valeursDeLaBanque.includes(1),
    valeursDeLaBanque.length,
    comptes.join(),
  ].join('|')
  const dejaCalcule = memoire.get(cle) as IssuesDeLaBanque | undefined
  if (dejaCalcule) {
    return dejaCalcule
  }

  for (let valeur = 1; valeur <= 10; valeur++) {
    if (comptes[valeur] === 0) {
      continue
    }
    const probabilite = comptes[valeur] / cartesRestantes
    comptes[valeur]--
    const suite = issuesDeLaBanque([...valeursDeLaBanque, valeur], comptes, memoire)
    comptes[valeur]++
    ajouterIssues(issues, suite, probabilite)
  }

  memoire.set(cle, issues)
  return issues
}

function esperanceEnRestant(
  totalDuVisiteur: number,
  carteVisible: number,
  comptes: number[],
  memoire: Memoire,
): number {
  const issues = issuesDeLaBanque([carteVisible], comptes, memoire)
  let esperance = issues.depasse - issues.vingtAnsPile
  for (let total = 0; total <= ANS_A_PARCOURIR; total++) {
    if (total < totalDuVisiteur) {
      esperance += issues.parTotal[total]
    }
    if (total > totalDuVisiteur) {
      esperance -= issues.parTotal[total]
    }
  }
  return esperance
}

function esperanceEnTirant(
  valeursDuVisiteur: number[],
  carteVisible: number,
  comptes: number[],
  memoire: Memoire,
): number {
  const cartesRestantes = comptes.reduce((somme, nombre) => somme + nombre, 0)
  if (cartesRestantes === 0) {
    return esperanceEnRestant(totalDesValeurs(valeursDuVisiteur), carteVisible, comptes, memoire)
  }

  const cle = [
    'visiteur',
    sommeBrute(valeursDuVisiteur),
    valeursDuVisiteur.includes(1),
    carteVisible,
    comptes.join(),
  ].join('|')
  const dejaCalcule = memoire.get(cle) as number | undefined
  if (dejaCalcule !== undefined) {
    return dejaCalcule
  }

  let esperance = 0
  for (let valeur = 1; valeur <= 10; valeur++) {
    if (comptes[valeur] === 0) {
      continue
    }
    const probabilite = comptes[valeur] / cartesRestantes
    const nouvellesValeurs = [...valeursDuVisiteur, valeur]
    const nouveauTotal = totalDesValeurs(nouvellesValeurs)

    comptes[valeur]--
    let resultat: number
    if (nouveauTotal > ANS_A_PARCOURIR) {
      resultat = -1
    } else if (nouveauTotal === ANS_A_PARCOURIR) {
      resultat = esperanceEnRestant(nouveauTotal, carteVisible, comptes, memoire)
    } else {
      resultat = Math.max(
        esperanceEnRestant(nouveauTotal, carteVisible, comptes, memoire),
        esperanceEnTirant(nouvellesValeurs, carteVisible, comptes, memoire),
      )
    }
    comptes[valeur]++

    esperance += probabilite * resultat
  }

  memoire.set(cle, esperance)
  return esperance
}

function expliquer(
  recommandation: Recommandation,
  chancesDeNePasDepasser: number,
  chancesQueLaBanqueDepasse: number,
): string {
  if (recommandation === 'tirer') {
    if (chancesDeNePasDepasser === 1) {
      return `Aucune carte ne peut te faire dépasser ${ANNEE_D_ARRIVEE} : tirer ne te coûte rien.`
    }
    return `Tu es encore loin de ${ANNEE_D_ARRIVEE} et ARCHIVE a de bonnes chances de faire mieux que toi : tirer rapporte plus, en moyenne.`
  }

  if (chancesDeNePasDepasser < 0.5) {
    return `Plus d'une carte sur deux te ferait dépasser ${ANNEE_D_ARRIVEE} : mieux vaut laisser ARCHIVE prendre le risque.`
  }
  if (chancesQueLaBanqueDepasse >= 0.4) {
    return `ARCHIVE a de bonnes chances de dépasser ${ANNEE_D_ARRIVEE} toute seule : pas besoin de prendre un risque.`
  }
  return `Tu es déjà assez près de ${ANNEE_D_ARRIVEE} : rester rapporte plus, en moyenne, que tirer.`
}

export function calculerConseil(
  mainDuVisiteur: Carte[],
  carteVisibleDeLaBanque: Carte,
  cartesInconnues: Carte[],
  mise: number,
): Conseil {
  const comptes = compterLesValeurs(cartesInconnues)
  const valeursDuVisiteur = mainDuVisiteur.map((carte) => carte.valeur)
  const memoire: Memoire = new Map()

  let cartesSansDepasser = 0
  for (const carte of cartesInconnues) {
    if (totalDesValeurs([...valeursDuVisiteur, carte.valeur]) <= ANS_A_PARCOURIR) {
      cartesSansDepasser++
    }
  }
  const chancesDeNePasDepasser = cartesInconnues.length === 0 ? 1 : cartesSansDepasser / cartesInconnues.length

  const issues = issuesDeLaBanque([carteVisibleDeLaBanque.valeur], comptes, memoire)
  const chancesQueLaBanqueDepasse = issues.depasse

  const totalDuVisiteur = totalDesValeurs(valeursDuVisiteur)
  const esperanceSiTuRestes = esperanceEnRestant(totalDuVisiteur, carteVisibleDeLaBanque.valeur, comptes, memoire)
  const esperanceSiTuTires = esperanceEnTirant(valeursDuVisiteur, carteVisibleDeLaBanque.valeur, comptes, memoire)

  const recommandation: Recommandation = esperanceSiTuTires > esperanceSiTuRestes ? 'tirer' : 'rester'

  return {
    chancesDeNePasDepasser,
    chancesQueLaBanqueDepasse,
    esperanceSiTuRestes: esperanceSiTuRestes * mise,
    esperanceSiTuTires: esperanceSiTuTires * mise,
    recommandation,
    explication: expliquer(recommandation, chancesDeNePasDepasser, chancesQueLaBanqueDepasse),
    cartesInconnues: cartesInconnues.length,
  }
}
