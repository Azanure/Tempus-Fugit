import type { Response } from 'express'
import { type Contexte, lien } from './ecrans'
import { centrer, commande, couleurs as c } from './mise-en-page'

// Une courte animation : la mer monte autour du musée, de 2026 à 2046. Douze images, moins de cinq secondes.
const MUSEE = [
  '                 |>                     ',
  '                 |                      ',
  '               /---\\                    ',
  '          ____/_____\\____               ',
  '         |  _   _   _   _ |             ',
  '         | | | | | | | | ||             ',
  '         | |_| |_| |_| |_||             ',
  '         |       ___      |             ',
  '         |      |   |     |             ',
  '     ____|______|___|_____|____         ',
  '    |__________________________|        ',
  '    |__________________________|        ',
]

const IMAGES = 12
const PAUSE_ENTRE_DEUX_IMAGES = 380
const EFFACER_L_ECRAN = '\x1b[2J\x1b[H'

function image(numero: number): string {
  const annee = 2026 + Math.round((numero / (IMAGES - 1)) * 20)
  const niveau = MUSEE.length - Math.round((numero / (IMAGES - 1)) * 9)
  const lignes = MUSEE.map((ligne, i) => {
    if (i < niveau) {
      return centrer(c.yellow(ligne))
    }
    const vague = numero % 2 === 0 ? '~≈' : '≈~'
    return centrer(c.blue(vague.repeat(ligne.length / 2)))
  })
  return [
    '',
    centrer(c.bold(c.cyan(`TEMPUS FUGIT · ${annee}`))),
    '',
    ...lignes,
    '',
    centrer(c.dim(`Niveau de la mer : +${Math.round((numero / (IMAGES - 1)) * 140)} cm`)),
    centrer(c.dim('Altitude : 0 m')),
  ].join('\n')
}

export function jouerLaMaree(ctx: Contexte, res: Response) {
  res.status(200).type('text/plain; charset=utf-8')
  res.setHeader('Cache-Control', 'no-cache')
  res.flushHeaders()

  let numero = 0
  const minuterie = setInterval(() => {
    res.write(EFFACER_L_ECRAN + image(numero) + '\n')
    numero++
    if (numero >= IMAGES) {
      clearInterval(minuterie)
      const fin = [
        '',
        centrer(c.italic('« Ici, on a toujours pied. » Le gardien')),
        '',
        ...commande(lien(ctx, '/'), 'Menu du musée'),
        '',
      ]
      res.end(fin.join('\n'))
    }
  }, PAUSE_ENTRE_DEUX_IMAGES)

  res.on('close', () => clearInterval(minuterie))
}
