import type { TextesDuMiniJeu } from './types'

// La coda (langage des cachalots) : un jeu de mémoire. Le cachalot joue une phrase de codas,
// on la répète dans l'ordre, et elle s'allonge à chaque manche.

export type IdDeCoda = 'appel' | 'alerte' | 'nom' | 'reponse'

export type Coda = {
  id: IdDeCoda
  nom: string
  rythme: string
  // Les silences entre deux clics, en secondes.
  ecarts: number[]
  // La hauteur du clic, pour mieux les distinguer à l'oreille.
  frequence: number
}

export type ParametresCoda = TextesDuMiniJeu & {
  codas: Coda[]
  longueurs: number[]
  erreursPermises: number
  pauseEntreCodas: number
}

export type DonneesCoda = Omit<ParametresCoda, keyof TextesDuMiniJeu>

export type CoupCoda = { action: 'ecouter' } | { action: 'repondre'; codas: IdDeCoda[] }

export type ReponseAEcouter = {
  manche: number
  phrase: IdDeCoda[]
}

export type ReponseAuCoupCoda = {
  juste: boolean
  attendu: IdDeCoda[]
  manche: number
  erreurs: number
  fini: boolean
}

export const MINI_JEU_CODA: ParametresCoda = {
  titre: 'La coda',
  consigne:
    'Le cachalot joue une phrase de codas, des suites de clics. Répétez-la dans le même ordre. ' +
    "La phrase s'allonge à chaque manche ; deux erreurs permises.",
  explication:
    "Les cachalots ne chantent pas : ils cliquent. Une coda est une courte suite de clics, et c'est son rythme " +
    "qui compte, comme ici. Au large de la Dominique, où le projet CETI les enregistre depuis 2020, " +
    "chaque famille a ses codas, et l'une d'elles, « 1+1+3 », sert à se reconnaître. En 2032, une IA entraînée " +
    'sur des millions de sons relie certaines séquences à un appel, une alerte, un nom.',
  codas: [
    { id: 'appel', nom: 'Appel', rythme: '4 lents', ecarts: [0.22, 0.22, 0.22], frequence: 1300 },
    { id: 'alerte', nom: 'Alerte', rythme: '5 rapides', ecarts: [0.08, 0.08, 0.08, 0.08], frequence: 3000 },
    { id: 'nom', nom: 'Nom', rythme: '1+1+3', ecarts: [0.3, 0.3, 0.1, 0.1], frequence: 800 },
    { id: 'reponse', nom: 'Réponse', rythme: '3+1', ecarts: [0.1, 0.1, 0.34], frequence: 2000 },
  ],
  longueurs: [2, 3, 4, 5],
  erreursPermises: 2,
  pauseEntreCodas: 0.55,
}

export function dureeDeLaCoda(coda: Coda): number {
  return coda.ecarts.reduce((total, ecart) => total + ecart, 0)
}

// Le moment de chaque clic d'une coda, depuis son début.
export function instantsDesClics(coda: Coda): number[] {
  const instants = [0]
  for (const ecart of coda.ecarts) {
    instants.push(instants[instants.length - 1] + ecart)
  }
  return instants
}

export function codaParId(codas: Coda[], id: IdDeCoda): Coda {
  return codas.find((coda) => coda.id === id) ?? codas[0]
}

// Le début de chaque coda de la phrase, puis la fin de la phrase.
export function departsDesCodas(phrase: IdDeCoda[], reglages: DonneesCoda): number[] {
  const departs = [0]
  for (const id of phrase) {
    const fin = departs[departs.length - 1] + dureeDeLaCoda(codaParId(reglages.codas, id))
    departs.push(fin + reglages.pauseEntreCodas)
  }
  return departs
}

export function dureeDeLaPhrase(phrase: IdDeCoda[], reglages: DonneesCoda): number {
  const departs = departsDesCodas(phrase, reglages)
  return departs[departs.length - 1]
}
