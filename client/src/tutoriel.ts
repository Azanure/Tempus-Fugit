import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { estDebloquee } from '../../shared/progression'
import { ACCUEIL_DU_GARDIEN, aVecu } from '../../shared/recit'
import { SEUIL_D_AIDE_DU_GARDIEN } from '../../shared/regles'
import type { OeuvreVue, Visiteur } from '../../shared/types'
import type { Cible } from './etat'

// Les conseils apparaissent un par un, la première fois que le visiteur en a besoin.
type Tutoriel = {
  vus: string[]
  masque: boolean
  noterCommeVu: (id: string) => void
  masquer: () => void
  recommencer: () => void
}

export const useTutoriel = create<Tutoriel>()(
  persist(
    (set) => ({
      vus: [],
      masque: false,
      noterCommeVu: (id) => set((etat) => (etat.vus.includes(id) ? etat : { vus: [...etat.vus, id] })),
      masquer: () => set({ masque: true }),
      recommencer: () => set({ vus: [], masque: false }),
    }),
    { name: 'tempus-fugit-tutoriel' },
  ),
)

export type Situation = {
  visiteur: Visiteur | null
  oeuvres: OeuvreVue[]
  cible: Cible | null
  sansVerrou: boolean
  fichesLues: number
  vus: string[]
}

export type Conseil = {
  id: string
  theme: string
  texte: (situation: Situation) => string
  quand: (situation: Situation) => boolean
}

function oeuvreVisee(situation: Situation): OeuvreVue | undefined {
  const { cible, oeuvres } = situation
  return cible?.type === 'oeuvre' ? oeuvres.find((oeuvre) => oeuvre.id === cible.id) : undefined
}

function texteFixe(texte: string) {
  return () => texte
}

export const CONSEILS: Conseil[] = [
  {
    id: 'deplacement',
    theme: 'Se déplacer',
    texte: ({ sansVerrou }) =>
      sansVerrou
        ? 'Marchez avec Z Q S D ou les flèches. Pour regarder autour de vous, faites glisser la souris, bouton enfoncé.'
        : 'Marchez avec Z Q S D ou les flèches, regardez avec la souris. Maj pour courir, Espace pour sauter.',
    quand: () => true,
  },
  {
    id: 'interagir',
    theme: 'Interagir',
    texte: texteFixe("Quand une action s'affiche en bas de l'écran, appuyez sur E : lire une fiche, parler, jouer."),
    quand: ({ cible }) => cible !== null,
  },
  {
    id: 'oeuvre',
    theme: 'Les œuvres',
    texte: texteFixe(
      "Chaque œuvre a sa fiche et son épreuve. Réussissez l'épreuve : elle rapporte des billets et ouvre l'œuvre suivante.",
    ),
    quand: (situation) => oeuvreVisee(situation)?.cachee === false,
  },
  {
    id: 'voile',
    theme: 'Les voiles',
    texte: texteFixe('Une œuvre voilée ne montre que son année. Un billet suffit pour lever le voile et lire sa fiche.'),
    quand: (situation) => {
      const oeuvre = oeuvreVisee(situation)
      return oeuvre?.cachee === true && estDebloquee(situation.visiteur, oeuvre.id)
    },
  },
  {
    id: 'billets',
    theme: 'Les billets',
    texte: texteFixe(
      "Vos billets s'affichent en haut à gauche. Ils lèvent les voiles, se misent au casino et font avancer le Pupitre de l'Avenir.",
    ),
    quand: ({ visiteur }) => (visiteur?.activitesReussies.length ?? 0) > 0,
  },
  {
    id: 'plusDeBillets',
    theme: 'Plus de billets ?',
    texte: texteFixe("Plus de billets ? Le gardien, à l'accueil, vous en redonne aussitôt."),
    quand: ({ visiteur }) => (visiteur?.billets ?? SEUIL_D_AIDE_DU_GARDIEN) < SEUIL_D_AIDE_DU_GARDIEN,
  },
  {
    id: 'boutique',
    theme: 'La boutique du gardien',
    texte: texteFixe(
      "Le gardien tient aussi une boutique : la lumière, les sols et le décor du musée, et quelques indices. Demandez-lui ce qu'il vend.",
    ),
    quand: ({ cible }) => cible?.type === 'gardien',
  },
  {
    id: 'casino',
    theme: 'Le casino',
    texte: texteFixe(
      "Le casino : la Roue des Marées, Vingt ans et la table d'ARCHIVE. On y mise des billets pour en gagner d'autres.",
    ),
    quand: ({ cible }) => cible?.type === 'jeu' && cible.id !== 'avenir',
  },
  {
    id: 'pupitre',
    theme: "Le Pupitre de l'Avenir",
    texte: texteFixe(
      "Le Pupitre de l'Avenir rembobine le monde jusqu'en 2026. Ce qu'on y fait apparaître se voit par les baies du hall. Il est facultatif.",
    ),
    quand: ({ cible }) => cible?.type === 'jeu' && cible.id === 'avenir',
  },
  {
    id: 'reperes',
    theme: 'Le plan et le carnet',
    texte: texteFixe('M ouvre le plan du musée et la carte du monde, C votre carnet : ce que vous avez découvert, et ce qui reste.'),
    quand: ({ vus }) => vus.length >= 3,
  },
  {
    id: 'pause',
    theme: 'Pause et paramètres',
    texte: texteFixe(
      'Échap met la visite en pause. Les paramètres y sont : taille du texte, contraste, mouvements réduits.',
    ),
    quand: ({ vus }) => vus.length >= 5,
  },
]

// Avant d'avoir parlé au gardien, seulement de quoi marcher jusqu'à lui.
const CONSEILS_AVANT_LE_GARDIEN = ['deplacement', 'interagir']

export function prochainConseil(situation: Situation): Conseil | undefined {
  const gardienRencontre = aVecu(situation.visiteur, ACCUEIL_DU_GARDIEN)
  return CONSEILS.find(
    (conseil) =>
      (gardienRencontre || CONSEILS_AVANT_LE_GARDIEN.includes(conseil.id)) &&
      !situation.vus.includes(conseil.id) &&
      conseil.quand(situation),
  )
}
