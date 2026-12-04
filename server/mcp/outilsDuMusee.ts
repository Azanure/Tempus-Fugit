import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import { INDICE, indicesAchetes, trouverArticle } from '../../shared/boutique'
import { FIN_DU_MUSEE as TEXTE_FIN_DU_MUSEE, RECIT_FINAL } from '../../shared/fins'
import {
  ACCUEIL_APRES_LA_FIN,
  DEMANDER_DES_BILLETS,
  DIALOGUE,
  FIN_DU_DIALOGUE,
  OUVRIR_LA_BOUTIQUE,
  PREMIERE_REPLIQUE,
  REPLIQUE_HABITUELLE,
} from '../../shared/gardien'
import { INDICES } from '../../shared/indices'
import { trouverOeuvre } from '../../shared/oeuvres'
import { OEUVRES_DANS_L_ORDRE, designationDeLOeuvre, raisonDuVerrou } from '../../shared/progression'
import { ACCUEIL_DU_GARDIEN, FIN_DU_MONDE, FIN_DU_MUSEE, aToutDecouvert, aVecu } from '../../shared/recit'
import { PRIX_DEVOILEMENT } from '../../shared/regles'
import { SALLES } from '../../shared/salles'
import { toutesLesInventionsSontApparues } from '../../shared/avenir'
import { etatDeLaTable } from '../archive'
import { acheter } from '../boutique'
import { classementDesCoeurs, donnerUnCoupDeCoeur } from '../coeurs'
import { epreuveDeLOeuvre, repondreALEpreuve } from '../epreuve'
import {
  demanderDesBilletsAuGardien,
  devoilerOeuvre,
  noterUnMomentDuRecit,
  vueDeLOeuvre,
} from '../visiteurs'
import {
  aConfirmer,
  etatDeLOeuvre,
  executer,
  ligneDesBillets,
  numeroDeLOeuvre,
  pluriel,
  reponse,
  resumeDuVisiteur,
  texteDExposition,
  trouverLOeuvreDemandee,
} from './reponses'
import type { SessionMcp } from './session'

export const PARAMETRE_OEUVRE = z
  .union([
    z.number().int().min(1).max(OEUVRES_DANS_L_ORDRE.length),
    z.string().max(60).regex(/^[a-z0-9-]+$/),
  ])
  .describe(`Numéro de l'œuvre (1 à ${OEUVRES_DANS_L_ORDRE.length}, ordre chronologique) ou son identifiant, tels que donnés par explorer_le_musee.`)

const CONFIRMER = z
  .boolean()
  .optional()
  .describe("Mettre true seulement après l'accord explicite du visiteur. Sans cela, rien n'est dépensé : l'outil dit ce que ça coûterait.")

const LECTURE = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }
const ACTION = { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false }
const DEPENSE = { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false }

const REPLIQUES_DU_GARDIEN: [string, ...string[]] = [
  DEMANDER_DES_BILLETS,
  OUVRIR_LA_BOUTIQUE,
  FIN_DU_DIALOGUE,
  ...Object.keys(DIALOGUE),
]

export function brancherLesOutilsDuMusee(serveur: McpServer, session: SessionMcp) {
  const { visiteur } = session

  serveur.registerTool(
    'explorer_le_musee',
    {
      title: 'Explorer le musée',
      description:
        "Plan du Musée des Réussites de l'Humanité (2026-2046) : les 4 salles et les 36 œuvres dans l'ordre chronologique, " +
        "avec pour chacune son numéro, son année, son titre s'il est visible, son état pour ce visiteur " +
        '(derrière le rideau, voilée, à découvrir, découverte) et ses coups de cœur du public. À appeler en premier.',
      annotations: { title: 'Explorer le musée', ...LECTURE },
    },
    () =>
      executer(() => {
        const salles = SALLES.map((salle) => ({
          numero: salle.numero,
          nom: salle.nom,
          periode: salle.periode,
          description: salle.description,
          oeuvres: OEUVRES_DANS_L_ORDRE.filter((oeuvre) => oeuvre.salle === salle.id).map((oeuvre) => {
            const vue = vueDeLOeuvre(oeuvre, visiteur)
            return {
              numero: numeroDeLOeuvre(oeuvre),
              id: oeuvre.id,
              annee: oeuvre.annee,
              titre: vue.details?.titre ?? null,
              etat: etatDeLOeuvre(visiteur, oeuvre),
              coeurs: vue.coeurs,
            }
          }),
        }))

        const lignes: string[] = []
        for (const salle of salles) {
          lignes.push(`Salle ${salle.numero} · ${salle.nom} (${salle.periode})`)
          for (const oeuvre of salle.oeuvres) {
            const titre = oeuvre.titre ? `« ${oeuvre.titre} »` : '(titre caché)'
            lignes.push(`  ${oeuvre.numero}. ${oeuvre.annee} ${titre} — ${oeuvre.etat}, ♥ ${oeuvre.coeurs}`)
          }
        }
        const visite = resumeDuVisiteur(visiteur)
        if (visite.prochaineDecouverte) {
          lignes.push(`Prochaine découverte : n° ${visite.prochaineDecouverte.numero}, ${visite.prochaineDecouverte.designation}.`)
        }
        lignes.push(ligneDesBillets(visiteur))

        return reponse(lignes.join('\n'), { salles, visite })
      }),
  )

  serveur.registerTool(
    'lire_une_oeuvre',
    {
      title: 'Lire une œuvre',
      description:
        "Lit la fiche complète d'une œuvre (titre, catégorie, résumé, histoire, lieu) si elle est visible pour ce visiteur, " +
        'sinon explique pourquoi elle reste cachée. Gratuit. Utile aussi pour vérifier une affirmation d\'ARCHIVE.',
      inputSchema: { oeuvre: PARAMETRE_OEUVRE },
      annotations: { title: 'Lire une œuvre', ...LECTURE },
    },
    ({ oeuvre: demande }) =>
      executer(() => {
        const oeuvre = trouverLOeuvreDemandee(demande)
        const vue = vueDeLOeuvre(oeuvre, visiteur)
        const etat = etatDeLOeuvre(visiteur, oeuvre)
        const entete = `Œuvre n° ${numeroDeLOeuvre(oeuvre)} (${oeuvre.annee}) — ${etat}, ♥ ${vue.coeurs}.`

        if (!vue.details) {
          const raison =
            raisonDuVerrou(visiteur, oeuvre.id) ??
            `Elle est voilée : dévoile-la avec devoiler_une_oeuvre (${pluriel(PRIX_DEVOILEMENT, 'billet')}).`
          return reponse(`${entete}\n${raison}`, {
            numero: numeroDeLOeuvre(oeuvre),
            id: oeuvre.id,
            annee: oeuvre.annee,
            etat,
            coeurs: vue.coeurs,
            raison,
            fiche: null,
          })
        }

        const fiche = vue.details
        const texte = [fiche.titre, fiche.categorie, fiche.resume, fiche.histoire, fiche.lieu ? `Lieu : ${fiche.lieu}` : '']
          .filter(Boolean)
          .join('\n')
        return reponse(`${entete}\n${texteDExposition('Fiche', texte)}`, {
          numero: numeroDeLOeuvre(oeuvre),
          id: oeuvre.id,
          annee: oeuvre.annee,
          etat,
          coeurs: vue.coeurs,
          coeurDonne: vue.coeurDonne,
          ficheDuMusee: fiche,
        })
      }),
  )

  serveur.registerTool(
    'voir_ma_visite',
    {
      title: 'Voir ma visite',
      description:
        'Où en est le visiteur : billets, œuvres découvertes, prochaine étape et ce qu\'il peut faire maintenant.',
      annotations: { title: 'Voir ma visite', ...LECTURE },
    },
    () =>
      executer(() => {
        const visite = resumeDuVisiteur(visiteur)
        const possibles: string[] = []
        const prochaine = visite.prochaineDecouverte

        if (prochaine?.etat === 'voilée') {
          possibles.push(`dévoiler l'œuvre n° ${prochaine.numero} (devoiler_une_oeuvre, ${pluriel(PRIX_DEVOILEMENT, 'billet')})`)
        }
        if (prochaine?.etat === 'à découvrir') {
          possibles.push(`passer l'épreuve de l'œuvre n° ${prochaine.numero} (passer_l_epreuve)`)
        }
        if (!prochaine) {
          possibles.push('lire le carnet pour la fin de la visite (lire_le_carnet), puis le Pupitre de l\'Avenir')
        }
        if (visiteur.billets < 2) {
          possibles.push('demander des billets au gardien (parler_au_gardien, replique "billets")')
        }
        if (visiteur.billets >= 1) {
          possibles.push('jouer au casino : jouer_a_vingt_ans, jouer_a_la_roue_des_marees, defier_archive')
        }

        const lignes = [
          `${ligneDesBillets(visiteur)} Œuvres découvertes : ${visite.oeuvresDecouvertes}/${visite.totalDesOeuvres}.`,
          prochaine
            ? `Prochaine étape : œuvre n° ${prochaine.numero} de ${prochaine.annee}, ${prochaine.designation}, ${prochaine.etat}.`
            : 'Toutes les œuvres sont découvertes.',
          `Possible maintenant : ${possibles.join(' ; ')}.`,
        ]
        return reponse(lignes.join('\n'), { ...visite, possibles })
      }),
  )

  serveur.registerTool(
    'classement_des_coups_de_coeur',
    {
      title: 'Classement des coups de cœur',
      description:
        "Les œuvres préférées du public, tous visiteurs confondus (site 3D, terminal et assistants). Les titres des œuvres que ce visiteur n'a pas encore vues restent cachés.",
      inputSchema: {
        nombre: z.number().int().min(1).max(36).optional().describe('Combien d\'œuvres afficher (10 par défaut).'),
      },
      annotations: { title: 'Classement des coups de cœur', ...LECTURE },
    },
    ({ nombre }) =>
      executer(() => {
        const classement = classementDesCoeurs()
          .slice(0, nombre ?? 10)
          .map((ligne, rang) => {
            const oeuvre = trouverOeuvre(ligne.oeuvre)!
            const titre = vueDeLOeuvre(oeuvre, visiteur).details?.titre ?? null
            return { rang: rang + 1, numero: numeroDeLOeuvre(oeuvre), id: oeuvre.id, annee: oeuvre.annee, titre, coeurs: ligne.coeurs }
          })
        const lignes = classement.map(
          (ligne) => `${ligne.rang}. ${ligne.titre ? `« ${ligne.titre} »` : `l'œuvre de ${ligne.annee}`} — ♥ ${ligne.coeurs}`,
        )
        return reponse(lignes.join('\n'), { classement })
      }),
  )

  serveur.registerTool(
    'passer_l_epreuve',
    {
      title: "Passer l'épreuve d'une œuvre",
      description:
        "Découvrir une œuvre. Sans 'reponse' : ARCHIVE énonce une affirmation sur l'œuvre, vraie ou fausse. " +
        "Avec reponse \"vrai\" ou \"faux\" : on tranche. Juste, l'œuvre est découverte, rapporte des billets et ouvre la suivante ; " +
        'faux, on peut retenter avec une nouvelle affirmation. Laisse le visiteur trancher lui-même s\'il joue.',
      inputSchema: {
        oeuvre: PARAMETRE_OEUVRE,
        reponse: z.enum(['vrai', 'faux']).optional().describe("Absent pour lire l'affirmation ; \"vrai\" ou \"faux\" pour répondre."),
      },
      annotations: { title: "Passer l'épreuve", ...ACTION },
    },
    ({ oeuvre: demande, reponse: choix }) =>
      executer(() => {
        const oeuvre = trouverLOeuvreDemandee(demande)

        if (!choix) {
          const epreuve = epreuveDeLOeuvre(visiteur, oeuvre.id)
          return reponse(
            `${texteDExposition('Affirmation d\'ARCHIVE', epreuve.affirmation)}\nVrai ou faux ? Réponds avec passer_l_epreuve et reponse.`,
            { numero: numeroDeLOeuvre(oeuvre), id: oeuvre.id, affirmationDArchive: epreuve.affirmation },
          )
        }

        const resultat = repondreALEpreuve(visiteur, oeuvre.id, choix)
        const lignes = [
          resultat.juste ? 'Juste !' : 'Raté.',
          `L'affirmation était ${resultat.etaitVraie ? 'vraie' : 'fausse'}.`,
          texteDExposition('Correction', resultat.correction),
        ]
        if (resultat.juste) {
          lignes.push(`Œuvre découverte : +${pluriel(resultat.billetsGagnes, 'billet')}.`)
        }
        if (resultat.bonusDeSalle > 0) {
          lignes.push(`Salle terminée : +${pluriel(resultat.bonusDeSalle, 'billet')} de bonus.`)
        }
        if (!resultat.juste) {
          lignes.push('Rappelle passer_l_epreuve sans reponse pour une nouvelle affirmation.')
        }
        lignes.push(ligneDesBillets(visiteur))

        return reponse(lignes.join('\n'), {
          juste: resultat.juste,
          etaitVraie: resultat.etaitVraie,
          correctionDuMusee: resultat.correction,
          billetsGagnes: resultat.billetsGagnes,
          bonusDeSalle: resultat.bonusDeSalle,
          visite: resumeDuVisiteur(visiteur),
        })
      }),
  )

  serveur.registerTool(
    'devoiler_une_oeuvre',
    {
      title: 'Dévoiler une œuvre',
      description:
        `Lève le voile d'une œuvre voilée pour ${pluriel(PRIX_DEVOILEMENT, 'billet')}. Dépense des billets : ` +
        "sans confirmer: true, ne fait rien et indique le coût.",
      inputSchema: { oeuvre: PARAMETRE_OEUVRE, confirmer: CONFIRMER },
      annotations: { title: 'Dévoiler une œuvre', ...DEPENSE },
    },
    ({ oeuvre: demande, confirmer }) =>
      executer(() => {
        const oeuvre = trouverLOeuvreDemandee(demande)
        const etat = etatDeLOeuvre(visiteur, oeuvre)
        if (etat !== 'voilée') {
          const raison = raisonDuVerrou(visiteur, oeuvre.id) ?? `Cette œuvre n'est pas voilée (${etat}).`
          return reponse(raison, { devoilee: false, etat, raison })
        }
        if (!confirmer) {
          return aConfirmer(`Dévoiler l'œuvre n° ${numeroDeLOeuvre(oeuvre)}`, pluriel(PRIX_DEVOILEMENT, 'billet'), 'devoiler_une_oeuvre')
        }

        const vue = devoilerOeuvre(visiteur, oeuvre.id)
        return reponse(
          `Le voile tombe : « ${vue.details?.titre} ». Passe maintenant son épreuve. ${ligneDesBillets(visiteur)}`,
          { devoilee: true, titre: vue.details?.titre ?? null, visite: resumeDuVisiteur(visiteur) },
        )
      }),
  )

  serveur.registerTool(
    'donner_un_coup_de_coeur',
    {
      title: 'Donner un coup de cœur',
      description:
        "Donne le coup de cœur du visiteur à une œuvre qu'il a découverte (un par œuvre). C'est public : le compteur ♥ " +
        'augmente aussi pour tous les visiteurs du site 3D. À faire seulement si le visiteur le demande.',
      inputSchema: { oeuvre: PARAMETRE_OEUVRE },
      annotations: { title: 'Donner un coup de cœur', ...ACTION, idempotentHint: true },
    },
    ({ oeuvre: demande }) =>
      executer(() => {
        const oeuvre = trouverLOeuvreDemandee(demande)
        const coeurs = donnerUnCoupDeCoeur(visiteur, oeuvre.id, session.adresse)
        return reponse(
          `Coup de cœur donné à « ${oeuvre.titre} » : ♥ ${coeurs}, visible par tous les visiteurs du musée.`,
          { id: oeuvre.id, coeurs },
        )
      }),
  )

  serveur.registerTool(
    'parler_au_gardien',
    {
      title: 'Parler au gardien',
      description:
        "Dialogue avec le gardien du musée. Sans 'replique', il accueille le visiteur et propose des choix ; " +
        "passer ensuite l'identifiant 'suivant' d'un choix. replique \"billets\" : il redonne des billets à qui n'en a presque plus.",
      inputSchema: {
        replique: z.enum(REPLIQUES_DU_GARDIEN).optional().describe("L'identifiant 'suivant' d'un choix proposé par le gardien."),
      },
      annotations: { title: 'Parler au gardien', ...ACTION },
    },
    ({ replique }) =>
      executer(() => {
        if (replique === DEMANDER_DES_BILLETS) {
          const { donne, message } = demanderDesBilletsAuGardien(visiteur)
          return reponse(`${texteDExposition('Le gardien', message)}\n${ligneDesBillets(visiteur)}`, {
            donne,
            paroleDuGardien: message,
            billets: visiteur.billets,
          })
        }
        if (replique === OUVRIR_LA_BOUTIQUE) {
          const indice = trouverArticle(INDICE)!
          const texte = `Je vends des indices : ${indice.prix} billets l'un. Le reste de ma boutique ne se voit que dans le musée en 3D.`
          return reponse(`${texteDExposition('Le gardien', texte)}\nPour acheter : acheter_un_indice.`, {
            paroleDuGardien: texte,
            prixDUnIndice: indice.prix,
          })
        }
        if (replique === FIN_DU_DIALOGUE) {
          return reponse(texteDExposition('Le gardien', 'Bonne visite.'), { paroleDuGardien: 'Bonne visite.' })
        }

        let cle = replique ?? REPLIQUE_HABITUELLE
        if (!replique && !aVecu(visiteur, ACCUEIL_DU_GARDIEN)) {
          cle = PREMIERE_REPLIQUE
          noterUnMomentDuRecit(visiteur, ACCUEIL_DU_GARDIEN)
        }
        const repliqueDuGardien = DIALOGUE[cle]
        const texte = !replique && aVecu(visiteur, FIN_DU_MONDE) ? ACCUEIL_APRES_LA_FIN : repliqueDuGardien.texte
        const choix = repliqueDuGardien.choix.map((choix) => ({ texte: choix.texte, suivant: choix.suivant }))
        const lignes = [texteDExposition('Le gardien', texte), 'Choix possibles :']
        for (const unChoix of choix) {
          lignes.push(`  - ${unChoix.texte} (replique "${unChoix.suivant}")`)
        }
        return reponse(lignes.join('\n'), { paroleDuGardien: texte, choix })
      }),
  )

  serveur.registerTool(
    'acheter_un_indice',
    {
      title: 'Acheter un indice',
      description:
        "Achète au gardien un indice sur le secret du musée (où regarder). Dépense des billets : sans confirmer: true, ne fait rien et indique le prix.",
      inputSchema: { confirmer: CONFIRMER },
      annotations: { title: 'Acheter un indice', ...DEPENSE },
    },
    ({ confirmer }) =>
      executer(() => {
        const indice = trouverArticle(INDICE)!
        if (!confirmer) {
          return aConfirmer('Acheter un indice au gardien', pluriel(indice.prix, 'billet'), 'acheter_un_indice')
        }
        const message = acheter(visiteur, INDICE)
        return reponse(`${texteDExposition('Le gardien', message)}\n${ligneDesBillets(visiteur)}`, {
          paroleDuGardien: message,
          billets: visiteur.billets,
        })
      }),
  )

  serveur.registerTool(
    'lire_le_carnet',
    {
      title: 'Lire le carnet',
      description:
        "Le carnet du visiteur : les œuvres découvertes, les indices achetés, ce qu'ARCHIVE pense savoir de lui " +
        'salle par salle, et les textes de fin une fois atteints (tout découvrir, puis tout faire apparaître au Pupitre de l\'Avenir).',
      annotations: { title: 'Lire le carnet', ...LECTURE, idempotentHint: false },
    },
    () =>
      executer(() => {
        const decouvertes = OEUVRES_DANS_L_ORDRE.filter((oeuvre) => visiteur.activitesReussies.includes(oeuvre.id)).map(
          (oeuvre) => ({ numero: numeroDeLOeuvre(oeuvre), annee: oeuvre.annee, designation: designationDeLOeuvre(visiteur, oeuvre) }),
        )
        const indices = indicesAchetes(visiteur.ameliorations).map((indice) => ({ nom: indice.nom, ou: indice.ou }))
        const pensee = etatDeLaTable(visiteur).pensee

        const lignes = [`Œuvres découvertes (${decouvertes.length}) :`]
        for (const oeuvre of decouvertes) {
          lignes.push(`  ${oeuvre.annee} ${oeuvre.designation}`)
        }
        if (indices.length > 0) {
          lignes.push('Indices :')
          for (const indice of indices) {
            lignes.push(`  ${indice.nom} — ${indice.ou}`)
          }
        }
        lignes.push("Ce qu'ARCHIVE estime de tes connaissances :")
        for (const estimation of pensee.estimations) {
          lignes.push(`  Salle ${estimation.numero} ${estimation.nom} : ${estimation.connaissance} % (certitude ${estimation.certitude})`)
        }
        lignes.push(texteDExposition('ARCHIVE', pensee.remarque))

        let fins: { titre: string; paragraphes: string[] }[] = []
        if (aToutDecouvert(visiteur)) {
          noterUnMomentDuRecit(visiteur, FIN_DU_MUSEE)
          fins.push({ titre: TEXTE_FIN_DU_MUSEE.titre, paragraphes: [...TEXTE_FIN_DU_MUSEE.paragraphes, TEXTE_FIN_DU_MUSEE.suite] })
        }
        if (toutesLesInventionsSontApparues(visiteur)) {
          noterUnMomentDuRecit(visiteur, FIN_DU_MONDE)
          fins = fins.concat(
            RECIT_FINAL.map((page) => ({
              titre: page.titre,
              paragraphes: page.avecLesIndices
                ? [...page.paragraphes, ...INDICES.map((indice) => `${indice.nom} (${indice.ou}) : ${indice.description}`)]
                : page.paragraphes,
            })),
          )
        }
        for (const page of fins) {
          lignes.push(texteDExposition(page.titre, page.paragraphes.join('\n')))
        }

        return reponse(lignes.join('\n'), {
          decouvertes,
          indices,
          penseeDArchive: pensee,
          fins,
        })
      }),
  )
}
