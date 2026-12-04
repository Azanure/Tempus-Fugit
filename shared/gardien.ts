export const NOM_DU_GARDIEN = 'Le Gardien'

export const DEMANDER_DES_BILLETS = 'billets'
export const OUVRIR_LA_BOUTIQUE = 'boutique'
export const FIN_DU_DIALOGUE = 'fin'

// La première rencontre commence ici ; ensuite, le gardien reprend à « accueil ».
export const PREMIERE_REPLIQUE = 'bienvenue'
export const REPLIQUE_HABITUELLE = 'accueil'

export type ChoixDeReponse = {
  texte: string
  suivant: string
}

export type Replique = {
  texte: string
  choix: ChoixDeReponse[]
}

const RETOUR: ChoixDeReponse = { texte: 'Revenir à mes questions.', suivant: REPLIQUE_HABITUELLE }

export const DIALOGUE: Record<string, Replique> = {
  bienvenue: {
    texte:
      "Ah, un visiteur. Bienvenue au Musée des Réussites de l'Humanité. " +
      "Je suis le gardien : c'est moi qui veille sur les salles.",
    choix: [{ texte: "Qu'y a-t-il à voir ici ?", suivant: 'presentation' }],
  },

  presentation: {
    texte:
      'Vingt ans de découvertes, de 2026 à 2046. Trente-six œuvres, réparties dans quatre salles : ' +
      'une par époque.',
    choix: [{ texte: 'Par où commencer ?', suivant: 'parcours' }],
  },

  parcours: {
    texte:
      'Par la salle I : la porte de gauche, au fond du hall. Ensuite, suis les années. ' +
      "Chaque œuvre garde une épreuve. Réussis-la, et l'œuvre suivante s'ouvrira.",
    choix: [{ texte: 'Et les œuvres sous un voile ?', suivant: 'voiles' }],
  },

  voiles: {
    texte:
      'Un billet suffit pour lever un voile. Les épreuves en rapportent, les tables du casino aussi, ' +
      "de l'autre côté du hall. Et si tu n'en as plus, viens me voir : je t'en redonnerai.",
    choix: [{ texte: 'Et le pupitre, au fond du casino ?', suivant: 'pupitreDeLAccueil' }],
  },

  pupitreDeLAccueil: {
    texte:
      "Le Pupitre de l'Avenir. Garde-le pour la fin de ta visite : tu comprendras mieux ce qu'il montre. " +
      "Allez, va. Les salles t'attendent.",
    choix: [
      { texte: 'Merci. Je commence la visite.', suivant: FIN_DU_DIALOGUE },
      { texte: "J'ai d'autres questions.", suivant: REPLIQUE_HABITUELLE },
    ],
  },

  accueil: {
    texte: "Bienvenue, voyageur. Peu de gens arrivent encore jusqu'ici.",
    choix: [
      { texte: 'Que dois-je faire ici ?', suivant: 'presentation' },
      { texte: 'Où sommes-nous ?', suivant: 'lieu' },
      { texte: "Qu'est-ce que ce musée ?", suivant: 'musee' },
      { texte: 'Que vends-tu ?', suivant: OUVRIR_LA_BOUTIQUE },
      { texte: "Je n'ai plus de billets.", suivant: DEMANDER_DES_BILLETS },
      { texte: 'Au revoir.', suivant: FIN_DU_DIALOGUE },
    ],
  },

  lieu: {
    texte:
      "Au Musée des Réussites de l'Humanité. Autour, la mer, aussi loin qu'on voit. " +
      'Pour le reste, les salles te raconteront mieux que moi.',
    choix: [
      { texte: 'Le reste ?', suivant: 'reste' },
      RETOUR,
    ],
  },

  reste: {
    texte:
      "Le niveau a encore monté cette nuit. Mais ne t'inquiète pas : ici, on a toujours pied.",
    choix: [RETOUR],
  },

  musee: {
    texte:
      "Tout ce que l'Humanité a réussi entre 2026 et 2046 est exposé dans ces salles. " +
      'Certaines œuvres sont voilées : un billet suffit pour les découvrir.',
    choix: [
      { texte: 'Où trouver des billets ?', suivant: 'gagner' },
      { texte: 'Et ces tables de jeu ?', suivant: 'casino' },
      { texte: 'En quelle année sommes-nous ?', suivant: 'annee' },
      RETOUR,
    ],
  },

  gagner: {
    texte:
      'Auprès des œuvres. Chacune garde une épreuve. Réussis-la, elle te paiera en billets. ' +
      "Termine une salle entière, elle sera plus généreuse. Et quand tu n'en as plus, je t'en redonne.",
    choix: [RETOUR],
  },

  casino: {
    texte:
      'La Roue des Marées tourne toujours. Plus loin, on joue à « Vingt ans », ' +
      "et ARCHIVE tient sa table : elle affirme, tu mises. Moi, je n'y joue plus. J'ai déjà tout perdu une fois.",
    choix: [
      { texte: 'Et le pupitre, au fond ?', suivant: 'pupitre' },
      RETOUR,
    ],
  },

  pupitre: {
    texte:
      "Le Pupitre de l'Avenir. Là-bas, on joue avec l'avenir : on rembobine le monde jusqu'en 2026, " +
      "et on fait apparaître les inventions une à une. Regarde bien ce qu'elles ont coûté.",
    choix: [RETOUR],
  },

  annee: {
    texte:
      'Nous sommes en 2046. Ou en 2047, peut-être. ' +
      "Je ne compte plus vraiment les années depuis que je ne descends plus.",
    choix: [
      { texte: 'Descendre où ?', suivant: 'descendre' },
      RETOUR,
    ],
  },

  descendre: {
    texte:
      "J'ai dit ça, moi ? Tu as dû mal entendre. " +
      "Et ne t'approche pas trop des marches, sur la terrasse. Elles sont glissantes.",
    choix: [RETOUR],
  },
}

// Une fois toute l'histoire connue, le gardien n'a plus rien à cacher.
export const ACCUEIL_APRES_LA_FIN =
  "Te revoilà. Maintenant, tu sais pourquoi je ne descends plus. Reste autant que tu veux : j'ai de la place."

export const REPONSES_AUX_BILLETS = {
  donnes:
    "Tiens, en voici quelques-uns. Reviens dès que tu n'en as plus : je ne les compte pas.",
  ilEnResteEncore: "Tu en as encore. Reviens me voir quand tu n'en auras plus : je t'en donnerai aussitôt.",
}
