import type { TextesDuMiniJeu } from './types'

// L'atterrissage (premiers pas sur Mars) : le module tombe sous la gravité martienne. Le moteur principal
// le freine, les petits moteurs de côté le font glisser. Le site et le serveur font tourner la même
// simulation, pas à pas : le serveur rejoue les commandes du joueur.

export type ParametresAtterrissage = TextesDuMiniJeu & {
  pasParSeconde: number
  gravite: number
  poussee: number
  pousseeLaterale: number
  carburant: number
  consommation: number
  consommationLaterale: number
  largeurDuTerrain: number
  altitudeDeDepart: number
  altitudeMaximale: number
  vitesseDeDepart: number
  demiLargeurDuModule: number
  largeurDeLaPiste: number
  vitesseVerticaleMaximale: number
  vitesseHorizontaleMaximale: number
}

export type ReglesAtterrissage = Omit<ParametresAtterrissage, keyof TextesDuMiniJeu>

export type DonneesAtterrissage = ReglesAtterrissage & {
  depart: number
  piste: number
}

// Les changements de commandes : [numéro du pas, commandes à partir de ce pas].
export type ReponseAtterrissage = {
  commandes: [number, number][]
}

export type Module = {
  x: number
  altitude: number
  vitesseX: number
  vitesseY: number
  carburant: number
  pas: number
  auSol: boolean
}

export type Issue = 'pose' | 'tropVite' | 'derapage' | 'horsPiste'

export const MOTEUR = 1
export const GAUCHE = 2
export const DROITE = 4
export const TOUTES_LES_COMMANDES = MOTEUR | GAUCHE | DROITE

export const MINI_JEU_ATTERRISSAGE: ParametresAtterrissage = {
  titre: "L'atterrissage",
  consigne:
    'Posez le module sur la plateforme dorée. Maintenez Espace pour allumer le moteur et freiner la chute, ' +
    '← et → pour glisser de côté. Touchez le sol à moins de 3 m/s, sans épuiser le carburant.',
  explication:
    "Sur Mars, on pèse 38 % de son poids sur Terre, mais l'atmosphère est très mince : moins de 1 % de la " +
    'pression terrestre. Les parachutes ne suffisent pas à freiner, les derniers mètres se font au moteur, ' +
    'avec un carburant compté. Après sept mois de voyage, six astronautes se posent ainsi en 2039 dans Arcadia ' +
    'Planitia. Ils y restent un an et demi, le temps que les planètes se réalignent pour le retour.',
  pasParSeconde: 60,
  gravite: 3.71,
  poussee: 7.6,
  pousseeLaterale: 4,
  carburant: 100,
  consommation: 8,
  consommationLaterale: 3,
  largeurDuTerrain: 560,
  altitudeDeDepart: 150,
  altitudeMaximale: 175,
  vitesseDeDepart: -4,
  demiLargeurDuModule: 9,
  largeurDeLaPiste: 70,
  vitesseVerticaleMaximale: 3,
  vitesseHorizontaleMaximale: 2.5,
}

export function moduleAuDepart(donnees: DonneesAtterrissage): Module {
  return {
    x: donnees.depart,
    altitude: donnees.altitudeDeDepart,
    vitesseX: 0,
    vitesseY: donnees.vitesseDeDepart,
    carburant: donnees.carburant,
    pas: 0,
    auSol: false,
  }
}

export function avancerDUnPas(module: Module, commandes: number, regles: ReglesAtterrissage): Module {
  const duree = 1 / regles.pasParSeconde
  let carburant = module.carburant
  let accelerationX = 0
  let accelerationY = -regles.gravite

  if (carburant > 0 && commandes & MOTEUR) {
    accelerationY += regles.poussee
    carburant -= regles.consommation * duree
  }
  if (carburant > 0 && commandes & GAUCHE) {
    accelerationX -= regles.pousseeLaterale
    carburant -= regles.consommationLaterale * duree
  }
  if (carburant > 0 && commandes & DROITE) {
    accelerationX += regles.pousseeLaterale
    carburant -= regles.consommationLaterale * duree
  }

  let vitesseX = module.vitesseX + accelerationX * duree
  let vitesseY = module.vitesseY + accelerationY * duree
  let x = module.x + vitesseX * duree
  let altitude = module.altitude + vitesseY * duree

  const bordGauche = regles.demiLargeurDuModule
  const bordDroit = regles.largeurDuTerrain - regles.demiLargeurDuModule
  if (x < bordGauche || x > bordDroit) {
    x = Math.min(Math.max(x, bordGauche), bordDroit)
    vitesseX = 0
  }
  if (altitude > regles.altitudeMaximale) {
    altitude = regles.altitudeMaximale
    vitesseY = Math.min(vitesseY, 0)
  }

  const auSol = altitude <= 0
  return {
    x,
    altitude: Math.max(altitude, 0),
    vitesseX,
    vitesseY,
    carburant: Math.max(carburant, 0),
    pas: module.pas + 1,
    auSol,
  }
}

export function surLaPiste(module: Module, donnees: DonneesAtterrissage): boolean {
  return Math.abs(module.x - donnees.piste) <= donnees.largeurDeLaPiste / 2 - donnees.demiLargeurDuModule
}

export function descenteDouce(vitesseY: number, regles: ReglesAtterrissage): boolean {
  return -vitesseY <= regles.vitesseVerticaleMaximale
}

export function glissementDoux(vitesseX: number, regles: ReglesAtterrissage): boolean {
  return Math.abs(vitesseX) <= regles.vitesseHorizontaleMaximale
}

export function issueDeLAtterrissage(module: Module, donnees: DonneesAtterrissage): Issue {
  if (!surLaPiste(module, donnees)) {
    return 'horsPiste'
  }
  if (!descenteDouce(module.vitesseY, donnees)) {
    return 'tropVite'
  }
  if (!glissementDoux(module.vitesseX, donnees)) {
    return 'derapage'
  }
  return 'pose'
}

export function enMetresParSeconde(vitesse: number): string {
  return `${Math.abs(vitesse).toFixed(1).replace('.', ',')} m/s`
}
