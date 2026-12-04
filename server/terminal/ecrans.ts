import { randomInt } from 'node:crypto'
import figlet from 'figlet'
import { INDICE, indicesAchetes, prochainIndice, trouverArticle } from '../../shared/boutique'
import { DIALOGUE, FIN_DU_DIALOGUE, DEMANDER_DES_BILLETS, NOM_DU_GARDIEN } from '../../shared/gardien'
import { trouverOeuvre } from '../../shared/oeuvres'
import { OEUVRES_DANS_L_ORDRE, estDebloquee, estDecouverte, raisonDuVerrou } from '../../shared/progression'
import { CASES_DE_LA_ROUE, GAIN_SUR_UN_NUMERO, GAIN_SUR_UNE_COULEUR, NOM_DE_LA_ROUE } from '../../shared/roue'
import { MISE_MAXIMUM, MISE_MINIMUM, PRIX_DEVOILEMENT } from '../../shared/regles'
import { SALLES } from '../../shared/salles'
import type { Oeuvre, Pari, ResultatTirage, Visiteur } from '../../shared/types'
import { totalDeLaMain, type Carte, type Conseil, type ReponseVingtAns } from '../../shared/vingtAns'
import { classementDesCoeurs, coeursDeLOeuvre } from '../coeurs'
import type { ResultatDEpreuve } from '../epreuve'
import { vueDeLOeuvre } from '../visiteurs'
import { RIDEAU, VOILE, dessinDeLaForme } from './dessins'
import {
  LARGEUR,
  aligner,
  barre,
  centrer,
  commande,
  completer,
  couleurs as c,
  encadrer,
  limiterA80Colonnes,
  paragraphe,
  section,
  tronquer,
} from './mise-en-page'

export type Contexte = {
  base: string
  visiteur?: Visiteur
}

const NOM = 'TEMPUS FUGIT'
const SOUS_TITRE = "Musée des Réussites de l'Humanité · 2026-2046"

// ---- Les commandes, avec le code du visiteur déjà rempli ----

export function lien(ctx: Contexte, chemin: string, parametre?: string): string {
  const parametres = ctx.visiteur ? [`v=${ctx.visiteur.code}`] : []
  if (parametre) {
    parametres.push(parametre)
  }
  const requete = parametres.length > 0 ? '?' + parametres.join('&') : ''
  return `curl -s "${ctx.base}${chemin}${requete}"`
}

export function action(ctx: Contexte, chemin: string, champs: string[] = []): string {
  const donnees = ctx.visiteur ? [`v=${ctx.visiteur.code}`, ...champs] : champs
  const options = donnees.length > 0 ? donnees.map((champ) => `-d ${champ}`).join(' ') : '-d ""'
  return `curl -s ${options} ${ctx.base}${chemin}`
}

function numeroDeLOeuvre(oeuvre: Oeuvre): number {
  return OEUVRES_DANS_L_ORDRE.indexOf(oeuvre) + 1
}

// ---- Le cadre commun à tous les écrans ----

function altitude(): string {
  const leBug = randomInt(7) === 0
  return leBug ? c.red('Altitude : -14 m') : c.dim('Altitude : 0 m')
}

function entete(ctx: Contexte): string[] {
  const lignes = [aligner(c.bold(c.yellow(NOM)) + c.dim('  ·  ' + SOUS_TITRE), altitude())]
  if (ctx.visiteur) {
    const v = ctx.visiteur
    const decouvertes = v.activitesReussies.length
    lignes.push(
      aligner(
        c.cyan(`Visiteur ${v.code}`),
        c.yellow(`${v.billets} billet${v.billets > 1 ? 's' : ''}`) + c.dim(`  ·  ${decouvertes}/36 découvertes`),
      ),
    )
  } else {
    lignes.push(c.dim('Visite en lecture seule.') + ' ' + c.cyan(`curl -s -d "" ${ctx.base}/entrer`) + c.dim(' pour jouer.'))
  }
  lignes.push(c.dim('═'.repeat(LARGEUR)))
  return lignes
}

function pied(ctx: Contexte): string[] {
  return [
    '',
    c.dim('─'.repeat(LARGEUR)),
    ...commande(lien(ctx, '/'), 'Menu du musée'),
    c.dim('Version 3D : ouvrez ') + c.underline(ctx.base) + c.dim(' dans un navigateur'),
    '',
  ]
}

export function ecran(ctx: Contexte, corps: string[]): string {
  return limiterA80Colonnes([...entete(ctx), ...corps, ...pied(ctx)]).join('\n')
}

function titreEnGrand(): string[] {
  const dessin = figlet.textSync('Tempus Fugit', { font: 'Standard' }).split('\n')
  const teintes = [c.yellow, c.yellow, c.red, c.magenta, c.blue, c.cyan]
  return dessin
    .filter((ligne) => ligne.trim() !== '')
    .map((ligne, i) => centrer(teintes[i % teintes.length](c.bold(ligne))))
}

// ---- Accueil ----

export function ecranAccueil(ctx: Contexte): string {
  const corps = [
    ...titreEnGrand(),
    centrer(c.italic(c.yellow(SOUS_TITRE))),
    '',
    ...encadrer([
      c.bold('En 2046, un musée flotte encore au-dessus de la mer.'),
      "Il expose 36 réussites de l'Humanité, de 2026 à 2046, en quatre salles.",
      'Découvrez-les une à une, et comprenez ce que le gardien ne dit pas.',
    ]),
    '',
    ...encadrer(
      [
        c.bold(c.red('♥ Coups de cœur partagés avec la 3D')),
        "Donnez votre coup de cœur à une œuvre découverte : le compteur monte aussi sur son cartel dans le musée 3D, pour tous les visiteurs.",
        c.cyan(ctx.visiteur ? action(ctx, '/oeuvres/1/coeur') : `curl -s -d v=VOTRE-CODE ${ctx.base}/oeuvres/1/coeur`),
      ],
      c.red,
    ),
  ]

  corps.push(...section('Entrer dans le musée'))
  if (ctx.visiteur) {
    corps.push(c.green(`Vous êtes déjà entré : votre code est ${c.bold(ctx.visiteur.code)}.`))
  } else {
    corps.push(...paragraphe("Prenez un code de visiteur (aucun compte, aucun mot de passe) : il garde vos billets et vos découvertes. Il est déjà rempli dans les commandes qui suivent."))
    corps.push(...commande(`curl -s -d "" ${ctx.base}/entrer`, 'Recevoir un code de visiteur'))
  }

  corps.push(...section('Commandes'))
  corps.push(
    ...commande(lien(ctx, '/salles'), 'Les 4 salles et les 36 œuvres'),
    ...commande(lien(ctx, '/oeuvres/1'), "Une œuvre (1 à 36, dans l'ordre)"),
    ...commande(lien(ctx, '/oeuvres/1/epreuve'), "L'épreuve d'ARCHIVE : vrai ou faux ?"),
    ...commande(lien(ctx, '/coeurs'), 'Le classement des coups de cœur'),
    ...commande(lien(ctx, '/gardien'), 'Parler au gardien'),
    ...commande(lien(ctx, '/boutique'), 'La boutique : les indices du gardien'),
    ...commande(lien(ctx, '/vingt-ans'), 'Casino : « Vingt ans », avec ARCHIVE'),
    ...commande(lien(ctx, '/roue'), `Casino : ${NOM_DE_LA_ROUE}`),
    ...commande(lien(ctx, '/archive'), "Casino : la table d'ARCHIVE, qui bluffe"),
    ...commande(lien(ctx, '/pupitre'), "Le Pupitre de l'Avenir et la carte du monde"),
    ...commande(lien(ctx, '/carnet'), 'Votre carnet de visite'),
    ...commande(`curl -sN ${ctx.base}/maree`, 'Animation : la mer monte (5 s)'),
    ...commande(lien(ctx, '/aide'), 'Revoir ce menu'),
  )
  return ecran(ctx, corps)
}

export function ecranEntree(ctx: Contexte & { visiteur: Visiteur }): string {
  const v = ctx.visiteur
  const corps = [
    '',
    ...encadrer(
      [
        c.bold(c.green('Bienvenue au musée.')),
        '',
        'Votre code de visiteur : ' + c.bold(c.yellow(v.code)),
        `Vous recevez ${v.billets} billets. Gardez ce code : ajoutez ?v=${v.code} aux commandes,`,
        'ou v=' + v.code + ' dans le corps des actions. Les commandes ci-dessous sont prêtes.',
        c.dim('Cette visite est propre au terminal : elle ne se reprend pas dans la 3D.'),
      ],
      c.green,
    ),
    ...section('Pour commencer'),
    ...commande(lien(ctx, '/gardien'), "Écouter le gardien à l'entrée"),
    ...commande(lien(ctx, '/oeuvres/1'), 'Voir la première œuvre'),
    ...commande(lien(ctx, '/oeuvres/1/epreuve'), "Passer l'épreuve de la première œuvre"),
    ...commande(lien(ctx, '/salles'), 'Le plan des salles'),
  ]
  return ecran(ctx, corps)
}

// ---- Les salles ----

type EtatDeLOeuvre = 'rideau' | 'voilee' | 'aDecouvrir' | 'decouverte'

function etatDeLOeuvre(oeuvre: Oeuvre, visiteur?: Visiteur): EtatDeLOeuvre {
  if (estDecouverte(visiteur, oeuvre.id)) {
    return 'decouverte'
  }
  if (!estDebloquee(visiteur, oeuvre.id)) {
    return 'rideau'
  }
  if (vueDeLOeuvre(oeuvre, visiteur).cachee) {
    return 'voilee'
  }
  return 'aDecouvrir'
}

const ETIQUETTES: Record<EtatDeLOeuvre, string> = {
  rideau: c.dim('derrière le rideau'),
  voilee: c.magenta('voilée'),
  aDecouvrir: c.yellow('à découvrir'),
  decouverte: c.green('✔ découverte'),
}

function titreVisible(oeuvre: Oeuvre, visiteur?: Visiteur): string {
  const vue = vueDeLOeuvre(oeuvre, visiteur)
  if (vue.details) {
    return vue.details.titre
  }
  return vue.cachee ? 'Œuvre voilée' : '· · ·'
}

export function ecranSalles(ctx: Contexte): string {
  const corps: string[] = []
  let prochaine: Oeuvre | undefined

  for (const salle of SALLES) {
    const oeuvres = OEUVRES_DANS_L_ORDRE.filter((oeuvre) => oeuvre.salle === salle.id)
    const faites = oeuvres.filter((oeuvre) => estDecouverte(ctx.visiteur, oeuvre.id)).length

    corps.push('')
    corps.push(
      aligner(
        c.bold(c.yellow(`SALLE ${salle.numero} · ${salle.nom.toUpperCase()}`)) + c.dim(`  ${salle.periode}`),
        barre(faites, oeuvres.length, 18) + ` ${faites}/${oeuvres.length}`,
      ),
    )
    corps.push(c.italic(c.dim(salle.description)))
    corps.push(c.dim(completer('  N°  Année', 12) + completer('Œuvre', 40) + completer('État', 20) + '♥'))

    for (const oeuvre of oeuvres) {
      const etat = etatDeLOeuvre(oeuvre, ctx.visiteur)
      if (!prochaine && etat !== 'decouverte') {
        prochaine = oeuvre
      }
      const numero = String(numeroDeLOeuvre(oeuvre)).padStart(4)
      const titre = completer(tronquer(titreVisible(oeuvre, ctx.visiteur), 38), 40)
      const coeurs = coeursDeLOeuvre(oeuvre.id)
      corps.push(
        c.dim(numero) +
          '  ' +
          String(oeuvre.annee) +
          '  ' +
          (etat === 'rideau' ? c.dim(titre) : titre) +
          completer(ETIQUETTES[etat], 20) +
          (coeurs > 0 ? c.red(`♥ ${coeurs}`) : c.dim('♥ 0')),
      )
    }
  }

  corps.push(...section('Suite de la visite'))
  if (prochaine) {
    const n = numeroDeLOeuvre(prochaine)
    corps.push(...commande(lien(ctx, `/oeuvres/${n}`), `La prochaine œuvre (n° ${n})`))
  } else {
    corps.push(c.green('Vous avez tout découvert. Le gardien a peut-être quelque chose à vous dire.'))
  }
  corps.push(...commande(lien(ctx, '/coeurs'), 'Le classement des coups de cœur'))
  return ecran(ctx, corps)
}

// ---- Une œuvre ----

export function oeuvreParNumero(numero: string): Oeuvre | undefined {
  if (!/^\d+$/.test(numero)) {
    return undefined
  }
  return OEUVRES_DANS_L_ORDRE[Number(numero) - 1]
}

function navigationEntreOeuvres(ctx: Contexte, n: number): string[] {
  const lignes: string[] = []
  if (n > 1) {
    lignes.push(...commande(lien(ctx, `/oeuvres/${n - 1}`), 'Œuvre précédente'))
  }
  if (n < OEUVRES_DANS_L_ORDRE.length) {
    lignes.push(...commande(lien(ctx, `/oeuvres/${n + 1}`), 'Œuvre suivante'))
  }
  lignes.push(...commande(lien(ctx, '/salles'), 'Retour aux salles'))
  return lignes
}

export function ecranOeuvre(ctx: Contexte, oeuvre: Oeuvre, message?: string): string {
  const n = numeroDeLOeuvre(oeuvre)
  const salle = SALLES.find((s) => s.id === oeuvre.salle)
  const vue = vueDeLOeuvre(oeuvre, ctx.visiteur)
  const etat = etatDeLOeuvre(oeuvre, ctx.visiteur)
  const corps: string[] = ['']

  if (message) {
    corps.push(...encadrer([message], c.green), '')
  }

  corps.push(
    aligner(
      c.bold(`Œuvre ${n}/36`) + c.dim(` · ${oeuvre.annee} · salle ${salle?.numero} · ${salle?.nom}`),
      ETIQUETTES[etat],
    ),
  )

  if (etat === 'rideau') {
    corps.push('', ...RIDEAU.map((ligne) => c.dim(ligne)), '')
    corps.push(...paragraphe(raisonDuVerrou(ctx.visiteur, oeuvre.id) ?? ''))
    corps.push(...section('Commandes'), ...navigationEntreOeuvres(ctx, n))
    return ecran(ctx, corps)
  }

  if (etat === 'voilee') {
    corps.push('', ...VOILE.map((ligne) => c.magenta(ligne)), '')
    corps.push(...paragraphe(`Un voile cache cette œuvre de ${oeuvre.annee}. Il coûte ${PRIX_DEVOILEMENT} billet à lever.`))
    corps.push(...section('Commandes'))
    corps.push(...commandeOuEntree(ctx, action(ctx, `/oeuvres/${n}/devoiler`), `Lever le voile (${PRIX_DEVOILEMENT} billet)`))
    corps.push(...navigationEntreOeuvres(ctx, n))
    return ecran(ctx, corps)
  }

  const details = vue.details!
  const dessin = dessinDeLaForme(oeuvre.forme)
  const cartel = [
    c.bold(c.yellow(details.titre.toUpperCase())),
    c.cyan(details.categorie) + c.dim(` · ${oeuvre.annee}`),
    details.lieu ? c.dim(details.lieu) : '',
  ]
  const hauteur = Math.max(dessin.length, cartel.length)
  const cadre: string[] = []
  for (let i = 0; i < hauteur; i++) {
    cadre.push(completer(c.yellow(dessin[i] ?? ''), 20) + (cartel[i] ?? ''))
  }
  cadre.push('', c.italic(details.resume))
  if (etat === 'decouverte') {
    cadre.push('', details.histoire)
  }
  cadre.push('', c.red(`♥ ${vue.coeurs} coup${vue.coeurs > 1 ? 's' : ''} de cœur`) + (vue.coeurDonne ? c.dim(' (dont le vôtre)') : ''))
  corps.push(...encadrer(cadre))

  corps.push(...section('Commandes'))
  if (etat === 'aDecouvrir') {
    corps.push(...paragraphe(c.dim("Découvrez-la pour lire son histoire : ARCHIVE affirme quelque chose, à vous de dire si c'est vrai.")))
    corps.push(...commandeOuEntree(ctx, lien(ctx, `/oeuvres/${n}/epreuve`), "Lire l'affirmation d'ARCHIVE"))
  } else if (!vue.coeurDonne) {
    corps.push(...commandeOuEntree(ctx, action(ctx, `/oeuvres/${n}/coeur`), '♥ Coup de cœur, il apparaît aussi dans la 3D'))
  }
  corps.push(...navigationEntreOeuvres(ctx, n))
  return ecran(ctx, corps)
}

function commandeOuEntree(ctx: Contexte, ligne: string, description: string): string[] {
  if (ctx.visiteur) {
    return commande(ligne, description)
  }
  return commande(`curl -s -d "" ${ctx.base}/entrer`, `${description} : entrez d'abord`)
}

// ---- L'épreuve d'ARCHIVE ----

export function ecranEpreuve(ctx: Contexte, oeuvre: Oeuvre, affirmation: string): string {
  const n = numeroDeLOeuvre(oeuvre)
  const corps = [
    '',
    c.bold(`L'épreuve de l'œuvre ${n}/36`) + c.dim(` · ${titreVisible(oeuvre, ctx.visiteur)}`),
    '',
    ...encadrer([c.magenta(c.bold('ARCHIVE affirme :')), '', c.italic(`« ${affirmation} »`)], c.magenta),
    '',
    ...paragraphe('Vrai ou faux ? Une bonne réponse découvre l\'œuvre, rapporte des billets et ouvre la suivante.'),
    ...section('Répondre'),
    ...commande(action(ctx, `/oeuvres/${n}/epreuve`, ['reponse=vrai']), 'Vrai'),
    ...commande(action(ctx, `/oeuvres/${n}/epreuve`, ['reponse=faux']), 'Faux'),
    ...commande(lien(ctx, `/oeuvres/${n}`), "Revoir l'œuvre"),
  ]
  return ecran(ctx, corps)
}

export function ecranResultatDEpreuve(ctx: Contexte, oeuvre: Oeuvre, resultat: ResultatDEpreuve): string {
  const n = numeroDeLOeuvre(oeuvre)
  const corps: string[] = ['']

  if (resultat.juste) {
    const gains = [`+${resultat.billetsGagnes} billets`]
    if (resultat.bonusDeSalle > 0) {
      gains.push(`+${resultat.bonusDeSalle} pour la salle terminée`)
    }
    corps.push(
      ...encadrer(
        [
          c.bold(c.green('✔ Juste !')) + ` L'affirmation était ${resultat.etaitVraie ? 'vraie' : 'fausse'}.`,
          c.yellow(gains.join(' · ')),
          '',
          resultat.correction,
        ],
        c.green,
      ),
    )
    corps.push(...section('Et maintenant'))
    corps.push(...commande(lien(ctx, `/oeuvres/${n}`), "Lire toute l'histoire de l'œuvre"))
    corps.push(...commande(action(ctx, `/oeuvres/${n}/coeur`), '♥ Coup de cœur, il apparaît aussi dans la 3D'))
    if (n < OEUVRES_DANS_L_ORDRE.length) {
      corps.push(...commande(lien(ctx, `/oeuvres/${n + 1}`), "L'œuvre suivante vient de s'ouvrir"))
    }
  } else {
    corps.push(
      ...encadrer(
        [
          c.bold(c.red('✘ Raté.')) + ` L'affirmation était ${resultat.etaitVraie ? 'vraie' : 'fausse'}.`,
          '',
          resultat.correction,
        ],
        c.red,
      ),
    )
    corps.push(...section('Réessayer'))
    corps.push(...commande(lien(ctx, `/oeuvres/${n}/epreuve`), 'Une nouvelle affirmation'))
  }
  corps.push(...commande(lien(ctx, '/salles'), 'Retour aux salles'))
  return ecran(ctx, corps)
}

// ---- Coups de cœur ----

export function ecranCoupDeCoeur(ctx: Contexte, oeuvre: Oeuvre, total: number): string {
  const n = numeroDeLOeuvre(oeuvre)
  const corps = [
    '',
    ...encadrer(
      [
        c.red(c.bold('♥ Merci !')) + ` « ${oeuvre.titre} » a maintenant ${total} coup${total > 1 ? 's' : ''} de cœur.`,
        "Ouvrez le site dans un navigateur : le compteur de son cartel dans le musée 3D a changé lui aussi.",
      ],
      c.red,
    ),
    ...section('Commandes'),
    ...commande(lien(ctx, '/coeurs'), 'Le classement public'),
    ...commande(lien(ctx, `/oeuvres/${n}`), "Revoir l'œuvre"),
  ]
  return ecran(ctx, corps)
}

export function ecranCoeurs(ctx: Contexte): string {
  const classement = classementDesCoeurs()
  const maximum = Math.max(1, classement[0]?.coeurs ?? 0)
  const corps = [
    '',
    c.bold(c.red('♥ LES COUPS DE CŒUR DU PUBLIC')),
    c.dim('Partagés par tous les visiteurs : site 3D, terminal et assistants.'),
    '',
  ]

  classement.slice(0, 15).forEach((ligne, i) => {
    const oeuvre = trouverOeuvre(ligne.oeuvre)!
    const rang = completer(c.dim(`${i + 1}.`), 4)
    const titre = completer(tronquer(titreVisible(oeuvre, ctx.visiteur), 34), 36)
    corps.push(
      rang + c.dim(String(ligne.annee)) + '  ' + titre + barre(ligne.coeurs, maximum, 24, c.red) + ' ' + c.red(String(ligne.coeurs)),
    )
  })

  const total = classement.reduce((somme, ligne) => somme + ligne.coeurs, 0)
  corps.push('', c.dim(`${total} coups de cœur donnés en tout.`))
  corps.push(...section('Commandes'))
  corps.push(...commande(ctx.visiteur ? action(ctx, '/oeuvres/N/coeur') : `curl -s -d v=VOTRE-CODE ${ctx.base}/oeuvres/N/coeur`, '♥ Votre coup de cœur à une œuvre découverte (N = 1 à 36)'))
  corps.push(...commande(lien(ctx, '/salles'), 'Les salles'))
  return ecran(ctx, corps)
}

// ---- Le gardien ----

export function ecranGardien(ctx: Contexte, idReplique: string, message?: string): string | null {
  const replique = DIALOGUE[idReplique]
  if (!replique && !message) {
    return null
  }

  const corps: string[] = ['']
  const portrait = ['   .---.', '  / o o \\', '  \\  ^  /', '   |~~~|', '  /|___|\\']
  const texte = message ?? replique.texte
  corps.push(...portrait.map((ligne, i) => completer(c.yellow(ligne), 14) + (i === 2 ? c.bold(NOM_DU_GARDIEN) : '')))
  corps.push(...encadrer([c.italic(texte)]))
  corps.push(...section('Répondre'))

  const choix = replique?.choix ?? DIALOGUE.accueil.choix
  for (const reponse of choix) {
    if (reponse.suivant === FIN_DU_DIALOGUE) {
      corps.push(...commande(lien(ctx, '/salles'), reponse.texte))
    } else if (reponse.suivant === DEMANDER_DES_BILLETS) {
      corps.push(...commandeOuEntree(ctx, action(ctx, '/gardien/billets'), reponse.texte))
    } else if (DIALOGUE[reponse.suivant]) {
      corps.push(...commande(lien(ctx, `/gardien/${reponse.suivant}`), reponse.texte))
    }
  }
  return ecran(ctx, corps)
}

// ---- La boutique du gardien ----

export function ecranBoutique(ctx: Contexte, message?: string): string {
  const prix = trouverArticle(INDICE)?.prix ?? 0
  const corps = ['', c.bold(c.yellow('LA BOUTIQUE DU GARDIEN')) + c.dim(' · des indices sur le secret du musée'), '']

  if (message) {
    corps.push(...encadrer([c.italic(message)]), '')
  }

  corps.push(...paragraphe(`Un indice coûte ${prix} billets. Le gardien vous dit où regarder, sans tout vous dire.`))

  const achetes = ctx.visiteur ? indicesAchetes(ctx.visiteur.ameliorations) : []
  corps.push(...section(`Vos indices (${achetes.length})`))
  if (achetes.length === 0) {
    corps.push(c.dim('  Aucun pour le moment.'))
  }
  for (const indice of achetes) {
    corps.push(c.yellow('  • ') + c.bold(indice.nom))
    corps.push(...paragraphe(c.dim(indice.ou), 4))
  }

  corps.push(...section('Commandes'))
  if (!ctx.visiteur || prochainIndice(ctx.visiteur.ameliorations)) {
    corps.push(...commandeOuEntree(ctx, action(ctx, '/boutique/indice'), `Acheter un indice (${prix} billets)`))
  } else {
    corps.push(c.dim("  Le gardien n'a plus rien à vous apprendre."))
  }
  corps.push(...commande(lien(ctx, '/gardien'), 'Parler au gardien'))
  corps.push('', c.dim('La boussole, les portes du temps et les billets décorés se trouvent dans la version 3D.'))
  return ecran(ctx, corps)
}

// ---- Vingt ans ----

function carteEnTexte(carte: Carte): string {
  const oeuvre = trouverOeuvre(carte.id)
  return c.yellow(`[${carte.annee}]`) + ` +${carte.valeur} ans ` + c.dim(tronquer(oeuvre?.titre ?? '', 44))
}

const ISSUES: Record<string, string> = {
  'vingt-ans-pile': c.green(c.bold('Vingt ans pile ! 2046 atteint du premier coup.')),
  gagne: c.green(c.bold('Gagné : vous êtes plus près de 2046 que la banque.')),
  egalite: c.yellow(c.bold('Égalité : votre mise vous est rendue.')),
  perdu: c.red(c.bold('Perdu : la banque est plus près de 2046.')),
  'trop-tard': c.red(c.bold('Trop tard : la mer est arrivée.')),
}

export function ecranVingtAns(ctx: Contexte, etat: ReponseVingtAns | null, conseil: Conseil | null): string {
  const corps = [
    '',
    c.bold(c.yellow('« VINGT ANS »')) + c.dim(' · la table de cartes du casino'),
    ...paragraphe(c.dim("Chaque carte est une œuvre et fait avancer le temps. Approchez 20 ans (2046) sans les dépasser, et finissez plus près que la banque, qui s'arrête à 17.")),
    '',
  ]

  const partie = etat?.partie
  if (partie) {
    corps.push(c.bold(`Votre main : ${totalDeLaMain(partie.mainDuVisiteur)} ans`) + c.dim(`  (mise : ${partie.mise})`))
    corps.push(...partie.mainDuVisiteur.map((carte) => '  ' + carteEnTexte(carte)))
    corps.push('', c.bold(`La banque : ${partie.carteCacheeDeLaBanque ? '?' : totalDeLaMain(partie.mainDeLaBanque) + ' ans'}`))
    corps.push(...partie.mainDeLaBanque.map((carte) => '  ' + carteEnTexte(carte)))
    if (partie.carteCacheeDeLaBanque) {
      corps.push('  ' + c.dim('[????] carte cachée'))
    }
    if (partie.issue) {
      corps.push('', ISSUES[partie.issue] + c.yellow(`  ${partie.billetsRendus} billet(s) rendus.`))
    }
  }

  if (conseil) {
    corps.push(...section("Le conseil d'ARCHIVE"))
    const pourcent = (valeur: number) => `${Math.round(valeur * 100)} %`
    corps.push(
      ...encadrer(
        [
          completer('Chances de ne pas dépasser en tirant', 48) + c.bold(pourcent(conseil.chancesDeNePasDepasser)),
          completer('Chances que la banque dépasse', 48) + c.bold(pourcent(conseil.chancesQueLaBanqueDepasse)),
          completer('Billets espérés si vous restez', 48) + c.bold(conseil.esperanceSiTuRestes.toFixed(2)),
          completer('Billets espérés si vous tirez', 48) + c.bold(conseil.esperanceSiTuTires.toFixed(2)),
          '',
          c.magenta(c.bold(`ARCHIVE : ${conseil.recommandation === 'tirer' ? 'tirez' : 'restez'}.`)) + ' ' + conseil.explication,
          c.dim(`Calcul exact sur les ${conseil.cartesInconnues} cartes encore inconnues.`),
        ],
        c.magenta,
      ),
    )
  }

  corps.push(...section('Jouer'))
  if (partie?.enCours) {
    corps.push(...commande(action(ctx, '/vingt-ans/tirer'), 'Tirer une carte'))
    corps.push(...commande(action(ctx, '/vingt-ans/rester'), 'Rester'))
  } else {
    corps.push(...commandeOuEntree(ctx, action(ctx, '/vingt-ans/mise', ['mise=2']), `Miser (de ${MISE_MINIMUM} à ${MISE_MAXIMUM} billets)`))
  }
  corps.push(...commande(lien(ctx, '/roue'), NOM_DE_LA_ROUE))
  return ecran(ctx, corps)
}

// ---- La Roue des Marées ----

function caseEnTexte(numero: number): string {
  const laCase = CASES_DE_LA_ROUE[numero]
  const teinte = laCase.couleur === 'rouge' ? c.red : laCase.couleur === 'noir' ? c.white : c.green
  return teinte(`${String(laCase.numero).padStart(2)} ${laCase.ville}`)
}

export function ecranRoue(ctx: Contexte, tirage?: { resultat: ResultatTirage; pari: Pari; mise: number }): string {
  const corps = ['', c.bold(c.cyan(NOM_DE_LA_ROUE.toUpperCase())) + c.dim(' · chaque case porte le nom d\'une ville côtière'), '']

  const total = CASES_DE_LA_ROUE.length
  const tiree = tirage?.resultat.caseTiree
  for (let i = 0; i < Math.ceil(total / 3); i++) {
    let ligne = '  '
    for (let j = 0; j < 3; j++) {
      const numero = i + j * Math.ceil(total / 3)
      if (numero >= total) {
        continue
      }
      const texte = caseEnTexte(numero)
      ligne += numero === tiree ? c.inverse(completer(texte, 22)) + '  ' : completer(texte, 22) + '  '
    }
    corps.push(ligne)
  }

  if (tirage) {
    const { resultat, pari, mise } = tirage
    const laCase = CASES_DE_LA_ROUE[resultat.caseTiree]
    corps.push('')
    corps.push(
      ...encadrer(
        [
          `La roue s'arrête sur ${c.bold(caseEnTexte(resultat.caseTiree))} (${laCase.couleur}).`,
          `Votre pari : ${pari}, ${mise} billet${mise > 1 ? 's' : ''}.`,
          resultat.gagne ? c.green(c.bold(`Gagné : +${resultat.gain} billets.`)) : c.red(c.bold('Perdu. La mer garde la mise.')),
        ],
        resultat.gagne ? c.green : c.red,
      ),
    )
  }

  corps.push('', c.dim(`Couleur : gain x${GAIN_SUR_UNE_COULEUR}. Numéro : gain x${GAIN_SUR_UN_NUMERO}. Le 0 (vert) n'est ni rouge ni noir.`))
  corps.push(...section('Parier'))
  corps.push(...commandeOuEntree(ctx, action(ctx, '/roue', ['pari=rouge', 'mise=1']), 'Sur le rouge'))
  if (ctx.visiteur) {
    corps.push(...commande(action(ctx, '/roue', ['pari=7', 'mise=1']), 'Sur un numéro (0 à 12)'))
  }
  corps.push(...commande(lien(ctx, '/vingt-ans'), '« Vingt ans »'))
  return ecran(ctx, corps)
}

// ---- Erreurs ----

export function ecranErreur(ctx: Contexte, message: string): string {
  return ecran(ctx, ['', ...encadrer([c.bold(c.red('Impossible.')), message], c.red), ...section('Commandes'), ...commande(lien(ctx, '/salles'), 'Les salles')])
}

export function ecranSansVisiteur(ctx: Contexte): string {
  return ecran(ctx, [
    '',
    ...encadrer(
      [
        c.bold('Il vous faut un code de visiteur pour cette action.'),
        "Entrez dans le musée : c'est gratuit, sans compte ni mot de passe.",
        c.cyan(`curl -s -d "" ${ctx.base}/entrer`),
        c.dim('Si vous avez déjà un code, ajoutez ?v=CODE (ou -d v=CODE pour une action).'),
      ],
      c.yellow,
    ),
  ])
}

export function ecranIntrouvable(ctx: Contexte): string {
  return ecran(ctx, [
    '',
    ...encadrer(
      [c.bold(c.red('404 · Cette salle n\'existe pas.')), 'Le gardien hausse les épaules : « Ici, il n\'y a que la mer. »'],
      c.red,
    ),
    ...section('Commandes'),
    ...commande(lien(ctx, '/'), 'Le menu'),
    ...commande(lien(ctx, '/salles'), 'Les salles'),
  ])
}
