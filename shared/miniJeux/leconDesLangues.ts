import type { TextesDuMiniJeu } from './types'

// La leçon dans ta langue (un professeur pour chaque enfant) : un jeu de paires.
// Chaque paire montre le même mot dans deux langues. L'emplacement des cartes reste au serveur :
// le site n'importe de ce fichier que des types.

export type Traduction = {
  langue: string
  mot: string
  // En lettres latines, pour les écritures que le visiteur ne lit pas forcément.
  prononciation?: string
}

export type Notion = {
  pictogramme: string
  traductions: Traduction[]
}

export type CarteDeLecon = Traduction & {
  pictogramme: string
}

export type ParametresLeconDesLangues = TextesDuMiniJeu & {
  notions: Notion[]
  paires: number
  colonnes: number
  essais: number
}

export type DonneesLeconDesLangues = {
  cartes: number
  colonnes: number
  essais: number
}

export type CoupLeconDesLangues = {
  position: number
}

// « premiere » : la première carte d'un essai ; ensuite la paire est « trouvee » ou « ratee ».
export type ReponseAuCoupLeconDesLangues = {
  position: number
  carte: CarteDeLecon
  etat: 'premiere' | 'trouvee' | 'ratee'
}

export const MINI_JEU_LECON_DES_LANGUES: ParametresLeconDesLangues = {
  titre: 'La leçon dans ta langue',
  consigne:
    'Retournez les cartes deux par deux et retrouvez le même mot écrit dans deux langues. ' +
    'Toutes les paires en quinze essais au plus.',
  explication:
    "Un mot change d'une langue à l'autre, l'idée reste la même : on apprend mieux à lire dans la langue " +
    "qu'on parle à la maison. En 2029, un petit modèle d'IA, assez léger pour tourner sur un vieux téléphone " +
    'et sans connexion, explique, corrige, pose des questions et suit le rythme de chaque élève, dans sa ' +
    "langue. Dans les villages sans école ni réseau, des millions d'enfants apprennent ainsi à lire et à " +
    'compter. Beaucoup des ingénieurs des années 2040 ont commencé avec lui.',
  paires: 6,
  colonnes: 4,
  essais: 15,
  notions: [
    {
      pictogramme: '💧',
      traductions: [
        { langue: 'français', mot: 'eau' },
        { langue: 'swahili', mot: 'maji' },
        { langue: 'espagnol', mot: 'agua' },
        { langue: 'hindi', mot: 'पानी', prononciation: 'pānī' },
        { langue: 'arabe', mot: 'ماء', prononciation: 'māʾ' },
        { langue: 'wolof', mot: 'ndox' },
        { langue: 'mandarin', mot: '水', prononciation: 'shuǐ' },
        { langue: 'quechua', mot: 'yaku' },
      ],
    },
    {
      pictogramme: '☀️',
      traductions: [
        { langue: 'français', mot: 'soleil' },
        { langue: 'swahili', mot: 'jua' },
        { langue: 'espagnol', mot: 'sol' },
        { langue: 'hindi', mot: 'सूरज', prononciation: 'sūraj' },
        { langue: 'arabe', mot: 'شمس', prononciation: 'shams' },
        { langue: 'wolof', mot: 'jant' },
        { langue: 'mandarin', mot: '太阳', prononciation: 'tàiyáng' },
        { langue: 'quechua', mot: 'inti' },
      ],
    },
    {
      pictogramme: '🌙',
      traductions: [
        { langue: 'français', mot: 'lune' },
        { langue: 'swahili', mot: 'mwezi' },
        { langue: 'espagnol', mot: 'luna' },
        { langue: 'hindi', mot: 'चाँद', prononciation: 'chānd' },
        { langue: 'arabe', mot: 'قمر', prononciation: 'qamar' },
        { langue: 'wolof', mot: 'weer' },
        { langue: 'mandarin', mot: '月亮', prononciation: 'yuèliang' },
        { langue: 'quechua', mot: 'killa' },
      ],
    },
    {
      pictogramme: '🏠',
      traductions: [
        { langue: 'français', mot: 'maison' },
        { langue: 'swahili', mot: 'nyumba' },
        { langue: 'espagnol', mot: 'casa' },
        { langue: 'hindi', mot: 'घर', prononciation: 'ghar' },
        { langue: 'arabe', mot: 'بيت', prononciation: 'bayt' },
        { langue: 'wolof', mot: 'kër' },
        { langue: 'mandarin', mot: '家', prononciation: 'jiā' },
        { langue: 'quechua', mot: 'wasi' },
      ],
    },
    {
      pictogramme: '🐟',
      traductions: [
        { langue: 'français', mot: 'poisson' },
        { langue: 'swahili', mot: 'samaki' },
        { langue: 'espagnol', mot: 'pez' },
        { langue: 'hindi', mot: 'मछली', prononciation: 'machhlī' },
        { langue: 'arabe', mot: 'سمكة', prononciation: 'samaka' },
        { langue: 'wolof', mot: 'jën' },
        { langue: 'mandarin', mot: '鱼', prononciation: 'yú' },
      ],
    },
    {
      pictogramme: '🌳',
      traductions: [
        { langue: 'français', mot: 'arbre' },
        { langue: 'swahili', mot: 'mti' },
        { langue: 'espagnol', mot: 'árbol' },
        { langue: 'hindi', mot: 'पेड़', prononciation: 'peṛ' },
        { langue: 'arabe', mot: 'شجرة', prononciation: 'shajara' },
        { langue: 'wolof', mot: 'garab' },
        { langue: 'mandarin', mot: '树', prononciation: 'shù' },
      ],
    },
    {
      pictogramme: '⭐',
      traductions: [
        { langue: 'français', mot: 'étoile' },
        { langue: 'swahili', mot: 'nyota' },
        { langue: 'espagnol', mot: 'estrella' },
        { langue: 'hindi', mot: 'तारा', prononciation: 'tārā' },
        { langue: 'arabe', mot: 'نجمة', prononciation: 'najma' },
        { langue: 'wolof', mot: 'biddiw' },
        { langue: 'mandarin', mot: '星星', prononciation: 'xīngxing' },
      ],
    },
    {
      pictogramme: '📖',
      traductions: [
        { langue: 'français', mot: 'livre' },
        { langue: 'swahili', mot: 'kitabu' },
        { langue: 'espagnol', mot: 'libro' },
        { langue: 'hindi', mot: 'किताब', prononciation: 'kitāb' },
        { langue: 'arabe', mot: 'كتاب', prononciation: 'kitāb' },
        { langue: 'wolof', mot: 'téere' },
        { langue: 'mandarin', mot: '书', prononciation: 'shū' },
      ],
    },
  ],
}

export function nommerLaCarte(carte: CarteDeLecon): string {
  const prononciation = carte.prononciation ? ` (${carte.prononciation})` : ''
  return `${carte.mot}${prononciation}, en ${carte.langue}`
}
