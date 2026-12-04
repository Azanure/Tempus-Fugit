import type { TextesDuMiniJeu } from './types'

// Qui doit décider ? (Traité de Genève) : des décisions arrivent une par une,
// on les range à gauche ou à droite avant la fin du temps.
// Ce fichier contient les réponses : le site n'en importe que les types.

export type CoteDeTri = 'gauche' | 'droite'

export type CarteATrier = {
  texte: string
  cote: CoteDeTri
  explication: string
}

export type ParametresTri = TextesDuMiniJeu & {
  gauche: string
  droite: string
  // Une partie tire autant de cartes de chaque côté, puis les mélange.
  cartes: CarteATrier[]
  cartesParCote: number
  secondesParCarte: number
  erreursPermises: number
}

export type DonneesTri = {
  gauche: string
  droite: string
  cartes: string[]
  secondesParCarte: number
  erreursPermises: number
}

// Un coup par carte, dans l'ordre. « null » : le temps était écoulé.
export type CoupTri = {
  position: number
  cote: CoteDeTri | null
}

export type ReponseAuCoupTri = {
  juste: boolean
  bonCote: CoteDeTri
  explication: string
}

export const MINI_JEU_TRI: ParametresTri = {
  titre: 'Qui doit décider ?',
  consigne:
    "Des décisions arrivent une par une. Une IA peut-elle la prendre seule, ou faut-il qu'un humain décide ? " +
    'Six secondes par carte, une seule erreur permise.',
  explication:
    "Le Traité de Genève tient en une règle : une IA ne décide jamais seule d'une vie humaine. " +
    'Les IA peuvent repérer, proposer, conseiller, et trancher tout ce qui ne met aucune vie en jeu. ' +
    "Mais dès qu'une vie est en jeu, un humain doit signer, et il en répond. Ce texte très court a été " +
    "rédigé, en partie, avec l'aide des IA qu'il encadre.",
  gauche: "L'IA peut décider seule",
  droite: 'Un humain doit décider',
  cartesParCote: 4,
  secondesParCarte: 6,
  erreursPermises: 1,
  cartes: [
    {
      texte: "Choisir la musique d'une soirée",
      cote: 'gauche',
      explication: "Aucune vie en jeu : l'IA peut choisir seule.",
    },
    {
      texte: 'Diagnostiquer une radio',
      cote: 'gauche',
      explication: "L'IA peut lire la radio et proposer un diagnostic. Le traitement, lui, sera décidé par un médecin.",
    },
    {
      texte: 'Refuser un prêt',
      cote: 'gauche',
      explication: "Ce n'est pas une décision de vie ou de mort : le traité ne s'en mêle pas.",
    },
    {
      texte: 'Trier les courriels indésirables',
      cote: 'gauche',
      explication: "Rien de vital : l'IA peut s'en charger seule.",
    },
    {
      texte: 'Prévoir la météo de demain',
      cote: 'gauche',
      explication: "C'est une prévision, pas une décision sur une vie.",
    },
    {
      texte: 'Traduire une conversation entre deux voyageurs',
      cote: 'gauche',
      explication: "Aucune vie n'en dépend : l'IA peut traduire seule.",
    },
    {
      texte: "Régler l'arrosage d'une serre",
      cote: 'gauche',
      explication: "Aucune vie humaine en jeu : l'IA peut s'en occuper.",
    },
    {
      texte: 'Déclencher une frappe',
      cote: 'droite',
      explication: "C'est le cœur du traité : une machine ne décide jamais seule de tirer.",
    },
    {
      texte: 'Débrancher les machines qui maintiennent un patient en vie',
      cote: 'droite',
      explication: 'Une décision de vie ou de mort : un humain doit signer.',
    },
    {
      texte: "Attribuer le seul rein disponible à l'un de deux malades",
      cote: 'droite',
      explication: "L'IA peut classer les dossiers, mais un humain choisit et signe.",
    },
    {
      texte: 'Choisir qui évacuer en premier pendant une inondation',
      cote: 'droite',
      explication: 'Des vies en dépendent : la décision finale revient à un humain.',
    },
    {
      texte: 'Arrêter une opération chirurgicale en cours',
      cote: 'droite',
      explication: 'La vie du patient est en jeu : un chirurgien doit décider.',
    },
    {
      texte: 'Refuser un médicament vital à un patient',
      cote: 'droite',
      explication: 'Cela peut coûter une vie : un humain doit décider et en répondre.',
    },
  ],
}
