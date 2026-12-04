export type LieuDeConstruction = 'colline' | 'ciel' | 'mer'

export type Construction = {
  modele: string        // chemin servi, ex. '/modeles/carte/industriel/cimenterie.glb'
  taille: number        // plus grande dimension voulue, en mètres (le code met le modèle à l'échelle tout seul)
  lieu: LieuDeConstruction
  nombre?: number       // pour répéter le modèle autour de l'emplacement, 1 par défaut
}

export const CONSTRUCTIONS: Record<string, Construction> = {
  'artemis-2': {
    modele: '/modeles/carte/espace/fusee.glb',
    taille: 32,
    lieu: 'ciel',
  },
  'laboratoire-autonome': {
    modele: '/modeles/carte/industriel/laboratoire.glb',
    taille: 22,
    lieu: 'colline',
  },
  'batterie-au-sel': {
    modele: '/modeles/carte/industriel/cuve-geante.glb',
    taille: 18,
    lieu: 'colline',
  },
  'fin-du-paludisme': {
    modele: '/modeles/carte/commerce/dispensaire.glb',
    taille: 20,
    lieu: 'colline',
  },
  'vih-deux-piqures': {
    modele: '/modeles/carte/commerce/clinique.glb',
    taille: 26,
    lieu: 'colline',
  },
  'professeur-pour-tous': {
    modele: '/modeles/carte/commerce/ecole.glb',
    taille: 20,
    lieu: 'colline',
  },
  'beton-carbone': {
    modele: '/modeles/carte/industriel/cimenterie.glb',
    taille: 22,
    lieu: 'colline',
  },
  'organes-imprimes': {
    modele: '/modeles/carte/commerce/hopital.glb',
    taille: 24,
    lieu: 'colline',
  },
  'capture-du-carbone': {
    modele: '/modeles/carte/industriel/usine-a-cheminees.glb',
    taille: 24,
    lieu: 'colline',
  },
  fusion: {
    modele: '/modeles/carte/industriel/tour-de-refroidissement.glb',
    taille: 30,
    lieu: 'colline',
  },
  'langage-des-cachalots': {
    modele: '/modeles/carte/quaternius/baleine.glb',
    taille: 18,
    lieu: 'mer',
  },
  'guerir-en-une-injection': {
    modele: '/modeles/carte/commerce/laboratoire-medical.glb',
    taille: 20,
    lieu: 'colline',
  },
  'parler-par-la-pensee': {
    modele: '/modeles/carte/espace/dome-de-recherche.glb',
    taille: 18,
    lieu: 'colline',
  },
  'bouclier-de-rotterdam': {
    modele: '/modeles/carte/industriel/digue.glb',
    taille: 28,
    lieu: 'colline',
  },
  'meteo-a-trente-jours': {
    modele: '/modeles/carte/quaternius/radar.glb',
    taille: 16,
    lieu: 'colline',
  },
  'grande-muraille-verte': {
    modele: '/modeles/carte/nature/acacia.glb',
    taille: 8,
    lieu: 'colline',
    nombre: 9,
  },
  'eau-de-mer-potable': {
    modele: '/modeles/carte/industriel/usine-a-cuves.glb',
    taille: 22,
    lieu: 'colline',
  },
  'traducteur-universel': {
    modele: '/modeles/carte/commerce/tour-de-communication.glb',
    taille: 30,
    lieu: 'colline',
  },
  supraconducteur: {
    modele: '/modeles/carte/espace/train-maglev.glb',
    taille: 16,
    lieu: 'colline',
  },
  'coraux-resistants': {
    modele: '/modeles/carte/bateaux/bouee.glb',
    taille: 6,
    lieu: 'mer',
    nombre: 3,
  },
  'mangroves-boucliers': {
    modele: '/modeles/carte/nature/mangrove.glb',
    taille: 7,
    lieu: 'colline',
    nombre: 8,
  },
  'ordinateur-quantique': {
    modele: '/modeles/carte/industriel/centre-de-donnees.glb',
    taille: 22,
    lieu: 'colline',
  },
  'bibliotheque-adn': {
    modele: '/modeles/carte/commerce/bibliotheque.glb',
    taille: 22,
    lieu: 'colline',
  },
  'arche-des-graines': {
    modele: '/modeles/carte/quaternius/dome-geodesique.glb',
    taille: 18,
    lieu: 'colline',
  },
  'premiers-pas-sur-mars': {
    modele: '/modeles/carte/espace/vaisseau-cargo.glb',
    taille: 36,
    lieu: 'ciel',
  },
  'jumeau-numerique': {
    modele: '/modeles/carte/espace/parabole.glb',
    taille: 18,
    lieu: 'colline',
  },
  'solaire-spatial': {
    modele: '/modeles/carte/espace/satellite.glb',
    taille: 40,
    lieu: 'ciel',
  },
  'maisons-amphibies': {
    modele: '/modeles/carte/bateaux/maison-flottante.glb',
    taille: 12,
    lieu: 'mer',
    nombre: 4,
  },
  'traite-de-geneve': {
    modele: '/modeles/carte/commerce/siege-international.glb',
    taille: 30,
    lieu: 'colline',
  },
  'vieillir-sans-maladie': {
    modele: '/modeles/carte/commerce/centre-de-soins.glb',
    taille: 22,
    lieu: 'colline',
  },
  'grand-depart': {
    modele: '/modeles/carte/espace/fusee-du-depart.glb',
    taille: 40,
    lieu: 'colline',
  },
  'planete-habitable': {
    modele: '/modeles/carte/espace/dome-observatoire.glb',
    taille: 18,
    lieu: 'colline',
  },
  'cites-flottantes': {
    modele: '/modeles/carte/bateaux/paquebot.glb',
    taille: 40,
    lieu: 'mer',
  },
  'fermes-de-la-mer': {
    modele: '/modeles/carte/bateaux/bateau-de-peche.glb',
    taille: 10,
    lieu: 'mer',
    nombre: 4,
  },
  'pacte-des-marees': {
    modele: '/modeles/carte/commerce/batiment-officiel.glb',
    taille: 22,
    lieu: 'colline',
  },
  archive: {
    modele: '/modeles/carte/industriel/tour-sombre.glb',
    taille: 28,
    lieu: 'colline',
  },
}
