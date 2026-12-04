// Le registre des mini-jeux : pour chaque découverte, le nom de son jeu (son « moteur »).
// Le même nom sert de clé dans server/miniJeux/index.ts et client/src/interface/minijeux/registre.ts.
export const MOTEUR_DES_OEUVRES = {
  'artemis-2': 'fronde',
  'traite-de-geneve': 'tri',
  'laboratoire-autonome': 'paillasse',
  'batterie-au-sel': 'circuitAuSel',
  'fin-du-paludisme': 'moustiquaire',
  'vih-deux-piqures': 'calendrierDesPiqures',
  'professeur-pour-tous': 'leconDesLangues',
  'beton-carbone': 'coffrage',
  'cites-flottantes': 'passerelles',
  'fermes-de-la-mer': 'recolte',
  'pacte-des-marees': 'negociation',
  archive: 'memoire',
  'organes-imprimes': 'impression',
  'capture-du-carbone': 'aspirateur',
  fusion: 'plasma',
  'langage-des-cachalots': 'coda',
  'guerir-en-une-injection': 'lettreFautive',
  'parler-par-la-pensee': 'balayage',
  'jumeau-numerique': 'jumeau',
  'solaire-spatial': 'miroirs',
  'maisons-amphibies': 'flottaison',
  'vieillir-sans-maladie': 'horloges',
  'grand-depart': 'compteARebours',
  'planete-habitable': 'raies',
  'coraux-resistants': 'croisementDeCoraux',
  'mangroves-boucliers': 'mangroves',
  'ordinateur-quantique': 'qubits',
  'bibliotheque-adn': 'encodageAdn',
  'arche-des-graines': 'miseALAbri',
  'premiers-pas-sur-mars': 'atterrissage',
  'bouclier-de-rotterdam': 'vannes',
  'meteo-a-trente-jours': 'prevision',
  'grande-muraille-verte': 'muraille',
  'eau-de-mer-potable': 'dessalement',
  'traducteur-universel': 'bonjour',
  supraconducteur: 'levitation',
} as const satisfies Record<string, string>

export type Moteur = (typeof MOTEUR_DES_OEUVRES)[keyof typeof MOTEUR_DES_OEUVRES]

export function moteurDeLOeuvre(idOeuvre: string): Moteur | undefined {
  return (MOTEUR_DES_OEUVRES as Record<string, Moteur>)[idOeuvre]
}
