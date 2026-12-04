export type Defi = {
  nom: string
  partenaire: string
}

export type CreditDeModele = {
  oeuvre: string
  auteur: string
  licence: string
}

export const CREDITS = {
  remerciement: "Merci d'avoir visité Tempus Fugit",
  competition: "Nuit de l'Info 2026",
  edition: '20e édition · 3 – 4 décembre 2026',
  sujet: "Le Musée des Réussites de l'Humanité, 2026 – 2046",
  equipe: 'Il se passe quelque chose',
  membres: ['CAZACU Ion', 'LASSAGNE Virgile'],
  defis: [
    { nom: 'GreenSkill', partenaire: 'Salvia' },
    { nom: "IA qu'à demander", partenaire: 'Cyberg' },
    { nom: 'curl-moi ça', partenaire: 'Othila' },
    { nom: 'Bug dans la matrice', partenaire: 'CESI Saint-Nazaire' },
    { nom: "All in sur l'UX", partenaire: 'CGI' },
  ] as Defi[],
  modeles: [
    { oeuvre: 'Le gardien (Ultimate Modular Men)', auteur: 'Quaternius', licence: 'CC0' },
    { oeuvre: 'City Kit (Industrial, Commercial, Roads)', auteur: 'Kenney', licence: 'CC0' },
    { oeuvre: 'Castle Kit, Space Kit, Watercraft Kit, Nature Kit', auteur: 'Kenney', licence: 'CC0' },
    { oeuvre: 'Ultimate Space Kit, « Whale »', auteur: 'Quaternius', licence: 'CC0' },
  ] as CreditDeModele[],
}
