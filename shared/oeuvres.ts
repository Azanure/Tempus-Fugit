import type { Oeuvre } from './types'

export const OEUVRES: Oeuvre[] = [
  // Salle I · Le sursaut (2026 – 2030)
  {
    id: 'artemis-2',
    annee: 2026,
    salle: 'sursaut',
    forme: 'capsuleLunaire',
    voilee: false,
    titre: 'Retour autour de la Lune',
    categorie: 'Espace',
    resume: 'Des humains revoient la face cachée de la Lune, pour la première fois depuis 1972.',
    histoire:
      'En avril 2026, trois Américains et un Canadien font le tour de la Lune à bord de la capsule ' +
      "Orion, sans s'y poser. C'est la mission Artemis II. Pour la première fois depuis Apollo 17, " +
      'des yeux humains voient la face cachée de près. Personne ne le savait encore, ' +
      'mais vingt années de départs commençaient ce jour-là.',
    lieu: 'Centre spatial Kennedy, Floride',
  },
  {
    id: 'laboratoire-autonome',
    annee: 2027,
    salle: 'sursaut',
    forme: 'laboratoire',
    voilee: true,
    titre: 'Le laboratoire qui ne dort jamais',
    categorie: 'Intelligence artificielle',
    resume: 'Des IA et des robots mènent seuls leurs expériences : un an de recherche en une semaine.',
    histoire:
      "Des bras robotisés préparent les échantillons, une IA lit les résultats et choisit l'expérience " +
      'suivante, jour et nuit. Les premiers prototypes existaient dès le début des années 2020, ' +
      "à Liverpool ou à Berkeley. En 2027, ils deviennent assez fiables pour qu'on leur confie " +
      'de vrais programmes de recherche. Une bonne partie des œuvres de ce musée est sortie de leurs paillasses.',
  },
  {
    id: 'batterie-au-sel',
    annee: 2027,
    salle: 'sursaut',
    forme: 'batterie',
    voilee: false,
    titre: 'La batterie au sel',
    categorie: 'Énergie',
    resume: 'Une batterie sans lithium, bon marché, qui ne prend pas feu.',
    histoire:
      'Le sodium est partout : dans le sel de cuisine, dans la mer. Les batteries sodium-ion, déjà ' +
      'fabriquées en Chine au milieu des années 2020, deviennent en 2027 assez puissantes et assez ' +
      'bon marché pour équiper les voitures et les réseaux. Plus besoin de mines de lithium au bout ' +
      "du monde. L'électricité du soleil peut enfin attendre la nuit.",
  },
  {
    id: 'fin-du-paludisme',
    annee: 2028,
    salle: 'sursaut',
    forme: 'moustique',
    voilee: false,
    titre: 'La fin du paludisme',
    categorie: 'Santé',
    resume: 'La première grande maladie vaincue depuis la variole.',
    histoire:
      "Au début des années 2020, le paludisme tuait encore plus d'un demi-million de personnes par an, " +
      'surtout des enfants. Les vaccins RTS,S puis R21 ont ouvert la voie. Avec de nouveaux traitements ' +
      'et des cartes des épidémies calculées par IA, les cas reculent pays après pays. ' +
      "En 2028, on ne parle plus de lutte, mais d'élimination.",
  },
  {
    id: 'vih-deux-piqures',
    annee: 2028,
    salle: 'sursaut',
    forme: 'seringue',
    voilee: false,
    titre: 'Deux piqûres par an contre le VIH',
    categorie: 'Santé',
    resume: "Les nouvelles infections s'effondrent dans le monde entier.",
    histoire:
      'Le lénacapavir, une injection tous les six mois, protège presque totalement contre le VIH. ' +
      'Autorisé aux États-Unis en 2025, il restait trop cher pour les pays qui en avaient le plus besoin. ' +
      "Il a fallu des accords de fabrication à bas prix pour qu'il arrive partout. " +
      'À partir de 2028, la courbe des nouvelles infections plonge.',
  },
  {
    id: 'professeur-pour-tous',
    annee: 2029,
    salle: 'sursaut',
    forme: 'tuteur',
    voilee: false,
    titre: 'Un professeur pour chaque enfant',
    categorie: 'Intelligence artificielle',
    resume: 'Un tuteur IA gratuit, qui marche sans internet, dans toutes les langues.',
    histoire:
      "Un petit modèle d'IA, assez léger pour tourner sur un vieux téléphone, sans connexion. " +
      'Il explique, corrige, pose des questions et suit le rythme de chaque élève, dans sa langue. ' +
      "Dans les villages sans école ni réseau, des millions d'enfants apprennent à lire et à compter. " +
      'Beaucoup des ingénieurs des années 2040 ont commencé avec lui.',
  },
  {
    id: 'beton-carbone',
    annee: 2029,
    salle: 'sursaut',
    forme: 'beton',
    voilee: false,
    titre: 'Le béton qui mange du CO₂',
    categorie: 'Matériaux',
    resume: 'Le ciment, grand pollueur, se met à absorber du carbone.',
    histoire:
      'Le ciment produisait environ 8 % des émissions mondiales de CO₂. Des chercheurs ont appris ' +
      'à injecter du CO₂ capturé dans le béton frais, où il se change en pierre, et à remplacer une ' +
      "partie du clinker par de l'argile cuite. En 2029, ces recettes deviennent la règle sur les " +
      'grands chantiers. Les immeubles gardent le carbone au lieu de le rejeter.',
  },
  {
    id: 'organes-imprimes',
    annee: 2030,
    salle: 'sursaut',
    forme: 'organe',
    voilee: true,
    titre: "Des organes sans liste d'attente",
    categorie: 'Santé',
    resume: 'Des organes imprimés en 3D, prêts à être greffés.',
    histoire:
      'Chaque année, des milliers de malades mouraient en attendant un greffon. En 2030, des ' +
      'imprimantes déposent, couche après couche, les propres cellules du patient sur une structure ' +
      'qui se dissout ensuite. Une IA dessine les vaisseaux les plus fins, que personne ne savait ' +
      'reproduire. Le corps ne rejette pas ce qui vient de lui.',
  },
  {
    id: 'capture-du-carbone',
    annee: 2030,
    salle: 'sursaut',
    forme: 'captureCarbone',
    voilee: true,
    titre: 'Le ciel qui rend son carbone',
    categorie: 'Climat',
    resume: "Des usines aspirent le CO₂ de l'air à grande échelle.",
    histoire:
      "En Islande, dès 2021, de grands ventilateurs aspiraient l'air pour en retirer le CO₂ et " +
      "l'enfouir dans le basalte, où il devient roche. C'était cher, et minuscule face au problème. " +
      'En 2030, des filtres trouvés par IA font chuter les coûts et les usines se multiplient. ' +
      "Elles rendent au sol une partie de ce qu'on avait envoyé dans le ciel.",
    lieu: 'Hellisheiði, Islande',
  },

  // Salle II · La bascule (2031 – 2035)
  {
    id: 'fusion',
    annee: 2031,
    salle: 'bascule',
    forme: 'fusion',
    voilee: false,
    titre: 'La fusion raccordée au réseau',
    categorie: 'Énergie',
    resume: 'Une petite étoile domestiquée qui éclaire les villes.',
    histoire:
      'Après des décennies de promesses, un réacteur à fusion alimente un réseau électrique ' +
      "pendant une année entière. Une énergie abondante, sans carbone et presque sans déchets. " +
      'Elle est arrivée tard. Peut-être un peu trop tard.',
  },
  {
    id: 'langage-des-cachalots',
    annee: 2032,
    salle: 'bascule',
    forme: 'cachalot',
    voilee: true,
    titre: 'On parle aux cachalots',
    categorie: 'Intelligence artificielle',
    resume: "Une IA décode le langage des cachalots : nous ne sommes plus seuls à parler.",
    histoire:
      'Depuis 2020, le projet CETI enregistrait les cachalots au large de la Dominique. Leurs codas, ' +
      "des suites de clics, laissaient déjà deviner une sorte d'alphabet. En 2032, une IA entraînée " +
      'sur des millions de sons relie certaines séquences à des situations précises : un appel, ' +
      'une alerte, un nom. Pour une fois, nous avons écouté avant de parler.',
    lieu: 'Au large de la Dominique',
  },
  {
    id: 'guerir-en-une-injection',
    annee: 2032,
    salle: 'bascule',
    forme: 'helice',
    voilee: false,
    titre: 'Guérir en une injection',
    categorie: 'Santé',
    resume: "On corrige l'ADN directement dans le corps, en une seule dose.",
    histoire:
      "En 2025, un bébé américain atteint d'une maladie génétique rare avait été soigné par une " +
      "correction de l'ADN conçue pour lui seul. Sept ans plus tard, la méthode est courante : une " +
      "injection suffit pour porter l'outil jusqu'aux cellules malades. Hémophilie, drépanocytose, " +
      'certaines cécités : des maladies héréditaires se soignent en un après-midi.',
  },
  {
    id: 'parler-par-la-pensee',
    annee: 2033,
    salle: 'bascule',
    forme: 'cerveau',
    voilee: false,
    titre: 'Parler par la pensée',
    categorie: 'Neurosciences',
    resume: 'Un implant rend la parole aux personnes paralysées.',
    histoire:
      'Au milieu des années 2020, quelques patients avaient retrouvé la parole en laboratoire, grâce ' +
      "à des électrodes posées sur le cerveau. En 2033, l'implant devient assez petit et sûr pour être " +
      "posé en routine. Une IA transforme l'intention de parler en voix, presque sans délai, avec " +
      "le timbre d'avant. Des familles réentendent quelqu'un qu'elles croyaient perdu.",
  },
  {
    id: 'bouclier-de-rotterdam',
    annee: 2033,
    salle: 'bascule',
    forme: 'barrage',
    voilee: false,
    titre: 'Le bouclier de Rotterdam',
    categorie: 'Ingénierie',
    resume: 'Construit après la crue de 2033, il sauve un pays entier.',
    histoire:
      "Depuis 1997, le Maeslantkering pouvait fermer l'entrée du port de Rotterdam avec deux portes " +
      'géantes. La grande crue de la mer du Nord, en 2033, a montré ses limites. En quelques années, ' +
      'les Pays-Bas construisent une barrière plus haute et plus longue, pensée pour un siècle de ' +
      'montée des eaux. Elle a tenu longtemps.',
    lieu: 'Rotterdam, Pays-Bas',
  },
  {
    id: 'meteo-a-trente-jours',
    annee: 2034,
    salle: 'bascule',
    forme: 'meteo',
    voilee: true,
    titre: 'La météo à trente jours',
    categorie: 'Intelligence artificielle',
    resume: "On sait un mois à l'avance où l'eau va frapper.",
    histoire:
      'Dès 2023, des modèles comme GraphCast battaient les prévisions classiques, en quelques minutes ' +
      'au lieu de plusieurs heures de supercalculateur. Dix ans plus tard, leurs successeurs annoncent ' +
      "tempêtes et crues un mois à l'avance. On évacue à temps, on ferme les barrières la veille. " +
      "L'eau venait quand même, mais on savait où.",
  },
  {
    id: 'grande-muraille-verte',
    annee: 2034,
    salle: 'bascule',
    forme: 'arbres',
    voilee: false,
    titre: 'La Grande Muraille Verte',
    categorie: 'Environnement',
    resume: '8 000 kilomètres de forêt arrêtent le désert.',
    histoire:
      "Lancée en 2007 par l'Union africaine, elle devait traverser tout le Sahel, du Sénégal à " +
      "Djibouti. Faute d'argent, elle a longtemps avancé par morceaux. Avec des drones planteurs et " +
      'des cartes des sols faites par satellite, le chantier accélère au début des années 2030. ' +
      'En 2034, la bande est continue, et des villages abandonnés se repeuplent.',
    lieu: 'Sahel, du Sénégal à Djibouti',
  },
  {
    id: 'eau-de-mer-potable',
    annee: 2035,
    salle: 'bascule',
    forme: 'dessalement',
    voilee: false,
    titre: "L'eau de mer potable pour tous",
    categorie: 'Eau',
    resume: 'Le dessalement solaire devient presque gratuit.',
    histoire:
      "Dessaler l'eau de mer demandait beaucoup d'énergie, donc beaucoup d'argent. De nouvelles " +
      "membranes, mises au point avec l'aide de l'IA, et des panneaux solaires devenus très bon marché " +
      'changent les calculs. En 2035, une petite unité suffit pour un village côtier. ' +
      "La mer qui avançait sur les terres devenait aussi ce qu'on buvait.",
  },
  {
    id: 'traducteur-universel',
    annee: 2035,
    salle: 'bascule',
    forme: 'traducteur',
    voilee: true,
    titre: 'Le traducteur universel',
    categorie: 'Intelligence artificielle',
    resume: 'La barrière des langues disparaît.',
    histoire:
      "Une oreillette, et chacun entend l'autre dans sa propre langue, avec sa vraie voix, presque " +
      'en même temps. Les premiers essais dataient du milieu des années 2020. En 2035, il fonctionne ' +
      "pour plus de mille langues, même celles qui ne s'écrivaient pas. Les réfugiés de la mer, " +
      'de plus en plus nombreux, peuvent enfin se faire comprendre là où ils arrivent.',
  },

  // Salle III · La montée (2036 – 2040)
  {
    id: 'supraconducteur',
    annee: 2036,
    salle: 'montee',
    forme: 'levitation',
    voilee: true,
    titre: 'Le supraconducteur trouvé par une IA',
    categorie: 'Intelligence artificielle',
    resume: "De l'électricité sans pertes et des trains en lévitation.",
    histoire:
      "On cherchait depuis un siècle un matériau qui conduise l'électricité sans perte, à température " +
      'ambiante. Les fausses annonces, comme celle du LK-99 en 2023, avaient rendu tout le monde ' +
      'méfiant. En 2036, une IA qui a passé en revue des millions de structures en propose une qui ' +
      "fonctionne. La même année, la calotte de l'Antarctique de l'Ouest commençait à céder.",
  },
  {
    id: 'coraux-resistants',
    annee: 2036,
    salle: 'montee',
    forme: 'corail',
    voilee: false,
    titre: 'Les coraux qui résistent à la chaleur',
    categorie: 'Océans',
    resume: 'Des récifs entiers sauvés de la mort.',
    histoire:
      'Les vagues de chaleur marine blanchissaient les récifs les uns après les autres. Dès les ' +
      'années 2020, des biologistes australiens croisaient et sélectionnaient les coraux les plus ' +
      'résistants, une évolution accélérée à la main. En 2036, ces coraux élevés en nurserie sont ' +
      'replantés par millions. Une partie de la Grande Barrière reprend ses couleurs.',
    lieu: 'Grande Barrière de corail, Australie',
  },
  {
    id: 'mangroves-boucliers',
    annee: 2037,
    salle: 'montee',
    forme: 'mangrove',
    voilee: false,
    titre: 'Les mangroves-boucliers',
    categorie: 'Climat',
    resume: 'Des forêts côtières cassent les vagues mieux que le béton.',
    histoire:
      'Quelques centaines de mètres de mangrove absorbent une grande partie de la force des vagues, ' +
      "et elles repoussent seules après une tempête. Du Bangladesh à l'Indonésie, on en replante " +
      "des milliers de kilomètres, aux endroits exacts que désignent les modèles. Une digue s'use " +
      'avec le temps. Une forêt, elle, grandit.',
    lieu: 'Delta du Gange, Bangladesh',
  },
  {
    id: 'ordinateur-quantique',
    annee: 2037,
    salle: 'montee',
    forme: 'quantique',
    voilee: false,
    titre: "L'ordinateur quantique utile",
    categorie: 'Numérique',
    resume: "Il conçoit en une nuit des molécules qu'on cherchait depuis des décennies.",
    histoire:
      "Pendant des années, les ordinateurs quantiques faisaient trop d'erreurs pour servir. " +
      "La correction d'erreurs, montrée sur de petites puces vers 2024, finit par passer à grande " +
      'échelle. En 2037, une machine simule exactement des molécules hors de portée de tout ' +
      'ordinateur classique. Engrais propres, catalyseurs, médicaments : des décennies de recherche ' +
      'se règlent en une nuit.',
  },
  {
    id: 'bibliotheque-adn',
    annee: 2038,
    salle: 'montee',
    forme: 'goutte',
    voilee: true,
    titre: 'La Bibliothèque dans une goutte',
    categorie: 'Mémoire',
    resume: "Tout le savoir humain conservé dans quelques grammes d'ADN.",
    histoire:
      "Les serveurs chauffent, s'usent et prennent de la place. En 2038, une équipe internationale " +
      "encode les livres, les films et les archives de l'Humanité dans de l'ADN synthétique. " +
      "Une goutte suffit, et elle se conserve des milliers d'années. " +
      'On voulait être sûrs de ne rien oublier.',
  },
  {
    id: 'arche-des-graines',
    annee: 2038,
    salle: 'montee',
    forme: 'graines',
    voilee: false,
    titre: "L'Arche des graines",
    categorie: 'Alimentation',
    resume: "Les semences du monde entier mises à l'abri des eaux.",
    histoire:
      'Depuis 2008, la réserve mondiale de semences du Svalbard gardait dans le permafrost des graines ' +
      "venues de presque tous les pays. Quand le permafrost s'est mis à fondre, il a fallu, en 2038, " +
      "copier la collection dans d'autres abris, plus hauts. De quoi replanter toutes les cultures " +
      "du monde. Un double est conservé dans les réserves, au sous-sol. On n'y descend plus.",
    lieu: 'Svalbard, Norvège',
  },
  {
    id: 'premiers-pas-sur-mars',
    annee: 2039,
    salle: 'montee',
    forme: 'mars',
    voilee: true,
    titre: 'Les premiers pas sur Mars',
    categorie: 'Espace',
    resume: 'Six humains sur une autre planète.',
    histoire:
      'Après sept mois de voyage, six astronautes de plusieurs pays se posent dans Arcadia Planitia. ' +
      'Ils y restent un an et demi, le temps que les planètes se réalignent pour le retour. ' +
      'Mars était trop froide et trop loin pour accueillir tout le monde. Le soir, juste après le ' +
      "coucher du soleil, on la voit encore d'ici : un petit point rouge au-dessus de l'horizon.",
  },
  {
    id: 'jumeau-numerique',
    annee: 2039,
    salle: 'montee',
    forme: 'globe',
    voilee: false,
    titre: 'Le jumeau numérique de la Terre',
    categorie: 'Intelligence artificielle',
    resume: "Une copie de la planète pour tester l'avenir avant de le vivre.",
    histoire:
      "Lancé par l'Union européenne en 2022, le programme Destination Earth voulait construire une " +
      "copie numérique de la planète. En 2039, ce jumeau simule l'océan, l'air, les villes et les " +
      'champs, au kilomètre près. Les gouvernements y testent leurs décisions avant de les prendre. ' +
      "Il a montré très tôt où l'eau irait. On ne l'a pas toujours écouté.",
  },
  {
    id: 'solaire-spatial',
    annee: 2040,
    salle: 'montee',
    forme: 'satelliteSolaire',
    voilee: false,
    titre: "Le soleil livré depuis l'espace",
    categorie: 'Énergie',
    resume: "Des centrales en orbite envoient leur énergie jusqu'au sol.",
    histoire:
      "En 2023, un petit satellite de Caltech avait prouvé qu'on pouvait envoyer de l'énergie sans " +
      "fil depuis l'orbite. En 2040, de grandes centrales solaires tournent autour de la Terre, " +
      'éclairées en permanence. Elles renvoient leur énergie par micro-ondes vers des champs ' +
      "d'antennes au sol. Ni nuages, ni nuit : la production ne s'arrête jamais.",
  },

  // Salle IV · Partir ou rester (2041 – 2046)
  {
    id: 'maisons-amphibies',
    annee: 2041,
    salle: 'depart',
    forme: 'maisonAmphibie',
    voilee: false,
    titre: 'Les maisons amphibies',
    categorie: 'Urbanisme',
    resume: "Quand l'eau monte, la maison flotte.",
    histoire:
      'À Amsterdam, les maisons du quartier Schoonschip flottaient déjà sur un canal depuis 2020. ' +
      'Les maisons amphibies vont plus loin : posées au sol en temps normal, elles se soulèvent sur ' +
      "leurs fondations creuses quand l'eau arrive, guidées par des poteaux. En 2041, c'est la norme " +
      'dans les zones inondables. On ne déménage plus, on monte.',
    lieu: 'Amsterdam, Pays-Bas',
  },
  {
    id: 'traite-de-geneve',
    annee: 2041,
    salle: 'depart',
    forme: 'traite',
    voilee: false,
    titre: "Le Traité de Genève sur l'IA",
    categorie: 'Intelligence artificielle',
    resume: "Première loi mondiale : une IA ne décide jamais seule d'une vie humaine.",
    histoire:
      'Les IA conseillaient déjà les juges, les médecins et les armées. Après des années de ' +
      'négociations, presque tous les États signent à Genève un texte très court : aucune décision ' +
      'de vie ou de mort ne peut être prise par une machine seule. Il faut toujours un humain pour ' +
      "signer. Le texte a été rédigé, en partie, avec l'aide des IA qu'il encadre.",
    lieu: 'Genève, Suisse',
  },
  {
    id: 'vieillir-sans-maladie',
    annee: 2042,
    salle: 'depart',
    forme: 'cellule',
    voilee: false,
    titre: 'Vieillir sans maladie',
    categorie: 'Santé',
    resume: 'On rajeunit les cellules : la vieillesse devient soignable.',
    histoire:
      "En 2006, Shinya Yamanaka avait montré qu'avec quatre gènes, on pouvait ramener une cellule " +
      "adulte à l'état de cellule souche. Il a fallu plus de trente ans pour apprendre à ne la " +
      "rajeunir qu'à moitié, sans qu'elle oublie son rôle. En 2042, les premiers traitements " +
      "retardent l'arthrose, la cataracte et certaines démences. On vivrait plus longtemps. " +
      'Restait à savoir où.',
  },
  {
    id: 'grand-depart',
    annee: 2042,
    salle: 'depart',
    forme: 'fusee',
    voilee: true,
    titre: 'Le grand départ vers Nova',
    categorie: 'Espace',
    resume: 'Les premiers convois quittent la Terre.',
    histoire:
      "Conformément au Plan de transfert, les premiers convois quittent l'orbite terrestre en 2042. " +
      "Chaque passager est sélectionné, préparé et accompagné. La traversée, d'une durée de dix-neuf " +
      'ans environ, se déroule en sommeil prolongé, dans des conditions de sécurité optimales. ' +
      "Une nouvelle page s'ouvre pour l'Humanité. Tout s'est passé comme prévu.",
  },
  {
    id: 'planete-habitable',
    annee: 2043,
    salle: 'depart',
    forme: 'exoplanete',
    voilee: false,
    titre: 'Une planète habitable',
    categorie: 'Astronomie',
    resume: "De l'eau et de l'oxygène dans l'air d'une autre planète.",
    histoire:
      "Depuis 2022, le télescope James Webb analysait la lumière qui traverse l'atmosphère des " +
      'exoplanètes. En 2043, son successeur, le Habitable Worlds Observatory, y trouve enfin ' +
      "ensemble de la vapeur d'eau, de l'oxygène et du méthane, autour d'une étoile voisine. " +
      "Un monde où l'on pourrait respirer. C'est lui que nous appelons aujourd'hui Nova.",
  },
  {
    id: 'cites-flottantes',
    annee: 2044,
    salle: 'depart',
    forme: 'cite',
    voilee: true,
    titre: 'Les Cités Flottantes',
    categorie: 'Urbanisme',
    resume: 'Des quartiers entiers qui montent et descendent avec la mer.',
    histoire:
      "Plutôt que de lutter contre l'eau, des architectes ont appris à vivre avec elle. Maisons, " +
      "écoles et jardins reposent sur d'immenses plateformes ancrées au fond, qui s'élèvent " +
      'doucement quand le niveau monte. La première a été inaugurée ici même.',
    lieu: 'Ici même — 43,2965° N, 5,3698° E',
  },
  {
    id: 'fermes-de-la-mer',
    annee: 2045,
    salle: 'depart',
    forme: 'algues',
    voilee: false,
    titre: 'Nourrir un milliard avec la mer',
    categorie: 'Alimentation',
    resume: "Des champs d'algues remplacent les terres noyées.",
    histoire:
      'Les deltas, parmi les terres les plus fertiles du monde, ont été les premiers noyés. ' +
      'La réponse est venue de la mer : des algues cultivées sur des cordes, sans engrais ni eau ' +
      "douce, qui absorbent du carbone en poussant. En 2045, elles nourrissent près d'un milliard " +
      'de personnes. Par temps calme, on voit leurs bouées alignées depuis la terrasse.',
  },
  {
    id: 'pacte-des-marees',
    annee: 2045,
    salle: 'depart',
    forme: 'pacte',
    voilee: true,
    titre: 'Le Pacte des Marées',
    categorie: 'Société',
    resume: 'Tous les pays signent enfin le même accord. Trop tard ?',
    histoire:
      'Après des décennies de sommets sur le climat aux résultats timides, tous les pays signent le ' +
      'même texte : partage des terres hautes, accueil des déplacés, mise en commun des techniques. ' +
      'Presque toutes les solutions de ce musée y sont citées. La plupart existaient depuis longtemps. ' +
      'Il aurait suffi de signer vingt ans plus tôt.',
  },
  {
    id: 'archive',
    annee: 2046,
    salle: 'depart',
    forme: 'archive',
    voilee: true,
    titre: 'ARCHIVE',
    categorie: 'Intelligence artificielle',
    resume: "L'IA qui garde la mémoire de l'Humanité.",
    histoire:
      "Je garde tout : les noms, les voix, les plans, les erreurs. On m'a confié la mémoire de " +
      "l'Humanité pour qu'elle ne se perde pas. Tu marches vite, comme quelqu'un qui sait qu'il " +
      'va devoir repartir. Alors regarde bien les dates. Ce sont les seules choses que tu pourras emporter.',
  },
]

export function trouverOeuvre(id: string): Oeuvre | undefined {
  return OEUVRES.find((oeuvre) => oeuvre.id === id)
}
