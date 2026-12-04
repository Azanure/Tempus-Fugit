export type Salle = {
  id: string
  numero: string
  nom: string
  periode: string
  description: string
}

// Les salles se visitent dans l'ordre : chacune raconte quelques années de 2026 à 2046.
export const SALLES: Salle[] = [
  {
    id: 'sursaut',
    numero: 'I',
    nom: 'Le sursaut',
    periode: '2026 – 2030',
    description: 'Les premiers outils arrivent. On croit encore avoir le temps.',
  },
  {
    id: 'bascule',
    numero: 'II',
    nom: 'La bascule',
    periode: '2031 – 2035',
    description: 'La mer commence à monter. Le monde se met à courir.',
  },
  {
    id: 'montee',
    numero: 'III',
    nom: 'La montée',
    periode: '2036 – 2040',
    description: "Sauver ce qui peut l'être.",
  },
  {
    id: 'depart',
    numero: 'IV',
    nom: 'Partir ou rester',
    periode: '2041 – 2046',
    description: "Le dernier choix de l'Humanité.",
  },
]

export function trouverSalle(id: string): Salle | undefined {
  return SALLES.find((salle) => salle.id === id)
}
