import type { TextesDuMiniJeu } from './types'

// Bonjour, le monde (traducteur universel) : relier chaque salutation à sa langue avant la fin du temps.
// Ce fichier contient les réponses : le site n'en importe que les types.

export type Famille = 'proche' | 'ecriture' | 'lointaine'

export type Salutation = {
  texte: string
  transcription?: string
  langue: string
  famille: Famille
  note: string
}

export type ParametresBonjour = TextesDuMiniJeu & {
  salutations: Salutation[]
  parFamille: number
  secondes: number
  erreursPermises: number
}

export type PhraseAffichee = {
  texte: string
  transcription?: string
}

export type DonneesBonjour = {
  phrases: PhraseAffichee[]
  langues: string[]
  secondes: number
  erreursPermises: number
}

export type CoupBonjour = {
  phrase: number
  langue: number
}

export type ReponseAuCoupBonjour = {
  juste: boolean
  note?: string
}

export const MINI_JEU_BONJOUR: ParametresBonjour = {
  titre: 'Bonjour, le monde',
  consigne:
    "Six façons de saluer, six langues. Choisissez une salutation, puis sa langue (ou l'inverse). " +
    'Quarante-cinq secondes, deux erreurs permises.',
  explication:
    "Avec le traducteur universel, une oreillette suffit : chacun entend l'autre dans sa propre langue, " +
    'avec sa vraie voix, presque en même temps. Les premiers essais datent du milieu des années 2020. ' +
    "En 2035, il fonctionne pour plus de mille langues, même celles qui ne s'écrivaient pas. Les réfugiés " +
    'de la mer, de plus en plus nombreux, peuvent enfin se faire comprendre là où ils arrivent.',
  parFamille: 2,
  secondes: 45,
  erreursPermises: 2,
  salutations: [
    { texte: 'Guten Tag', langue: 'Allemand', famille: 'proche', note: 'Parlé en Allemagne, en Autriche et en Suisse.' },
    { texte: 'Buongiorno', langue: 'Italien', famille: 'proche', note: 'Mot à mot : « bon jour ».' },
    { texte: 'Bom dia', langue: 'Portugais', famille: 'proche', note: 'Parlé au Portugal, au Brésil, en Angola, au Mozambique…' },
    { texte: 'Hola', langue: 'Espagnol', famille: 'proche', note: "Près de 500 millions de personnes l'ont pour langue maternelle." },
    { texte: 'Demat', langue: 'Breton', famille: 'proche', note: 'Une langue celtique, parlée en Bretagne.' },
    { texte: 'Kaixo', langue: 'Basque', famille: 'proche', note: "Le basque n'est apparenté à aucune autre langue connue." },
    { texte: 'Καλημέρα', transcription: 'kaliméra', langue: 'Grec', famille: 'ecriture', note: '« Bonne journée », en alphabet grec.' },
    { texte: 'Здравствуйте', transcription: 'zdravstvouïtié', langue: 'Russe', famille: 'ecriture', note: 'Mot à mot : « portez-vous bien ».' },
    { texte: 'こんにちは', transcription: 'konnichiwa', langue: 'Japonais', famille: 'ecriture', note: "Écrit ici en hiragana, l'un des trois systèmes d'écriture du japonais." },
    { texte: '안녕하세요', transcription: 'annyeonghaseyo', langue: 'Coréen', famille: 'ecriture', note: "Écrit en hangeul, l'alphabet coréen." },
    { texte: '你好', transcription: 'nǐ hǎo', langue: 'Chinois', famille: 'ecriture', note: 'Deux caractères : « toi » et « bien ».' },
    { texte: 'नमस्ते', transcription: 'namasté', langue: 'Hindi', famille: 'ecriture', note: 'Écrit en devanagari, souvent dit les mains jointes.' },
    { texte: 'السلام عليكم', transcription: 'as-salâm alaykoum', langue: 'Arabe', famille: 'ecriture', note: '« La paix soit sur vous », écrit de droite à gauche.' },
    { texte: 'שלום', transcription: 'shalom', langue: 'Hébreu', famille: 'ecriture', note: '« Paix », écrit de droite à gauche.' },
    { texte: 'Habari', langue: 'Swahili', famille: 'lointaine', note: "« Quelles nouvelles ? », en Afrique de l'Est." },
    { texte: 'Nanga def ?', langue: 'Wolof', famille: 'lointaine', note: '« Comment vas-tu ? », au Sénégal.' },
    { texte: 'Sawubona', langue: 'Zoulou', famille: 'lointaine', note: '« Nous te voyons », en Afrique du Sud.' },
    { texte: 'Kia ora', langue: 'Maori', famille: 'lointaine', note: '« Sois en bonne santé », en Nouvelle-Zélande.' },
    { texte: 'Xin chào', langue: 'Vietnamien', famille: 'lointaine', note: "Le vietnamien s'écrit avec l'alphabet latin et beaucoup d'accents." },
    { texte: 'Merhaba', langue: 'Turc', famille: 'lointaine', note: "Le turc s'écrit en alphabet latin depuis 1928." },
    { texte: 'Selamat pagi', langue: 'Indonésien', famille: 'lointaine', note: '« Bon matin », dans un pays de plus de 700 langues.' },
    { texte: 'Allillanchu ?', langue: 'Quechua', famille: 'lointaine', note: '« Tout va bien ? », dans les Andes.' },
    { texte: 'Talofa', langue: 'Samoan', famille: 'lointaine', note: 'Une langue polynésienne, parlée aux Samoa.' },
    { texte: 'Sannu', langue: 'Haoussa', famille: 'lointaine', note: "Une des grandes langues d'Afrique de l'Ouest." },
  ],
}
