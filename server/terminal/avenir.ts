import { FIN_DU_MUSEE, RECIT_FINAL } from '../../shared/fins'
import {
  ANNEE_DE_DEPART,
  ANNEE_DU_RETOUR,
  anneeActuelle,
  prixDeLInvention,
  prochaineInvention,
  toutesLesInventionsSontApparues,
} from '../../shared/avenir'
import { INDICES } from '../../shared/indices'
import { FIN_DU_MONDE, aVecu } from '../../shared/recit'
import { noterUnMomentDuRecit } from '../visiteurs'
import { OEUVRES_DANS_L_ORDRE, estDecouverte } from '../../shared/progression'
import { SALLES } from '../../shared/salles'
import type { Visiteur } from '../../shared/types'
import { etatDeLaTable } from '../archive'
import { lignesDeLaPensee } from './archive'
import { type Contexte, action, ecran, lien } from './ecrans'
import { barre, centrer, commande, couleurs as c, encadrer, paragraphe, section, tronquer } from './mise-en-page'

// La carte du monde, telle que la montre le Pupitre de l'Avenir. « # » est la terre.
const CARTE = [
  '                                                                          ',
  '      ##########           ####         ######################           ',
  '   ################       ##          ###########################        ',
  '    ##############                 #################################     ',
  '      ##########               ### ###############################       ',
  '       #######                ######  ######################   ##        ',
  '         ####               ###########  ##############     ##           ',
  '           ##                ##########    ########  ###                 ',
  '             ####              #######        ###     ##   ##            ',
  '             #######            #####                     ######         ',
  '              #####              ###                     ########        ',
  '               ###                                         ####          ',
  '                ##                                                 #     ',
]

function estDeLaTerre(lignes: string[][], x: number, y: number): boolean {
  return lignes[y]?.[x] === '#'
}

// Chaque passe engloutit les côtes : toute terre qui touche la mer devient de l'eau.
function carteEn(annee: number): string[] {
  let lignes = CARTE.map((ligne) => [...ligne])
  const passes = Math.round(((annee - ANNEE_DE_DEPART) / (ANNEE_DU_RETOUR - ANNEE_DE_DEPART)) * 5)

  for (let passe = 0; passe < passes; passe++) {
    const suivantes = lignes.map((ligne) => [...ligne])
    for (let y = 0; y < lignes.length; y++) {
      for (let x = 0; x < lignes[y].length; x++) {
        if (!estDeLaTerre(lignes, x, y)) {
          continue
        }
        const touchLaMer = !estDeLaTerre(lignes, x - 1, y) || !estDeLaTerre(lignes, x + 1, y)
        if (touchLaMer && (x + y + passe) % 2 === 0) {
          suivantes[y][x] = '≈'
        }
      }
    }
    lignes = suivantes
  }

  return lignes.map(colorierLaLigne)
}

// On colorie la ligne par morceaux de même nature, pour ne pas répéter les codes couleur à chaque lettre.
function colorierLaLigne(lettres: string[]): string {
  const morceaux = lettres.join('').match(/#+|≈+|[^#≈]+/g) ?? []
  return morceaux
    .map((morceau) => {
      if (morceau.startsWith('#')) {
        return c.green('█'.repeat(morceau.length))
      }
      if (morceau.startsWith('≈')) {
        return c.cyan(morceau)
      }
      return c.blue('~'.repeat(morceau.length))
    })
    .join('')
}

function lireLAnnee(valeur: unknown, visiteur?: Visiteur): number {
  const annee = Number(valeur)
  if (Number.isInteger(annee) && annee >= ANNEE_DE_DEPART && annee <= ANNEE_DU_RETOUR) {
    return annee
  }
  return visiteur ? anneeActuelle(visiteur) : ANNEE_DU_RETOUR
}

export function ecranCarte(ctx: Contexte, anneeDemandee: unknown): string {
  const annee = lireLAnnee(anneeDemandee, ctx.visiteur)
  const montee = ((annee - ANNEE_DE_DEPART) / (ANNEE_DU_RETOUR - ANNEE_DE_DEPART)) * 100
  const corps = [
    '',
    centrer(c.bold(c.cyan(`LE MONDE EN ${annee}`))),
    '',
    ...carteEn(annee).map((ligne) => '   ' + ligne),
    '',
    '   ' + c.dim('Montée des eaux ') + barre(annee - ANNEE_DE_DEPART, ANNEE_DU_RETOUR - ANNEE_DE_DEPART, 40, c.cyan) + c.dim(` ${Math.round(montee)} %`),
    '   ' + c.green('█') + c.dim(' terre   ') + c.cyan('≈') + c.dim(' terre engloutie   ') + c.blue('~') + c.dim(' mer'),
    ...section('Les années'),
  ]
  corps.push(c.dim('  Choisissez une année entre 2026 et 2046 :'))
  corps.push(...commande(lien(ctx, '/carte', 'annee=2026'), 'Le monde au début du musée'))
  corps.push(...commande(lien(ctx, '/carte', 'annee=2036'), 'Le monde au milieu'))
  corps.push(...commande(lien(ctx, '/carte', 'annee=2046'), 'Le monde aujourd\'hui'))
  corps.push(...commande(lien(ctx, '/pupitre'), "Le Pupitre de l'Avenir"))
  return ecran(ctx, corps)
}

export function ecranPupitre(ctx: Contexte, message?: string): string {
  const v = ctx.visiteur
  const corps = ['', c.bold(c.yellow("LE PUPITRE DE L'AVENIR")) + c.dim(' · au fond du casino'), '']
  if (message) {
    corps.push(...encadrer([message], c.green), '')
  }
  corps.push(...paragraphe("Rembobinez le monde jusqu'en 2026, puis faites apparaître les inventions une à une. Chacune fait avancer le temps... et la mer."))

  if (!v) {
    corps.push(...section('Commandes'))
    corps.push(...commande(`curl -s -d "" ${ctx.base}/entrer`, "Entrer dans le musée d'abord"))
    corps.push(...commande(lien(ctx, '/carte', 'annee=2046'), 'Voir la carte du monde'))
    return ecran(ctx, corps)
  }

  const annee = anneeActuelle(v)
  corps.push('', c.bold(`Année affichée : ${annee}`) + c.dim(`  ·  ${v.inventionsSurLaCarte.length}/36 inventions sur la carte`))
  corps.push(...carteEn(annee).map((ligne) => '   ' + ligne))

  corps.push(...section('Commandes'))
  if (!v.dansLePasse) {
    corps.push(...commande(action(ctx, '/pupitre/rembobiner'), "Rembobiner le monde jusqu'en 2026"))
  } else {
    const invention = prochaineInvention(v)
    if (invention) {
      const prix = prixDeLInvention(invention)
      const nom = estDecouverte(v, invention.id) ? tronquer(invention.titre, 30) : `l'invention de ${invention.annee}`
      corps.push(...commande(action(ctx, '/pupitre/invention'), `Faire apparaître ${nom} (${prix} billet${prix > 1 ? 's' : ''})`))
    } else {
      corps.push(c.cyan('  Toutes les inventions sont sur la carte. ARCHIVE a quelque chose à vous dire :'))
      corps.push(...commande(lien(ctx, '/carnet'), 'Lire la fin dans le carnet'))
    }
    corps.push(...commande(action(ctx, '/pupitre/present'), 'Revenir au présent (2046)'))
  }
  corps.push(...commande(lien(ctx, '/carte', `annee=${annee}`), 'La carte seule'))
  return ecran(ctx, corps)
}

const CERTIFICAT = [
  '╔══════════════════════════════════════════════════════════╗',
  '║                  CERTIFICAT DE VISITE                    ║',
  "║        Musée des Réussites de l'Humanité · 2026-2046     ║",
  '║                                                          ║',
  '║       36 œuvres découvertes sur 36, quatre salles.       ║',
  '║          Le gardien vous salue. Il reste, lui.           ║',
  '╚══════════════════════════════════════════════════════════╝',
]

function lignesDuRecitFinal(): string[] {
  const lignes = ['', ...encadrer([c.bold(c.cyan('ARCHIVE vous raconte la vraie fin.'))], c.cyan)]
  for (const page of RECIT_FINAL) {
    lignes.push('', c.bold(c.cyan(page.titre)))
    for (const texte of page.paragraphes) {
      lignes.push(...paragraphe(texte))
    }
    if (page.avecLesIndices) {
      for (const indice of INDICES) {
        lignes.push(c.yellow('  • ') + c.bold(indice.nom))
        lignes.push(...paragraphe(c.italic(indice.ou), 4))
        lignes.push(...paragraphe(c.dim(indice.description), 4))
      }
    }
  }
  return lignes
}

export function ecranCarnet(ctx: Contexte): string {
  const v = ctx.visiteur
  const corps = ['', c.bold(c.yellow('LE CARNET DE VISITE')) + c.dim(' · ce que vous avez appris, salle par salle')]

  for (const salle of SALLES) {
    const oeuvres = OEUVRES_DANS_L_ORDRE.filter((oeuvre) => oeuvre.salle === salle.id)
    const decouvertes = oeuvres.filter((oeuvre) => estDecouverte(v, oeuvre.id))
    corps.push(...section(`Salle ${salle.numero} · ${salle.nom} (${decouvertes.length}/${oeuvres.length})`))
    if (decouvertes.length === 0) {
      corps.push(c.dim('  Rien encore. ' + salle.description))
    }
    for (const oeuvre of decouvertes) {
      corps.push(c.yellow(`  ${oeuvre.annee} `) + c.bold(oeuvre.titre))
      corps.push(...paragraphe(c.dim(oeuvre.resume), 7))
    }
  }

  if (v) {
    corps.push(...section("Ce qu'ARCHIVE pense de vous"), ...lignesDeLaPensee(etatDeLaTable(v).pensee))
  }

  if (v && v.activitesReussies.length >= OEUVRES_DANS_L_ORDRE.length) {
    corps.push('', ...CERTIFICAT.map((ligne) => '          ' + c.yellow(ligne)))
    corps.push('', c.bold(FIN_DU_MUSEE.titre))
    for (const texte of FIN_DU_MUSEE.paragraphes) {
      corps.push(...paragraphe(texte))
    }
    corps.push(...paragraphe(c.italic(FIN_DU_MUSEE.suite)))
  }

  if (v && (toutesLesInventionsSontApparues(v) || aVecu(v, FIN_DU_MONDE))) {
    noterUnMomentDuRecit(v, FIN_DU_MONDE)
    corps.push(...lignesDuRecitFinal())
  }

  corps.push(...section('Commandes'))
  corps.push(...commande(lien(ctx, '/salles'), 'Les salles'))
  corps.push(...commande(lien(ctx, '/pupitre'), "Le Pupitre de l'Avenir"))
  return ecran(ctx, corps)
}
