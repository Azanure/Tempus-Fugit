export type CouleurCase = 'rouge' | 'noir' | 'vert'

export type CaseDeLaRoue = {
  numero: number
  ville: string
  couleur: CouleurCase
}

export const NOM_DE_LA_ROUE = 'La Roue des Marées'

export const CASES_DE_LA_ROUE: CaseDeLaRoue[] = [
  { numero: 0, ville: 'Niveau zéro', couleur: 'vert' },
  { numero: 1, ville: 'Venise', couleur: 'rouge' },
  { numero: 2, ville: 'Amsterdam', couleur: 'noir' },
  { numero: 3, ville: 'Miami', couleur: 'rouge' },
  { numero: 4, ville: 'Shanghai', couleur: 'noir' },
  { numero: 5, ville: 'Alexandrie', couleur: 'rouge' },
  { numero: 6, ville: 'Jakarta', couleur: 'noir' },
  { numero: 7, ville: 'Lagos', couleur: 'rouge' },
  { numero: 8, ville: 'Dacca', couleur: 'noir' },
  { numero: 9, ville: 'Bangkok', couleur: 'rouge' },
  { numero: 10, ville: 'New York', couleur: 'noir' },
  { numero: 11, ville: 'Rotterdam', couleur: 'rouge' },
  { numero: 12, ville: 'Marseille', couleur: 'noir' },
]

export const GAIN_SUR_UNE_COULEUR = 2
export const GAIN_SUR_UN_NUMERO = 12
