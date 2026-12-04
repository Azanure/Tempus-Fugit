import type { TextesDuMiniJeu } from './types'

// La négociation (Pacte des Marées) : quatre délégations, quatre séances. À chaque séance on retient
// une proposition, qui change la satisfaction de chaque délégation. Pour que le Pacte soit signé,
// toutes doivent finir au-dessus du seuil. Les effets sont affichés : rien n'est secret ici.

export type Delegation = {
  id: string
  nom: string
  nomCourt: string
  satisfaction: number
}

export type Proposition = {
  id: string
  texte: string
  // Un effet par délégation, dans l'ordre des délégations.
  effets: number[]
}

export type Seance = {
  sujet: string
  propositions: Proposition[]
}

export type ParametresNegociation = TextesDuMiniJeu & {
  seuil: number
  delegations: Delegation[]
  seances: Seance[]
}

export type DonneesNegociation = Omit<ParametresNegociation, keyof TextesDuMiniJeu>

// L'identifiant de la proposition retenue à chaque séance, dans l'ordre.
export type ReponseNegociation = {
  choix: string[]
}

export const SATISFACTION_MAXIMALE = 100

export const MINI_JEU_NEGOCIATION: ParametresNegociation = {
  titre: 'La négociation',
  consigne:
    'Quatre délégations, quatre séances. À chaque séance, retenez une proposition : elle contente les uns ' +
    'et coûte aux autres. Le Pacte ne sera signé que si toutes les délégations finissent au-dessus du seuil.',
  explication:
    'Après des décennies de sommets sur le climat aux résultats timides, tous les pays ont fini par signer ' +
    'le même texte : partage des terres hautes, accueil des déplacés, mise en commun des techniques. ' +
    'Presque toutes les solutions de ce musée y sont citées, et la plupart existaient depuis longtemps. ' +
    'Le Pacte des Marées date de 2045. Il aurait suffi de le signer vingt ans plus tôt.',
  seuil: 60,
  delegations: [
    { id: 'iles', nom: 'Îles basses', nomCourt: 'Îles', satisfaction: 15 },
    { id: 'delta', nom: 'Grands deltas', nomCourt: 'Deltas', satisfaction: 20 },
    { id: 'hautes', nom: 'Hautes terres', nomCourt: 'Hautes terres', satisfaction: 70 },
    { id: 'nord', nom: 'Nord industriel', nomCourt: 'Nord', satisfaction: 85 },
  ],
  seances: [
    {
      sujet: 'Les terres hautes',
      propositions: [
        { id: 'terres-partagees', texte: 'Partager les terres hautes avec les pays noyés', effets: [30, 10, -20, 0] },
        { id: 'terres-louees', texte: 'Louer les terres hautes à qui peut payer', effets: [10, 5, 10, 0] },
        { id: 'terres-gardees', texte: 'Chacun garde ses terres', effets: [-10, -5, 10, 5] },
      ],
    },
    {
      sujet: 'Les déplacés',
      propositions: [
        { id: 'accueil-reparti', texte: "Répartir l'accueil des déplacés entre tous les pays", effets: [15, 25, -5, -15] },
        { id: 'accueil-voisins', texte: 'Laisser les pays voisins accueillir', effets: [5, 10, -15, 5] },
        { id: 'frontieres-fermees', texte: 'Fermer les frontières', effets: [-10, -15, 5, 10] },
      ],
    },
    {
      sujet: 'Les techniques',
      propositions: [
        { id: 'techniques-communes', texte: 'Mettre en commun digues, dessalement et cultures', effets: [10, 15, 15, -10] },
        { id: 'techniques-vendues', texte: 'Vendre les techniques à prix coûtant', effets: [5, 5, 5, 5] },
        { id: 'brevets-gardes', texte: 'Chacun garde ses brevets', effets: [-5, -5, -5, 15] },
      ],
    },
    {
      sujet: 'Le financement',
      propositions: [
        { id: 'pollueurs-payeurs', texte: 'Faire tout payer aux plus gros pollueurs', effets: [15, 10, 10, -20] },
        { id: 'fonds-commun', texte: 'Un fonds commun, chacun selon ses moyens', effets: [5, 5, 5, 0] },
        { id: 'chacun-ses-digues', texte: 'Chaque pays paie ses propres digues', effets: [-15, -10, 0, 15] },
      ],
    },
  ],
}

export function appliquerUneProposition(satisfactions: number[], proposition: Proposition): number[] {
  return satisfactions.map((valeur, rang) =>
    Math.min(SATISFACTION_MAXIMALE, Math.max(0, valeur + proposition.effets[rang])),
  )
}

export function satisfactionsDeDepart(delegations: Delegation[]): number[] {
  return delegations.map((delegation) => delegation.satisfaction)
}
