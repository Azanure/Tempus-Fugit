import type { Visiteur } from './types'

// Chaque affirmation existe en deux versions : ARCHIVE énonce la vraie, ou bluffe avec la fausse.
// La correction est la phrase de la fiche affichée une fois la manche terminée.

export type GenreDAffirmation = 'annee' | 'lieu' | 'detail' | 'comparaison'

export type Affirmation = {
  id: string
  oeuvre: string
  autreOeuvre?: string
  genre: GenreDAffirmation
  vraie: string
  fausse: string
  correction: string
}

export type ChoixALaTable = 'suivre' | 'denoncer' | 'verifier' | 'coucher'

export type EstimationDeSalle = {
  salle: string
  numero: string
  nom: string
  connaissance: number
  certitude: 'faible' | 'moyenne' | 'bonne'
}

export type PenseeDArchive = {
  estimations: EstimationDeSalle[]
  envieDeBluffer: number
  remarque: string
}

export type MancheALaTable = {
  oeuvre: string
  annee: number
  salle: string
  autreOeuvre: string | null
  affirmation: string
  mise: number
  verifiee: boolean
  raison: string
  gainSiJuste: number
  renduSiCouche: number
}

export type IssueDeManche = {
  choix: ChoixALaTable
  oeuvre: string
  annee: number
  etaitVraie: boolean
  juste: boolean | null
  mise: number
  gain: number
  affirmation: string
  correction: string
  reaction: string
  murmure: string | null
}

export type ReponseDeLaTable = {
  manche: MancheALaTable | null
  issue: IssueDeManche | null
  pensee: PenseeDArchive
  visiteur: Visiteur
}

export const AFFIRMATIONS: Affirmation[] = [
  // Salle I · Le sursaut
  {
    id: 'artemis-equipage',
    oeuvre: 'artemis-2',
    genre: 'detail',
    vraie: "L'équipage d'Artemis II compte trois Américains et un Canadien.",
    fausse: "L'équipage d'Artemis II compte trois Américains et un Japonais.",
    correction: 'Trois Américains et un Canadien font le tour de la Lune à bord de la capsule Orion.',
  },
  {
    id: 'artemis-apollo',
    oeuvre: 'artemis-2',
    genre: 'annee',
    vraie: "Avant Artemis II, personne n'avait vu la face cachée de la Lune de près depuis 1972.",
    fausse: "Avant Artemis II, personne n'avait vu la face cachée de la Lune de près depuis 1969.",
    correction: 'Pour la première fois depuis Apollo 17, en 1972, des yeux humains voient la face cachée de près.',
  },
  {
    id: 'artemis-depart',
    oeuvre: 'artemis-2',
    genre: 'lieu',
    vraie: 'Artemis II est partie du centre spatial Kennedy, en Floride.',
    fausse: 'Artemis II est partie du centre spatial de Kourou, en Guyane.',
    correction: 'Lieu : Centre spatial Kennedy, Floride.',
  },
  {
    id: 'artemis-sans-se-poser',
    oeuvre: 'artemis-2',
    genre: 'detail',
    vraie: "Les astronautes d'Artemis II font le tour de la Lune sans s'y poser.",
    fausse: "Les astronautes d'Artemis II se posent quelques heures près du pôle Sud de la Lune.",
    correction: "Ils font le tour de la Lune à bord de la capsule Orion, sans s'y poser.",
  },
  {
    id: 'laboratoire-villes',
    oeuvre: 'laboratoire-autonome',
    genre: 'lieu',
    vraie: 'Les premiers laboratoires autonomes existaient dès le début des années 2020, à Liverpool ou à Berkeley.',
    fausse: 'Les premiers laboratoires autonomes existaient dès le début des années 2020, à Oxford ou à Stanford.',
    correction: 'Les premiers prototypes existaient dès le début des années 2020, à Liverpool ou à Berkeley.',
  },
  {
    id: 'laboratoire-choix',
    oeuvre: 'laboratoire-autonome',
    genre: 'detail',
    vraie: "Dans le laboratoire qui ne dort jamais, c'est l'IA qui choisit l'expérience suivante.",
    fausse: "Dans le laboratoire qui ne dort jamais, un chercheur valide chaque matin l'expérience suivante.",
    correction:
      "Des bras robotisés préparent les échantillons, une IA lit les résultats et choisit l'expérience suivante, jour et nuit.",
  },
  {
    id: 'laboratoire-rythme',
    oeuvre: 'laboratoire-autonome',
    genre: 'detail',
    vraie: 'Le laboratoire autonome fait un an de recherche en une semaine.',
    fausse: 'Le laboratoire autonome fait un an de recherche en un mois.',
    correction: 'Des IA et des robots mènent seuls leurs expériences : un an de recherche en une semaine.',
  },
  {
    id: 'batterie-sodium',
    oeuvre: 'batterie-au-sel',
    genre: 'detail',
    vraie: 'La batterie au sel fonctionne au sodium, sans lithium.',
    fausse: 'La batterie au sel fonctionne au potassium, sans lithium.',
    correction: 'Le sodium est partout : dans le sel de cuisine, dans la mer. Une batterie sans lithium.',
  },
  {
    id: 'batterie-chine',
    oeuvre: 'batterie-au-sel',
    genre: 'lieu',
    vraie: 'Au milieu des années 2020, les batteries sodium-ion étaient déjà fabriquées en Chine.',
    fausse: 'Au milieu des années 2020, les batteries sodium-ion étaient déjà fabriquées au Japon.',
    correction: 'Les batteries sodium-ion étaient déjà fabriquées en Chine au milieu des années 2020.',
  },
  {
    id: 'paludisme-vaccins',
    oeuvre: 'fin-du-paludisme',
    genre: 'detail',
    vraie: 'Les vaccins RTS,S puis R21 ont ouvert la voie à la fin du paludisme.',
    fausse: 'Un vaccin à ARN messager, en 2024, a ouvert la voie à la fin du paludisme.',
    correction: 'Les vaccins RTS,S puis R21 ont ouvert la voie.',
  },
  {
    id: 'paludisme-morts',
    oeuvre: 'fin-du-paludisme',
    genre: 'detail',
    vraie: "Au début des années 2020, le paludisme tuait encore plus d'un demi-million de personnes par an.",
    fausse: 'Au début des années 2020, le paludisme tuait encore plus de cinq millions de personnes par an.',
    correction: "Au début des années 2020, le paludisme tuait encore plus d'un demi-million de personnes par an.",
  },
  {
    id: 'paludisme-variole',
    oeuvre: 'fin-du-paludisme',
    genre: 'detail',
    vraie: 'Le paludisme est la première grande maladie vaincue depuis la variole.',
    fausse: 'Le paludisme est la première grande maladie vaincue depuis la poliomyélite.',
    correction: 'La première grande maladie vaincue depuis la variole.',
  },
  {
    id: 'vih-rythme',
    oeuvre: 'vih-deux-piqures',
    genre: 'detail',
    vraie: "Le lénacapavir s'injecte une fois tous les six mois.",
    fausse: "Le lénacapavir s'injecte une fois tous les trois mois.",
    correction: 'Le lénacapavir, une injection tous les six mois, protège presque totalement contre le VIH.',
  },
  {
    id: 'vih-autorisation',
    oeuvre: 'vih-deux-piqures',
    genre: 'annee',
    vraie: 'Le lénacapavir a été autorisé aux États-Unis en 2025.',
    fausse: 'Le lénacapavir a été autorisé aux États-Unis en 2021.',
    correction: 'Autorisé aux États-Unis en 2025, il restait trop cher pour les pays qui en avaient le plus besoin.',
  },
  {
    id: 'professeur-hors-ligne',
    oeuvre: 'professeur-pour-tous',
    genre: 'detail',
    vraie: 'Le tuteur IA de 2029 tourne sur un vieux téléphone, sans connexion.',
    fausse: "Le tuteur IA de 2029 a besoin d'une connexion par satellite pour fonctionner.",
    correction: "Un petit modèle d'IA, assez léger pour tourner sur un vieux téléphone, sans connexion.",
  },
  {
    id: 'professeur-gratuit',
    oeuvre: 'professeur-pour-tous',
    genre: 'detail',
    vraie: 'Le professeur pour chaque enfant est gratuit.',
    fausse: 'Le professeur pour chaque enfant coûte un dollar par mois aux familles.',
    correction: 'Un tuteur IA gratuit, qui marche sans internet, dans toutes les langues.',
  },
  {
    id: 'beton-emissions',
    oeuvre: 'beton-carbone',
    genre: 'detail',
    vraie: 'Le ciment produisait environ 8 % des émissions mondiales de CO₂.',
    fausse: 'Le ciment produisait environ 2 % des émissions mondiales de CO₂.',
    correction: 'Le ciment produisait environ 8 % des émissions mondiales de CO₂.',
  },
  {
    id: 'beton-argile',
    oeuvre: 'beton-carbone',
    genre: 'detail',
    vraie: "Dans le nouveau béton, une partie du clinker est remplacée par de l'argile cuite.",
    fausse: 'Dans le nouveau béton, une partie du clinker est remplacée par du verre recyclé.',
    correction: "On remplace une partie du clinker par de l'argile cuite, et le CO₂ injecté se change en pierre.",
  },
  {
    id: 'organes-cellules',
    oeuvre: 'organes-imprimes',
    genre: 'detail',
    vraie: 'Les organes imprimés sont faits avec les propres cellules du patient.',
    fausse: 'Les organes imprimés sont faits avec des cellules de porc modifiées.',
    correction:
      'Des imprimantes déposent, couche après couche, les propres cellules du patient. Le corps ne rejette pas ce qui vient de lui.',
  },
  {
    id: 'organes-vaisseaux',
    oeuvre: 'organes-imprimes',
    genre: 'detail',
    vraie: 'Pour les organes imprimés, une IA dessine les vaisseaux les plus fins.',
    fausse: 'Pour les organes imprimés, une IA choisit le donneur le plus compatible.',
    correction: 'Une IA dessine les vaisseaux les plus fins, que personne ne savait reproduire.',
  },
  {
    id: 'carbone-islande',
    oeuvre: 'capture-du-carbone',
    genre: 'lieu',
    vraie: "Les premières grandes usines qui aspirent le CO₂ de l'air étaient en Islande.",
    fausse: "Les premières grandes usines qui aspirent le CO₂ de l'air étaient en Norvège.",
    correction: 'Lieu : Hellisheiði, Islande.',
  },
  {
    id: 'carbone-2021',
    oeuvre: 'capture-du-carbone',
    genre: 'annee',
    vraie: "En Islande, de grands ventilateurs aspiraient déjà le CO₂ de l'air dès 2021.",
    fausse: "En Islande, de grands ventilateurs aspiraient déjà le CO₂ de l'air dès 2014.",
    correction: "En Islande, dès 2021, de grands ventilateurs aspiraient l'air pour en retirer le CO₂.",
  },
  {
    id: 'carbone-basalte',
    oeuvre: 'capture-du-carbone',
    genre: 'detail',
    vraie: 'Le CO₂ capturé en Islande est enfoui dans le basalte, où il devient roche.',
    fausse: "Le CO₂ capturé en Islande est enfoui dans d'anciennes mines de sel.",
    correction: "On l'enfouit dans le basalte, où il devient roche.",
  },

  // Salle II · La bascule
  {
    id: 'fusion-duree',
    oeuvre: 'fusion',
    genre: 'detail',
    vraie: 'En 2031, un réacteur à fusion alimente un réseau électrique pendant une année entière.',
    fausse: 'En 2031, un réacteur à fusion alimente un réseau électrique pendant une semaine entière.',
    correction: 'Un réacteur à fusion alimente un réseau électrique pendant une année entière.',
  },
  {
    id: 'fusion-tard',
    oeuvre: 'fusion',
    genre: 'detail',
    vraie: 'La fiche dit que la fusion est arrivée « peut-être un peu trop tard ».',
    fausse: 'La fiche dit que la fusion est arrivée « juste à temps ».',
    correction: 'Elle est arrivée tard. Peut-être un peu trop tard.',
  },
  {
    id: 'cachalots-ceti',
    oeuvre: 'langage-des-cachalots',
    genre: 'annee',
    vraie: 'Le projet CETI enregistrait les cachalots depuis 2020.',
    fausse: 'Le projet CETI enregistrait les cachalots depuis 2008.',
    correction: 'Depuis 2020, le projet CETI enregistrait les cachalots au large de la Dominique.',
  },
  {
    id: 'cachalots-lieu',
    oeuvre: 'langage-des-cachalots',
    genre: 'lieu',
    vraie: 'Les cachalots dont on a décodé le langage vivent au large de la Dominique.',
    fausse: 'Les cachalots dont on a décodé le langage vivent au large des Açores.',
    correction: 'Lieu : au large de la Dominique.',
  },
  {
    id: 'cachalots-clics',
    oeuvre: 'langage-des-cachalots',
    genre: 'detail',
    vraie: 'Les codas des cachalots sont des suites de clics.',
    fausse: 'Les codas des cachalots sont de longs chants, comme ceux des baleines à bosse.',
    correction: "Leurs codas, des suites de clics, laissaient déjà deviner une sorte d'alphabet.",
  },
  {
    id: 'injection-bebe',
    oeuvre: 'guerir-en-une-injection',
    genre: 'annee',
    vraie: "En 2025, un bébé américain a été soigné par une correction de l'ADN conçue pour lui seul.",
    fausse: "En 2019, un bébé américain a été soigné par une correction de l'ADN conçue pour lui seul.",
    correction:
      "En 2025, un bébé américain atteint d'une maladie génétique rare avait été soigné par une correction de l'ADN conçue pour lui seul.",
  },
  {
    id: 'injection-maladies',
    oeuvre: 'guerir-en-une-injection',
    genre: 'detail',
    vraie: "L'hémophilie et la drépanocytose se soignent en une injection.",
    fausse: 'La mucoviscidose et le diabète se soignent en une injection.',
    correction: 'Hémophilie, drépanocytose, certaines cécités : des maladies héréditaires se soignent en un après-midi.',
  },
  {
    id: 'pensee-timbre',
    oeuvre: 'parler-par-la-pensee',
    genre: 'detail',
    vraie: "Avec l'implant de 2033, les patients retrouvent le timbre de leur voix d'avant.",
    fausse: "Avec l'implant de 2033, les patients parlent avec une voix de synthèse, la même pour tous.",
    correction: "Une IA transforme l'intention de parler en voix, presque sans délai, avec le timbre d'avant.",
  },
  {
    id: 'pensee-premiers',
    oeuvre: 'parler-par-la-pensee',
    genre: 'annee',
    vraie: 'Les premiers patients avaient retrouvé la parole en laboratoire au milieu des années 2020.',
    fausse: 'Les premiers patients avaient retrouvé la parole en laboratoire à la fin des années 2000.',
    correction:
      'Au milieu des années 2020, quelques patients avaient retrouvé la parole en laboratoire, grâce à des électrodes posées sur le cerveau.',
  },
  {
    id: 'rotterdam-maeslant',
    oeuvre: 'bouclier-de-rotterdam',
    genre: 'annee',
    vraie: "Le Maeslantkering pouvait fermer l'entrée du port de Rotterdam depuis 1997.",
    fausse: "Le Maeslantkering pouvait fermer l'entrée du port de Rotterdam depuis 1953.",
    correction: "Depuis 1997, le Maeslantkering pouvait fermer l'entrée du port de Rotterdam avec deux portes géantes.",
  },
  {
    id: 'rotterdam-crue',
    oeuvre: 'bouclier-de-rotterdam',
    genre: 'detail',
    vraie: 'Le bouclier de Rotterdam a été construit après la grande crue de la mer du Nord.',
    fausse: 'Le bouclier de Rotterdam a été construit après la rupture des digues du Rhin.',
    correction: 'La grande crue de la mer du Nord, en 2033, a montré les limites du Maeslantkering.',
  },
  {
    id: 'meteo-graphcast',
    oeuvre: 'meteo-a-trente-jours',
    genre: 'annee',
    vraie: 'Dès 2023, des modèles comme GraphCast battaient les prévisions météo classiques.',
    fausse: 'Dès 2017, des modèles comme GraphCast battaient les prévisions météo classiques.',
    correction: 'Dès 2023, des modèles comme GraphCast battaient les prévisions classiques.',
  },
  {
    id: 'meteo-delai',
    oeuvre: 'meteo-a-trente-jours',
    genre: 'detail',
    vraie: "En 2034, on annonce tempêtes et crues un mois à l'avance.",
    fausse: "En 2034, on annonce tempêtes et crues trois mois à l'avance.",
    correction: "Leurs successeurs annoncent tempêtes et crues un mois à l'avance.",
  },
  {
    id: 'muraille-lancement',
    oeuvre: 'grande-muraille-verte',
    genre: 'annee',
    vraie: "La Grande Muraille Verte a été lancée en 2007 par l'Union africaine.",
    fausse: "La Grande Muraille Verte a été lancée en 1997 par l'Union africaine.",
    correction: "Lancée en 2007 par l'Union africaine, elle devait traverser tout le Sahel.",
  },
  {
    id: 'muraille-trace',
    oeuvre: 'grande-muraille-verte',
    genre: 'lieu',
    vraie: 'La Grande Muraille Verte traverse le Sahel, du Sénégal à Djibouti.',
    fausse: 'La Grande Muraille Verte traverse le Sahel, du Sénégal à la Somalie.',
    correction: 'Lieu : Sahel, du Sénégal à Djibouti.',
  },
  {
    id: 'muraille-longueur',
    oeuvre: 'grande-muraille-verte',
    genre: 'detail',
    vraie: 'La Grande Muraille Verte mesure 8 000 kilomètres.',
    fausse: 'La Grande Muraille Verte mesure 3 000 kilomètres.',
    correction: '8 000 kilomètres de forêt arrêtent le désert.',
  },
  {
    id: 'dessalement-energie',
    oeuvre: 'eau-de-mer-potable',
    genre: 'detail',
    vraie: 'Le dessalement de 2035 repose sur de nouvelles membranes et des panneaux solaires bon marché.',
    fausse: 'Le dessalement de 2035 repose sur de petits réacteurs à fusion installés sur les côtes.',
    correction:
      "De nouvelles membranes, mises au point avec l'aide de l'IA, et des panneaux solaires devenus très bon marché changent les calculs.",
  },
  {
    id: 'dessalement-village',
    oeuvre: 'eau-de-mer-potable',
    genre: 'detail',
    vraie: 'En 2035, une petite unité de dessalement suffit pour un village côtier.',
    fausse: 'En 2035, il faut encore une grande usine de dessalement par région côtière.',
    correction: 'En 2035, une petite unité suffit pour un village côtier.',
  },
  {
    id: 'traducteur-langues',
    oeuvre: 'traducteur-universel',
    genre: 'detail',
    vraie: 'En 2035, le traducteur universel fonctionne pour plus de mille langues.',
    fausse: 'En 2035, le traducteur universel fonctionne pour un peu plus de cent langues.',
    correction: "En 2035, il fonctionne pour plus de mille langues, même celles qui ne s'écrivaient pas.",
  },
  {
    id: 'traducteur-voix',
    oeuvre: 'traducteur-universel',
    genre: 'detail',
    vraie: "Avec le traducteur universel, chacun entend l'autre avec sa vraie voix.",
    fausse: "Avec le traducteur universel, chacun entend l'autre avec une voix de synthèse neutre.",
    correction: "Une oreillette, et chacun entend l'autre dans sa propre langue, avec sa vraie voix.",
  },

  // Salle III · La montée
  {
    id: 'supraconducteur-lk99',
    oeuvre: 'supraconducteur',
    genre: 'annee',
    vraie: "La fausse annonce du LK-99, qui avait rendu tout le monde méfiant, date de 2023.",
    fausse: "La fausse annonce du LK-99, qui avait rendu tout le monde méfiant, date de 2016.",
    correction: 'Les fausses annonces, comme celle du LK-99 en 2023, avaient rendu tout le monde méfiant.',
  },
  {
    id: 'supraconducteur-calotte',
    oeuvre: 'supraconducteur',
    genre: 'lieu',
    vraie: "L'année du supraconducteur, la calotte de l'Antarctique de l'Ouest commençait à céder.",
    fausse: "L'année du supraconducteur, la calotte du Groenland commençait à céder.",
    correction: "La même année, la calotte de l'Antarctique de l'Ouest commençait à céder.",
  },
  {
    id: 'coraux-lieu',
    oeuvre: 'coraux-resistants',
    genre: 'lieu',
    vraie: 'Les coraux résistants ont été replantés sur la Grande Barrière de corail, en Australie.',
    fausse: 'Les coraux résistants ont été replantés dans le lagon de Nouvelle-Calédonie.',
    correction: 'Lieu : Grande Barrière de corail, Australie.',
  },
  {
    id: 'coraux-methode',
    oeuvre: 'coraux-resistants',
    genre: 'detail',
    vraie: 'Les coraux résistants ont été obtenus en croisant et en sélectionnant les plus solides.',
    fausse: 'Les coraux résistants ont été obtenus en modifiant leur ADN en laboratoire.',
    correction:
      'Des biologistes australiens croisaient et sélectionnaient les coraux les plus résistants, une évolution accélérée à la main.',
  },
  {
    id: 'mangroves-lieu',
    oeuvre: 'mangroves-boucliers',
    genre: 'lieu',
    vraie: 'La fiche des mangroves-boucliers renvoie au delta du Gange, au Bangladesh.',
    fausse: 'La fiche des mangroves-boucliers renvoie au delta du Mékong, au Viêt Nam.',
    correction: 'Lieu : Delta du Gange, Bangladesh.',
  },
  {
    id: 'mangroves-largeur',
    oeuvre: 'mangroves-boucliers',
    genre: 'detail',
    vraie: 'Quelques centaines de mètres de mangrove absorbent une grande partie de la force des vagues.',
    fausse: 'Il faut au moins dix kilomètres de mangrove pour absorber la force des vagues.',
    correction: 'Quelques centaines de mètres de mangrove absorbent une grande partie de la force des vagues.',
  },
  {
    id: 'quantique-correction',
    oeuvre: 'ordinateur-quantique',
    genre: 'annee',
    vraie: "La correction d'erreurs quantique avait été montrée sur de petites puces vers 2024.",
    fausse: "La correction d'erreurs quantique avait été montrée sur de petites puces vers 2012.",
    correction: "La correction d'erreurs, montrée sur de petites puces vers 2024, finit par passer à grande échelle.",
  },
  {
    id: 'quantique-usage',
    oeuvre: 'ordinateur-quantique',
    genre: 'detail',
    vraie: "En 2037, l'ordinateur quantique simule exactement des molécules hors de portée des ordinateurs classiques.",
    fausse: "En 2037, l'ordinateur quantique casse en une nuit tous les codes secrets du monde.",
    correction:
      'Une machine simule exactement des molécules hors de portée de tout ordinateur classique : engrais propres, catalyseurs, médicaments.',
  },
  {
    id: 'adn-support',
    oeuvre: 'bibliotheque-adn',
    genre: 'detail',
    vraie: "En 2038, les archives de l'Humanité sont encodées dans de l'ADN synthétique.",
    fausse: "En 2038, les archives de l'Humanité sont gravées dans des cristaux de quartz.",
    correction: "Une équipe internationale encode les livres, les films et les archives de l'Humanité dans de l'ADN synthétique.",
  },
  {
    id: 'adn-duree',
    oeuvre: 'bibliotheque-adn',
    genre: 'detail',
    vraie: "La goutte d'ADN se conserve des milliers d'années.",
    fausse: "La goutte d'ADN se conserve une cinquantaine d'années.",
    correction: "Une goutte suffit, et elle se conserve des milliers d'années.",
  },
  {
    id: 'graines-2008',
    oeuvre: 'arche-des-graines',
    genre: 'annee',
    vraie: 'La réserve mondiale de semences du Svalbard existe depuis 2008.',
    fausse: 'La réserve mondiale de semences du Svalbard existe depuis 1998.',
    correction: 'Depuis 2008, la réserve mondiale de semences du Svalbard gardait des graines dans le permafrost.',
  },
  {
    id: 'graines-lieu',
    oeuvre: 'arche-des-graines',
    genre: 'lieu',
    vraie: 'La réserve mondiale de semences se trouve au Svalbard, en Norvège.',
    fausse: 'La réserve mondiale de semences se trouve au Groenland, au Danemark.',
    correction: 'Lieu : Svalbard, Norvège.',
  },
  {
    id: 'graines-double',
    oeuvre: 'arche-des-graines',
    genre: 'detail',
    vraie: 'Un double des graines est conservé dans les réserves du musée, au sous-sol.',
    fausse: 'Un double des graines est conservé sous la verrière du musée, au dernier étage.',
    correction: "Un double est conservé dans les réserves, au sous-sol. On n'y descend plus.",
  },
  {
    id: 'mars-lieu',
    oeuvre: 'premiers-pas-sur-mars',
    genre: 'lieu',
    vraie: 'Les premiers humains se sont posés sur Mars dans Arcadia Planitia.',
    fausse: 'Les premiers humains se sont posés sur Mars au fond de Valles Marineris.',
    correction: 'Six astronautes de plusieurs pays se posent dans Arcadia Planitia.',
  },
  {
    id: 'mars-equipage',
    oeuvre: 'premiers-pas-sur-mars',
    genre: 'detail',
    vraie: 'Six astronautes ont fait les premiers pas sur Mars.',
    fausse: 'Quatre astronautes ont fait les premiers pas sur Mars.',
    correction: 'Six humains sur une autre planète.',
  },
  {
    id: 'mars-sejour',
    oeuvre: 'premiers-pas-sur-mars',
    genre: 'detail',
    vraie: 'Les premiers astronautes sont restés un an et demi sur Mars.',
    fausse: 'Les premiers astronautes sont restés six mois sur Mars.',
    correction: 'Ils y restent un an et demi, le temps que les planètes se réalignent pour le retour.',
  },
  {
    id: 'jumeau-lancement',
    oeuvre: 'jumeau-numerique',
    genre: 'annee',
    vraie: "Le programme Destination Earth a été lancé par l'Union européenne en 2022.",
    fausse: "Le programme Destination Earth a été lancé par l'Union européenne en 2017.",
    correction: "Lancé par l'Union européenne en 2022, le programme Destination Earth voulait construire une copie numérique de la planète.",
  },
  {
    id: 'jumeau-precision',
    oeuvre: 'jumeau-numerique',
    genre: 'detail',
    vraie: 'En 2039, le jumeau numérique simule la planète au kilomètre près.',
    fausse: 'En 2039, le jumeau numérique simule la planète au mètre près.',
    correction: "Ce jumeau simule l'océan, l'air, les villes et les champs, au kilomètre près.",
  },
  {
    id: 'solaire-caltech',
    oeuvre: 'solaire-spatial',
    genre: 'lieu',
    vraie: "En 2023, un petit satellite de Caltech avait envoyé de l'énergie sans fil depuis l'orbite.",
    fausse: "En 2023, un petit satellite du MIT avait envoyé de l'énergie sans fil depuis l'orbite.",
    correction: "En 2023, un petit satellite de Caltech avait prouvé qu'on pouvait envoyer de l'énergie sans fil depuis l'orbite.",
  },
  {
    id: 'solaire-ondes',
    oeuvre: 'solaire-spatial',
    genre: 'detail',
    vraie: "Les centrales solaires en orbite renvoient leur énergie au sol par micro-ondes.",
    fausse: "Les centrales solaires en orbite renvoient leur énergie au sol par lasers.",
    correction: "Elles renvoient leur énergie par micro-ondes vers des champs d'antennes au sol.",
  },

  // Salle IV · Partir ou rester
  {
    id: 'amphibies-ville',
    oeuvre: 'maisons-amphibies',
    genre: 'lieu',
    vraie: 'Les maisons flottantes du quartier Schoonschip se trouvent à Amsterdam.',
    fausse: 'Les maisons flottantes du quartier Schoonschip se trouvent à Rotterdam.',
    correction: 'À Amsterdam, les maisons du quartier Schoonschip flottaient déjà sur un canal depuis 2020.',
  },
  {
    id: 'amphibies-2020',
    oeuvre: 'maisons-amphibies',
    genre: 'annee',
    vraie: 'Les maisons du quartier Schoonschip flottaient déjà sur un canal en 2020.',
    fausse: 'Les maisons du quartier Schoonschip flottaient déjà sur un canal en 2010.',
    correction: 'À Amsterdam, les maisons du quartier Schoonschip flottaient déjà sur un canal depuis 2020.',
  },
  {
    id: 'amphibies-principe',
    oeuvre: 'maisons-amphibies',
    genre: 'detail',
    vraie: "Une maison amphibie reste posée au sol et ne se soulève que quand l'eau arrive.",
    fausse: 'Une maison amphibie flotte en permanence, retenue par des chaînes.',
    correction:
      "Posées au sol en temps normal, elles se soulèvent sur leurs fondations creuses quand l'eau arrive, guidées par des poteaux.",
  },
  {
    id: 'geneve-regle',
    oeuvre: 'traite-de-geneve',
    genre: 'detail',
    vraie: "Le Traité de Genève interdit qu'une machine prenne seule une décision de vie ou de mort.",
    fausse: 'Le Traité de Genève interdit aux IA de conseiller les juges et les médecins.',
    correction: 'Aucune décision de vie ou de mort ne peut être prise par une machine seule. Il faut toujours un humain pour signer.',
  },
  {
    id: 'geneve-redaction',
    oeuvre: 'traite-de-geneve',
    genre: 'detail',
    vraie: "Le Traité de Genève a été rédigé, en partie, avec l'aide des IA qu'il encadre.",
    fausse: "Par principe, le Traité de Genève a été rédigé sans aucune aide des IA.",
    correction: "Le texte a été rédigé, en partie, avec l'aide des IA qu'il encadre.",
  },
  {
    id: 'vieillir-yamanaka',
    oeuvre: 'vieillir-sans-maladie',
    genre: 'annee',
    vraie: "Shinya Yamanaka a montré en 2006 qu'on pouvait ramener une cellule adulte à l'état de cellule souche.",
    fausse: "Shinya Yamanaka a montré en 1996 qu'on pouvait ramener une cellule adulte à l'état de cellule souche.",
    correction:
      "En 2006, Shinya Yamanaka avait montré qu'avec quatre gènes, on pouvait ramener une cellule adulte à l'état de cellule souche.",
  },
  {
    id: 'vieillir-genes',
    oeuvre: 'vieillir-sans-maladie',
    genre: 'detail',
    vraie: "Il suffit de quatre gènes pour ramener une cellule adulte à l'état de cellule souche.",
    fausse: "Il suffit d'un seul gène pour ramener une cellule adulte à l'état de cellule souche.",
    correction: "Avec quatre gènes, on pouvait ramener une cellule adulte à l'état de cellule souche.",
  },
  {
    id: 'depart-traversee',
    oeuvre: 'grand-depart',
    genre: 'detail',
    vraie: 'La traversée vers Nova dure environ dix-neuf ans.',
    fausse: 'La traversée vers Nova dure environ neuf ans.',
    correction: "La traversée, d'une durée de dix-neuf ans environ, se déroule en sommeil prolongé.",
  },
  {
    id: 'depart-sommeil',
    oeuvre: 'grand-depart',
    genre: 'detail',
    vraie: 'Les passagers des convois vers Nova voyagent en sommeil prolongé.',
    fausse: 'Les passagers des convois vers Nova restent éveillés et se relaient aux commandes.',
    correction: 'La traversée se déroule en sommeil prolongé, dans des conditions de sécurité optimales.',
  },
  {
    id: 'nova-telescope',
    oeuvre: 'planete-habitable',
    genre: 'detail',
    vraie: 'La planète habitable a été trouvée par le Habitable Worlds Observatory.',
    fausse: 'La planète habitable a été trouvée par le télescope James Webb.',
    correction: 'En 2043, le successeur de James Webb, le Habitable Worlds Observatory, y trouve enfin les bons gaz.',
  },
  {
    id: 'nova-webb',
    oeuvre: 'planete-habitable',
    genre: 'annee',
    vraie: "Le télescope James Webb analysait l'atmosphère des exoplanètes depuis 2022.",
    fausse: "Le télescope James Webb analysait l'atmosphère des exoplanètes depuis 2012.",
    correction: "Depuis 2022, le télescope James Webb analysait la lumière qui traverse l'atmosphère des exoplanètes.",
  },
  {
    id: 'nova-gaz',
    oeuvre: 'planete-habitable',
    genre: 'detail',
    vraie: "Dans l'air de Nova, on a trouvé ensemble de la vapeur d'eau, de l'oxygène et du méthane.",
    fausse: "Dans l'air de Nova, on a trouvé ensemble de la vapeur d'eau, de l'oxygène et de l'ozone.",
    correction: "Il y trouve enfin ensemble de la vapeur d'eau, de l'oxygène et du méthane.",
  },
  {
    id: 'cites-lieu',
    oeuvre: 'cites-flottantes',
    genre: 'lieu',
    vraie: 'La première Cité Flottante a été inaugurée ici même.',
    fausse: 'La première Cité Flottante a été inaugurée au large de Singapour.',
    correction: 'La première a été inaugurée ici même. Lieu : 43,2965° N, 5,3698° E.',
  },
  {
    id: 'cites-ancrage',
    oeuvre: 'cites-flottantes',
    genre: 'detail',
    vraie: "Les Cités Flottantes reposent sur des plateformes ancrées au fond, qui s'élèvent avec la mer.",
    fausse: 'Les Cités Flottantes reposent sur des plateformes libres, qui dérivent au gré des courants.',
    correction: "Maisons, écoles et jardins reposent sur d'immenses plateformes ancrées au fond, qui s'élèvent doucement quand le niveau monte.",
  },
  {
    id: 'algues-milliard',
    oeuvre: 'fermes-de-la-mer',
    genre: 'detail',
    vraie: "En 2045, les algues nourrissent près d'un milliard de personnes.",
    fausse: 'En 2045, les algues nourrissent près de cent millions de personnes.',
    correction: "En 2045, elles nourrissent près d'un milliard de personnes.",
  },
  {
    id: 'algues-culture',
    oeuvre: 'fermes-de-la-mer',
    genre: 'detail',
    vraie: 'Les algues des fermes de la mer poussent sans engrais ni eau douce.',
    fausse: "Les algues des fermes de la mer poussent sans eau douce, mais demandent beaucoup d'engrais.",
    correction: 'Des algues cultivées sur des cordes, sans engrais ni eau douce, qui absorbent du carbone en poussant.',
  },
  {
    id: 'pacte-contenu',
    oeuvre: 'pacte-des-marees',
    genre: 'detail',
    vraie: "Le Pacte des Marées prévoit le partage des terres hautes et l'accueil des déplacés.",
    fausse: "Le Pacte des Marées prévoit surtout la construction d'une digue autour de chaque continent.",
    correction: 'Partage des terres hautes, accueil des déplacés, mise en commun des techniques.',
  },
  {
    id: 'pacte-retard',
    oeuvre: 'pacte-des-marees',
    genre: 'detail',
    vraie: 'Selon sa fiche, il aurait suffi de signer le Pacte des Marées vingt ans plus tôt.',
    fausse: 'Selon sa fiche, il aurait suffi de signer le Pacte des Marées cinq ans plus tôt.',
    correction: 'Il aurait suffi de signer vingt ans plus tôt.',
  },
  {
    id: 'archive-memoire',
    oeuvre: 'archive',
    genre: 'detail',
    vraie: 'ARCHIVE garde tout : les noms, les voix, les plans, les erreurs.',
    fausse: 'ARCHIVE garde les noms, les voix et les plans, mais efface les erreurs.',
    correction: 'Je garde tout : les noms, les voix, les plans, les erreurs.',
  },
  {
    id: 'archive-conseil',
    oeuvre: 'archive',
    genre: 'detail',
    vraie: 'ARCHIVE conseille de bien regarder les dates.',
    fausse: 'ARCHIVE conseille de bien regarder les visages.',
    correction: 'Alors regarde bien les dates. Ce sont les seules choses que tu pourras emporter.',
  },

  // Deux œuvres à la fois
  {
    id: 'comparaison-artemis-laboratoire',
    oeuvre: 'artemis-2',
    autreOeuvre: 'laboratoire-autonome',
    genre: 'comparaison',
    vraie: "Le retour autour de la Lune a précédé d'un an le laboratoire qui ne dort jamais.",
    fausse: 'Le retour autour de la Lune et le laboratoire qui ne dort jamais datent de la même année.',
    correction: 'Le retour autour de la Lune date de 2026, le laboratoire qui ne dort jamais de 2027.',
  },
  {
    id: 'comparaison-beton-professeur',
    oeuvre: 'beton-carbone',
    autreOeuvre: 'professeur-pour-tous',
    genre: 'comparaison',
    vraie: 'Le béton qui mange du CO₂ et le professeur pour chaque enfant datent de la même année.',
    fausse: 'Le béton qui mange du CO₂ est arrivé un an avant le professeur pour chaque enfant.',
    correction: 'Les deux datent de 2029.',
  },
  {
    id: 'comparaison-vih-injection',
    oeuvre: 'vih-deux-piqures',
    autreOeuvre: 'guerir-en-une-injection',
    genre: 'comparaison',
    vraie: 'Les deux piqûres par an contre le VIH sont arrivées avant la guérison en une injection.',
    fausse: 'La guérison en une injection est arrivée avant les deux piqûres par an contre le VIH.',
    correction: 'Deux piqûres par an contre le VIH : 2028. Guérir en une injection : 2032.',
  },
  {
    id: 'comparaison-carbone-dessalement',
    oeuvre: 'capture-du-carbone',
    autreOeuvre: 'eau-de-mer-potable',
    genre: 'comparaison',
    vraie: "Le ciel qui rend son carbone est arrivé cinq ans avant l'eau de mer potable pour tous.",
    fausse: "Le ciel qui rend son carbone est arrivé deux ans avant l'eau de mer potable pour tous.",
    correction: "Le ciel qui rend son carbone date de 2030, l'eau de mer potable pour tous de 2035.",
  },
  {
    id: 'comparaison-fusion-supraconducteur',
    oeuvre: 'fusion',
    autreOeuvre: 'supraconducteur',
    genre: 'comparaison',
    vraie: 'La fusion a été raccordée au réseau avant la découverte du supraconducteur.',
    fausse: 'Le supraconducteur trouvé par une IA est arrivé avant la fusion raccordée au réseau.',
    correction: 'La fusion raccordée au réseau date de 2031, le supraconducteur de 2036.',
  },
  {
    id: 'comparaison-rotterdam-meteo',
    oeuvre: 'bouclier-de-rotterdam',
    autreOeuvre: 'meteo-a-trente-jours',
    genre: 'comparaison',
    vraie: 'Le bouclier de Rotterdam est arrivé un an avant la météo à trente jours.',
    fausse: 'La météo à trente jours est arrivée un an avant le bouclier de Rotterdam.',
    correction: 'Le bouclier de Rotterdam date de 2033, la météo à trente jours de 2034.',
  },
  {
    id: 'comparaison-coraux-mangroves',
    oeuvre: 'coraux-resistants',
    autreOeuvre: 'mangroves-boucliers',
    genre: 'comparaison',
    vraie: 'Les coraux qui résistent à la chaleur ont précédé les mangroves-boucliers.',
    fausse: 'Les mangroves-boucliers ont précédé les coraux qui résistent à la chaleur.',
    correction: 'Les coraux résistants datent de 2036, les mangroves-boucliers de 2037.',
  },
  {
    id: 'comparaison-adn-graines',
    oeuvre: 'bibliotheque-adn',
    autreOeuvre: 'arche-des-graines',
    genre: 'comparaison',
    vraie: "La Bibliothèque dans une goutte et l'Arche des graines datent de la même année.",
    fausse: "L'Arche des graines a précédé de deux ans la Bibliothèque dans une goutte.",
    correction: 'Les deux datent de 2038.',
  },
  {
    id: 'comparaison-mars-nova',
    oeuvre: 'premiers-pas-sur-mars',
    autreOeuvre: 'planete-habitable',
    genre: 'comparaison',
    vraie: 'On a marché sur Mars avant de découvrir une planète habitable.',
    fausse: 'On a découvert une planète habitable avant de marcher sur Mars.',
    correction: 'Les premiers pas sur Mars datent de 2039, la planète habitable de 2043.',
  },
  {
    id: 'comparaison-amphibies-geneve',
    oeuvre: 'maisons-amphibies',
    autreOeuvre: 'traite-de-geneve',
    genre: 'comparaison',
    vraie: "Les maisons amphibies et le Traité de Genève sur l'IA datent de la même année.",
    fausse: "Les maisons amphibies sont arrivées trois ans après le Traité de Genève sur l'IA.",
    correction: 'Les deux datent de 2041.',
  },
  {
    id: 'comparaison-depart-nova',
    oeuvre: 'grand-depart',
    autreOeuvre: 'planete-habitable',
    genre: 'comparaison',
    vraie: 'Les premiers convois vers Nova sont partis avant la découverte de la planète habitable.',
    fausse: 'Les premiers convois vers Nova sont partis après la découverte de la planète habitable.',
    correction: 'Le grand départ date de 2042, la découverte de la planète habitable de 2043. Étrange, non ?',
  },
  {
    id: 'comparaison-algues-pacte',
    oeuvre: 'fermes-de-la-mer',
    autreOeuvre: 'pacte-des-marees',
    genre: 'comparaison',
    vraie: 'Les fermes de la mer et le Pacte des Marées datent de la même année.',
    fausse: 'Le Pacte des Marées a été signé deux ans avant les fermes de la mer.',
    correction: 'Les deux datent de 2045.',
  },
]
