import {
  MINI_JEU_ATTERRISSAGE,
  TOUTES_LES_COMMANDES,
  avancerDUnPas,
  descenteDouce,
  enMetresParSeconde,
  glissementDoux,
  issueDeLAtterrissage,
  moduleAuDepart,
  surLaPiste,
  type DonneesAtterrissage,
  type Issue,
  type Module,
} from '../../shared/miniJeux/atterrissage'
import type { LigneDeBilan } from '../../shared/miniJeux/types'
import { ErreurDeVisite } from '../visiteurs'
import { exigerUneDureeMinimale, lireListe, nombreAuHasard } from './outils'
import type { ModuleDeMiniJeu, PartieEnCours } from './types'

const SECONDES_MAXIMUM = 120
const CHANGEMENTS_MAXIMUM = 5000

const BILANS: Record<Issue, string> = {
  pose: 'Le module est posé sur la plateforme.',
  tropVite: 'Le module a touché le sol trop vite.',
  derapage: 'Le module a touché le sol en glissant trop vite de côté.',
  horsPiste: "Le module s'est posé hors de la plateforme.",
}

type Secret = DonneesAtterrissage

function tirerLeTerrain(): Pick<DonneesAtterrissage, 'depart' | 'piste'> {
  const { largeurDuTerrain } = MINI_JEU_ATTERRISSAGE
  const piste = nombreAuHasard(90, largeurDuTerrain - 90)
  const ecart = nombreAuHasard(50, 110)
  const versLaDroite = piste + ecart < largeurDuTerrain - 30
  const versLaGauche = piste - ecart > 30
  const aDroite = versLaDroite && (!versLaGauche || nombreAuHasard(0, 1) < 0.5)
  return { piste, depart: aDroite ? piste + ecart : piste - ecart }
}

function estUnEntier(valeur: unknown, minimum: number, maximum: number): valeur is number {
  return typeof valeur === 'number' && Number.isInteger(valeur) && valeur >= minimum && valeur <= maximum
}

function lireLesCommandes(reponse: unknown, pasMaximum: number): [number, number][] {
  const changements = lireListe(reponse, 'commandes', CHANGEMENTS_MAXIMUM)
  let pasPrecedent = 0
  for (const changement of changements) {
    const [pas, commandes] = Array.isArray(changement) ? changement : []
    const valide = estUnEntier(pas, pasPrecedent, pasMaximum) && estUnEntier(commandes, 0, TOUTES_LES_COMMANDES)
    if (!valide) {
      throw new ErreurDeVisite('Cette partie a envoyé des commandes impossibles.')
    }
    pasPrecedent = pas
  }
  return changements as [number, number][]
}

function rejouer(donnees: DonneesAtterrissage, changements: [number, number][], pasMaximum: number): Module {
  let module = moduleAuDepart(donnees)
  let commandes = 0
  let prochain = 0
  while (!module.auSol && module.pas < pasMaximum) {
    while (prochain < changements.length && changements[prochain][0] <= module.pas) {
      commandes = changements[prochain][1]
      prochain++
    }
    module = avancerDUnPas(module, commandes, donnees)
  }
  return module
}

function enMetres(distance: number): string {
  return `${Math.round(distance)} m`
}

function verifier(partie: PartieEnCours<Secret>, reponse: unknown) {
  const donnees = partie.secret
  const pasMaximum = SECONDES_MAXIMUM * donnees.pasParSeconde
  const module = rejouer(donnees, lireLesCommandes(reponse, pasMaximum), pasMaximum)
  if (!module.auSol) {
    throw new ErreurDeVisite("Le module n'a pas encore touché le sol.")
  }
  const dureeDuVol = (module.pas / donnees.pasParSeconde) * 1000
  exigerUneDureeMinimale(partie, dureeDuVol * 0.9)

  const issue = issueDeLAtterrissage(module, donnees)
  const ecart = Math.abs(module.x - donnees.piste)
  const lignes: LigneDeBilan[] = [
    {
      texte: `Vitesse verticale au contact : ${enMetresParSeconde(module.vitesseY)}`,
      juste: descenteDouce(module.vitesseY, donnees),
      explication: `Il faut moins de ${enMetresParSeconde(donnees.vitesseVerticaleMaximale)}.`,
    },
    {
      texte: `Vitesse de côté au contact : ${enMetresParSeconde(module.vitesseX)}`,
      juste: glissementDoux(module.vitesseX, donnees),
      explication: `Il faut moins de ${enMetresParSeconde(donnees.vitesseHorizontaleMaximale)}.`,
    },
    {
      texte: `Distance au centre de la plateforme : ${enMetres(ecart)}`,
      juste: surLaPiste(module, donnees),
    },
  ]

  return {
    reussi: issue === 'pose',
    score: issue === 'pose' ? 1 : 0,
    scoreMaximum: 1,
    bilan: `${BILANS[issue]} Carburant restant : ${Math.round(module.carburant)} %.`,
    lignes,
  }
}

export const miniJeuAtterrissage: ModuleDeMiniJeu<DonneesAtterrissage, Secret> = {
  textes: MINI_JEU_ATTERRISSAGE,

  commencer() {
    const { titre, consigne, explication, ...reglesDuJeu } = MINI_JEU_ATTERRISSAGE
    const donnees = { ...reglesDuJeu, ...tirerLeTerrain() }
    return { donnees, secret: donnees }
  },

  verifier,
}
