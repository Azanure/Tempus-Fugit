import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import type { ReponseDeLaTable } from '../../shared/affirmations'
import {
  anneeActuelle,
  anneeSurLaCarte,
  inventionADecouvrirDAbord,
  prixDeLInvention,
  prochaineInvention,
  toutesLesInventionsSontApparues,
} from '../../shared/avenir'
import { trouverOeuvre } from '../../shared/oeuvres'
import { designationDeLOeuvre } from '../../shared/progression'
import { MISE_MAXIMUM, MISE_MINIMUM } from '../../shared/regles'
import { CASES_DE_LA_ROUE, GAIN_SUR_UN_NUMERO, GAIN_SUR_UNE_COULEUR, NOM_DE_LA_ROUE } from '../../shared/roue'
import { anneeDeLaMain, totalDeLaMain, type Carte, type ReponseVingtAns } from '../../shared/vingtAns'
import type { Visiteur } from '../../shared/types'
import { etatDeLaTable, miserALaTable, repondreAArchive } from '../archive'
import { faireApparaitreUneInvention, rembobiner, revenirAuPresent } from '../avenir'
import { lancerLaRoue } from '../casino'
import { conseilDArchive, donnerUneMain, etatDeVingtAns, resterAVingtAns, tirerUneCarte } from '../vingtAns'
import { ErreurDeVisite } from '../visiteurs'
import { aConfirmer, executer, ligneDesBillets, numeroDeLOeuvre, pluriel, reponse, texteDExposition } from './reponses'
import type { SessionMcp } from './session'

const MISE = z
  .number()
  .int()
  .min(MISE_MINIMUM)
  .max(MISE_MAXIMUM)
  .describe(`Nombre de billets misés, de ${MISE_MINIMUM} à ${MISE_MAXIMUM}.`)

const CONFIRMER = z
  .boolean()
  .optional()
  .describe("Mettre true seulement après l'accord explicite du visiteur. Sans cela, rien n'est misé : l'outil dit ce que ça coûterait.")

const JEU = { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false }

function nomDeLaCarte(visiteur: Visiteur, carte: Carte): string {
  const oeuvre = trouverOeuvre(carte.id)
  const nom = oeuvre ? designationDeLOeuvre(visiteur, oeuvre) : carte.id
  return `${nom} (${carte.annee}, vaut ${carte.valeur})`
}

const ISSUES_DE_VINGT_ANS: Record<string, string> = {
  'vingt-ans-pile': 'Vingt ans pile !',
  gagne: 'Gagné : tu arrives avant la banque.',
  egalite: 'Égalité : la mise est rendue.',
  perdu: 'Perdu : la banque fait mieux.',
  'trop-tard': 'Trop tard : la mer est arrivée.',
}

function decrireVingtAns(visiteur: Visiteur, resultat: ReponseVingtAns) {
  const partie = resultat.partie
  if (!partie) {
    return reponse(
      `Pas de manche en cours. Mise entre ${MISE_MINIMUM} et ${MISE_MAXIMUM} billets pour commencer. ${ligneDesBillets(visiteur)}`,
      { partie: null, billets: visiteur.billets },
    )
  }

  const totalDuVisiteur = totalDeLaMain(partie.mainDuVisiteur)
  const lignes = [
    `Ta main : ${partie.mainDuVisiteur.map((carte) => nomDeLaCarte(visiteur, carte)).join(', ')} → ${totalDuVisiteur} ans, tu arrives en ${anneeDeLaMain(partie.mainDuVisiteur)}.`,
    `Banque : ${partie.mainDeLaBanque.map((carte) => nomDeLaCarte(visiteur, carte)).join(', ')}${partie.carteCacheeDeLaBanque ? ' + une carte cachée' : ` → ${totalDeLaMain(partie.mainDeLaBanque)} ans`}.`,
  ]
  if (partie.enCours) {
    lignes.push('À toi : tirer, rester, ou demander le conseil d\'ARCHIVE.')
  } else if (partie.issue) {
    lignes.push(`${ISSUES_DE_VINGT_ANS[partie.issue]} Billets rendus : ${partie.billetsRendus}.`)
  }
  lignes.push(ligneDesBillets(visiteur))

  return reponse(lignes.join('\n'), {
    enCours: partie.enCours,
    mise: partie.mise,
    totalDuVisiteur,
    mainDuVisiteur: partie.mainDuVisiteur,
    mainVisibleDeLaBanque: partie.mainDeLaBanque,
    issue: partie.issue,
    billetsRendus: partie.billetsRendus,
    billets: visiteur.billets,
  })
}

function enPourcentage(probabilite: number): number {
  return Math.round(probabilite * 1000) / 10
}

function decrireLaTable(visiteur: Visiteur, table: ReponseDeLaTable) {
  const lignes: string[] = []

  if (table.issue) {
    const issue = table.issue
    lignes.push(texteDExposition('ARCHIVE', issue.reaction))
    lignes.push(`L'affirmation était ${issue.etaitVraie ? 'vraie' : 'fausse'}. Gain : ${pluriel(issue.gain, 'billet')}.`)
    lignes.push(texteDExposition('Correction', issue.correction))
    if (issue.murmure) {
      lignes.push(texteDExposition('Murmure', issue.murmure))
    }
  }

  if (table.manche) {
    const manche = table.manche
    const oeuvre = trouverOeuvre(manche.oeuvre)
    lignes.push(texteDExposition('Affirmation d\'ARCHIVE', manche.affirmation))
    if (oeuvre) {
      lignes.push(`Elle parle de l'œuvre n° ${numeroDeLOeuvre(oeuvre)} (${manche.annee}) : lire_une_oeuvre permet de la relire.`)
    }
    lignes.push(
      `Mise : ${manche.mise}. Suivre ou dénoncer juste rapporte ${manche.gainSiJuste} ; se coucher rend ${manche.renduSiCouche}` +
        `${manche.verifiee ? ' (déjà vérifiée : gain réduit)' : ' ; vérifier réduit le gain'}.`,
    )
  } else if (!table.issue) {
    lignes.push(`Aucune carte sur la table. Mise entre ${MISE_MINIMUM} et ${MISE_MAXIMUM} billets pour défier ARCHIVE.`)
  }

  lignes.push(`ARCHIVE a ${table.pensee.envieDeBluffer} % d'envie de bluffer. ${ligneDesBillets(visiteur)}`)

  return reponse(lignes.join('\n'), {
    manche: table.manche,
    issue: table.issue,
    penseeDArchive: table.pensee,
    billets: visiteur.billets,
  })
}

function etatDuPupitre(visiteur: Visiteur) {
  const invention = prochaineInvention(visiteur)
  return {
    dansLePasse: visiteur.dansLePasse,
    annee: anneeActuelle(visiteur),
    anneeSurLaCarte: anneeSurLaCarte(visiteur),
    inventionsApparues: visiteur.inventionsSurLaCarte.length,
    toutesApparues: toutesLesInventionsSontApparues(visiteur),
    prochaineInvention: invention
      ? {
          numero: numeroDeLOeuvre(invention),
          annee: invention.annee,
          designation: designationDeLOeuvre(visiteur, invention),
          prix: prixDeLInvention(invention),
          aDecouvrirDAbord: inventionADecouvrirDAbord(visiteur, invention),
        }
      : null,
    billets: visiteur.billets,
  }
}

function decrireLePupitre(visiteur: Visiteur, debut: string) {
  const etat = etatDuPupitre(visiteur)
  const lignes = [debut, `Année affichée : ${etat.annee}. Inventions sur la carte : ${etat.inventionsApparues}.`]
  const invention = etat.prochaineInvention
  if (invention) {
    lignes.push(
      `Prochaine invention : ${invention.designation} (${invention.annee}), ${pluriel(invention.prix, 'billet')}.` +
        `${invention.aDecouvrirDAbord ? ` ${invention.aDecouvrirDAbord}` : ''}`,
    )
  }
  if (etat.toutesApparues) {
    lignes.push('Toutes les inventions sont apparues. La suite est dans lire_le_carnet.')
  }
  lignes.push(ligneDesBillets(visiteur))
  return reponse(lignes.join('\n'), etat)
}

export function brancherLesOutilsDuCasino(serveur: McpServer, session: SessionMcp) {
  const { visiteur } = session

  serveur.registerTool(
    'jouer_a_vingt_ans',
    {
      title: 'Jouer à Vingt ans',
      description:
        "Le jeu de cartes du casino (comme le blackjack) : chaque carte est une œuvre, il faut parcourir au plus 20 ans " +
        `(2026 → 2046) sans dépasser, et battre la banque. action "miser" (avec mise, ${MISE_MINIMUM} à ${MISE_MAXIMUM}, et confirmer), ` +
        '"tirer", "rester", "etat", ou "conseil" : ARCHIVE, l\'IA du musée, calcule les probabilités exactes et recommande un coup.',
      inputSchema: {
        action: z.enum(['miser', 'tirer', 'rester', 'conseil', 'etat']),
        mise: MISE.optional(),
        confirmer: CONFIRMER,
      },
      annotations: { title: 'Jouer à Vingt ans', ...JEU },
    },
    ({ action, mise, confirmer }) =>
      executer(() => {
        if (action === 'miser') {
          if (mise === undefined) {
            throw new ErreurDeVisite(`Indique une mise entre ${MISE_MINIMUM} et ${MISE_MAXIMUM} billets.`)
          }
          if (!confirmer) {
            return aConfirmer('Miser à Vingt ans', pluriel(mise, 'billet'), 'jouer_a_vingt_ans')
          }
          return decrireVingtAns(visiteur, donnerUneMain(visiteur, mise))
        }
        if (action === 'tirer') {
          return decrireVingtAns(visiteur, tirerUneCarte(visiteur))
        }
        if (action === 'rester') {
          return decrireVingtAns(visiteur, resterAVingtAns(visiteur))
        }
        if (action === 'conseil') {
          const { conseil } = conseilDArchive(visiteur)
          const texte = [
            `ARCHIVE a compté ${conseil.cartesInconnues} cartes inconnues.`,
            `Chances de ne pas dépasser en tirant : ${enPourcentage(conseil.chancesDeNePasDepasser)} %.`,
            `Chances que la banque dépasse : ${enPourcentage(conseil.chancesQueLaBanqueDepasse)} %.`,
            `Espérance si tu restes : ${conseil.esperanceSiTuRestes.toFixed(2)} billets ; si tu tires : ${conseil.esperanceSiTuTires.toFixed(2)}.`,
            `Recommandation : ${conseil.recommandation}.`,
            texteDExposition('ARCHIVE', conseil.explication),
          ]
          return reponse(texte.join('\n'), { conseilDArchive: conseil })
        }
        return decrireVingtAns(visiteur, etatDeVingtAns(visiteur))
      }),
  )

  serveur.registerTool(
    'jouer_a_la_roue_des_marees',
    {
      title: `Jouer à ${NOM_DE_LA_ROUE}`,
      description:
        `La roulette du casino : 13 cases (0 à 12), chacune une ville côtière. Parier sur "rouge" ou "noir" ` +
        `(gain ×${GAIN_SUR_UNE_COULEUR}) ou sur un numéro (gain ×${GAIN_SUR_UN_NUMERO}). Dépense des billets : sans confirmer: true, ne fait rien.`,
      inputSchema: {
        pari: z.union([z.enum(['rouge', 'noir']), z.number().int().min(0).max(CASES_DE_LA_ROUE.length - 1)]),
        mise: MISE,
        confirmer: CONFIRMER,
      },
      annotations: { title: NOM_DE_LA_ROUE, ...JEU },
    },
    ({ pari, mise, confirmer }) =>
      executer(() => {
        if (!confirmer) {
          return aConfirmer(`Miser sur ${pari} à ${NOM_DE_LA_ROUE}`, pluriel(mise, 'billet'), 'jouer_a_la_roue_des_marees')
        }
        const tirage = lancerLaRoue(visiteur, pari, mise)
        const caseTiree = CASES_DE_LA_ROUE[tirage.caseTiree]
        const texte =
          `La roue s'arrête sur ${caseTiree.numero}, ${caseTiree.ville} (${caseTiree.couleur}). ` +
          `${tirage.gagne ? `Gagné : ${pluriel(tirage.gain, 'billet')}.` : 'Perdu.'} ${ligneDesBillets(visiteur)}`
        return reponse(texte, { caseTiree, gagne: tirage.gagne, gain: tirage.gain, billets: visiteur.billets })
      }),
  )

  serveur.registerTool(
    'defier_archive',
    {
      title: "Défier ARCHIVE à sa table",
      description:
        "ARCHIVE, l'IA du musée, affirme quelque chose sur une œuvre déjà découverte, et bluffe parfois. " +
        `"miser" (mise ${MISE_MINIMUM} à ${MISE_MAXIMUM} et confirmer) pose une carte ; puis "suivre" (c'est vrai), ` +
        '"denoncer" (c\'est un bluff), "verifier" (relire la fiche : gain réduit) ou "coucher" (récupérer une partie de la mise). ' +
        '"etat" montre la table et ce qu\'ARCHIVE pense du visiteur. Elle apprend de ses habitudes.',
      inputSchema: {
        action: z.enum(['miser', 'suivre', 'denoncer', 'verifier', 'coucher', 'etat']),
        mise: MISE.optional(),
        confirmer: CONFIRMER,
      },
      annotations: { title: 'Défier ARCHIVE', ...JEU },
    },
    ({ action, mise, confirmer }) =>
      executer(() => {
        if (action === 'etat') {
          return decrireLaTable(visiteur, etatDeLaTable(visiteur))
        }
        if (action === 'miser') {
          if (mise === undefined) {
            throw new ErreurDeVisite(`Indique une mise entre ${MISE_MINIMUM} et ${MISE_MAXIMUM} billets.`)
          }
          if (!confirmer) {
            return aConfirmer("Miser à la table d'ARCHIVE", pluriel(mise, 'billet'), 'defier_archive')
          }
          return decrireLaTable(visiteur, miserALaTable(visiteur, mise))
        }
        return decrireLaTable(visiteur, repondreAArchive(visiteur, action))
      }),
  )

  serveur.registerTool(
    'pupitre_de_l_avenir',
    {
      title: "Pupitre de l'Avenir",
      description:
        "Fin de visite : rembobiner le monde jusqu'en 2026, puis faire apparaître une à une les inventions déjà découvertes " +
        'dans le musée (chacune coûte des billets) et voir ce qu\'elles ont changé. action "rembobiner", "faire_apparaitre" ' +
        '(avec confirmer), "revenir_au_present" ou "etat".',
      inputSchema: {
        action: z.enum(['rembobiner', 'faire_apparaitre', 'revenir_au_present', 'etat']),
        confirmer: CONFIRMER,
      },
      annotations: { title: "Pupitre de l'Avenir", ...JEU },
    },
    ({ action, confirmer }) =>
      executer(() => {
        if (action === 'rembobiner') {
          rembobiner(visiteur)
          return decrireLePupitre(visiteur, 'Le monde se rembobine jusqu\'en 2026.')
        }
        if (action === 'revenir_au_present') {
          revenirAuPresent(visiteur)
          return decrireLePupitre(visiteur, 'Retour en 2046.')
        }
        if (action === 'faire_apparaitre') {
          const invention = prochaineInvention(visiteur)
          const possible = invention && visiteur.dansLePasse && !inventionADecouvrirDAbord(visiteur, invention)
          if (invention && possible && !confirmer) {
            return aConfirmer(
              `Faire apparaître l'invention de ${invention.annee}`,
              pluriel(prixDeLInvention(invention), 'billet'),
              'pupitre_de_l_avenir',
            )
          }
          faireApparaitreUneInvention(visiteur)
          const apparue = trouverOeuvre(visiteur.inventionsSurLaCarte.at(-1) ?? '')
          return decrireLePupitre(visiteur, `Apparaît sur la carte : « ${apparue?.titre} » (${apparue?.annee}).`)
        }
        return decrireLePupitre(visiteur, "Le Pupitre de l'Avenir.")
      }),
  )
}
