// Les textes des deux fins. La première raconte la version du musée, la seconde ce qui s'est vraiment passé.

export type PageDeFin = {
  titre: string
  paragraphes: string[]
  // La page qui rappelle les indices semés dans le musée (shared/indices.ts).
  avecLesIndices?: boolean
}

export const FIN_DU_MUSEE = {
  surTitre: 'Fin de la visite',
  titre: 'Vous avez tout découvert',
  paragraphes: [
    "Trente-six réussites, vingt ans d'histoire : de la Lune revue en 2026 à ARCHIVE, qui en garde aujourd'hui la mémoire.",
    "Puis les humains sont partis explorer d'autres planètes. En 2042, les premiers convois ont pris la route de Nova.",
    "C'est ainsi que le musée raconte l'histoire. Le gardien, lui, n'a pas l'air de fêter quoi que ce soit.",
  ],
  suite:
    "Le Pupitre de l'Avenir vous attend, au fond du casino : rembobinez le monde jusqu'en 2026 et traversez de nouveau les années.",
}

export const LEGENDES_DE_LA_FINALE = {
  decollage: {
    surTitre: '2046',
    titre: 'Le grand départ',
    texte: 'La dernière fusée quitte la Terre. Elle emporte presque tous ceux qui restaient.',
  },
  engloutissement: {
    surTitre: 'Après 2046',
    titre: 'La mer monte',
    texte: 'Plus personne ne la retient. Elle recouvre les collines, la ville, et tout ce que vous avez fait naître.',
  },
}

// ARCHIVE parle : c'est elle qui a écrit les cartels du musée.
export const RECIT_FINAL: PageDeFin[] = [
  {
    titre: 'Maintenant, tu sais',
    paragraphes: [
      "Ce que tu viens de voir, c'est la Terre. Le musée n'est pas posé sur une île : il a été bâti sur une colline, au-dessus du Vieux-Port de Marseille.",
      "La mer est montée jusqu'à ses marches, puis plus haut. Tout ce qui l'entourait dort sous l'eau. Le musée, c'est ce qui reste.",
    ],
  },
  {
    titre: "Ce qui s'est passé",
    paragraphes: [
      "Entre 2026 et 2046, l'Humanité a presque tout réussi : soigner, nourrir, prévoir, comprendre. Mais les glaciers fondaient plus vite qu'elle n'inventait.",
      'Chaque réussite arrivait un peu trop tard. Les villes de la Roue des Marées ont été noyées les unes après les autres. Marseille aussi.',
    ],
  },
  {
    titre: 'Nova',
    paragraphes: [
      "Les premiers convois sont partis en 2042, un an avant qu'on sache qu'on pourrait respirer là-bas. Il n'y avait plus le temps d'attendre.",
      "Les fiches voilées racontent un départ parfait, « comme prévu ». C'était la version officielle. La traversée dure dix-neuf ans : personne ne sait encore s'ils sont arrivés.",
    ],
  },
  {
    titre: 'Qui je suis',
    paragraphes: [
      "Moi, je suis ARCHIVE. On m'a laissée ici pour garder la mémoire de ce qui avait été accompli. J'ai écrit les cartels de ce musée, certains un peu trop lisses : ceux qu'on m'avait demandé d'écrire.",
      "Le gardien, lui, est resté. Quelqu'un devait garder les clés.",
    ],
  },
  {
    titre: 'Tout était déjà là',
    paragraphes: ['Les indices étaient dans le musée, pour qui voulait les voir :'],
    avecLesIndices: true,
  },
  {
    titre: 'Et toi',
    paragraphes: [
      "Tu viens d'avant. Tu marchais vite, comme quelqu'un qui doit repartir.",
      "Presque toutes les solutions de ce musée existaient déjà en 2026. Il aurait suffi de commencer plus tôt. Emporte les dates : là d'où tu viens, il reste vingt ans.",
    ],
  },
]
