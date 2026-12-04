import type { PenseeDArchive, ReponseDeLaTable } from '../../shared/affirmations'
import { MISE_MAXIMUM, MISE_MINIMUM } from '../../shared/regles'
import { type Contexte, action, ecran, lien } from './ecrans'
import { barre, commande, completer, couleurs as c, encadrer, paragraphe, section } from './mise-en-page'

const CHOIX = [
  { choix: 'suivre', texte: "Suivre : vous croyez ARCHIVE" },
  { choix: 'denoncer', texte: 'Dénoncer : vous pensez qu\'elle bluffe' },
  { choix: 'verifier', texte: 'Vérifier : un indice, contre un gain plus petit' },
  { choix: 'coucher', texte: 'Se coucher : récupérer la moitié de la mise' },
]

export function lignesDeLaPensee(pensee: PenseeDArchive): string[] {
  const lignes = [c.dim("Ce qu'ARCHIVE pense savoir de vous, salle par salle :")]
  for (const estimation of pensee.estimations) {
    lignes.push(
      '  ' +
        completer(`Salle ${estimation.numero} · ${estimation.nom}`, 28) +
        barre(estimation.connaissance, 100, 20, c.magenta) +
        completer(` ${estimation.connaissance} %`, 7) +
        c.dim(`certitude ${estimation.certitude}`),
    )
  }
  lignes.push('  ' + completer('Envie de bluffer', 28) + barre(pensee.envieDeBluffer, 100, 20, c.red) + ` ${pensee.envieDeBluffer} %`)
  lignes.push(...paragraphe(c.italic(`« ${pensee.remarque} »`), 2))
  return lignes
}

export function ecranArchive(ctx: Contexte, table: ReponseDeLaTable | null): string {
  const corps = [
    '',
    c.bold(c.magenta("LA TABLE D'ARCHIVE")) + c.dim(' · elle affirme, vous misez'),
    ...paragraphe(c.dim("ARCHIVE énonce un fait sur une œuvre. Parfois elle bluffe. Elle choisit ses questions là où elle vous croit le plus faible.")),
  ]

  if (table?.issue) {
    const issue = table.issue
    const teinte = issue.juste === false ? c.red : c.green
    const lignes = [
      c.italic(`« ${issue.affirmation} »`),
      `L'affirmation était ${issue.etaitVraie ? 'vraie' : 'fausse'}. ` + teinte(c.bold(issue.gain > 0 ? `+${issue.gain} billets.` : 'Mise perdue.')),
      issue.correction,
      c.magenta(`ARCHIVE : ${issue.reaction}`),
    ]
    if (issue.murmure) {
      lignes.push(c.dim(`Elle murmure : ${issue.murmure}`))
    }
    corps.push('', ...encadrer(lignes, teinte))
  }

  if (table?.manche) {
    const manche = table.manche
    corps.push(
      '',
      ...encadrer(
        [
          c.magenta(c.bold('ARCHIVE affirme :')),
          c.italic(`« ${manche.affirmation} »`),
          '',
          c.dim(`Mise : ${manche.mise} · gain si juste : ${manche.gainSiJuste} · rendu si couché : ${manche.renduSiCouche}`),
          c.dim(manche.raison),
        ],
        c.magenta,
      ),
    )
  }

  if (table) {
    corps.push(...section("Ce qu'ARCHIVE pense de vous"), ...lignesDeLaPensee(table.pensee))
  }

  corps.push(...section('Jouer'))
  if (table?.manche) {
    for (const { choix, texte } of CHOIX) {
      if (choix === 'verifier' && table.manche.verifiee) {
        continue
      }
      corps.push(...commande(action(ctx, '/archive/choix', [`choix=${choix}`]), texte))
    }
  } else if (ctx.visiteur) {
    corps.push(...commande(action(ctx, '/archive/mise', ['mise=2']), `Miser (de ${MISE_MINIMUM} à ${MISE_MAXIMUM} billets)`))
  } else {
    corps.push(...commande(`curl -s -d "" ${ctx.base}/entrer`, "Miser : entrez d'abord dans le musée"))
  }
  corps.push(...commande(lien(ctx, '/vingt-ans'), '« Vingt ans »'))
  return ecran(ctx, corps)
}
