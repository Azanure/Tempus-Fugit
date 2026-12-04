import { type CSSProperties, type ReactNode, useState } from 'react'

type Props = {
  recto: ReactNode
  verso?: ReactNode
  montreLeVerso?: boolean
  ternie?: boolean
  gagnante?: boolean
  rang?: number
  texteDuVerso?: string
  className?: string
}

export function Carte({
  recto,
  verso,
  montreLeVerso = false,
  ternie = false,
  gagnante = false,
  rang = 0,
  texteDuVerso = 'Carte face cachée',
  className = '',
}: Props) {
  // Une carte distribuée face visible se retourne en arrivant ; une carte cachée attend sa révélation.
  const [arriveeFaceVisible] = useState(!montreLeVerso)

  const classes = ['carte-de-jeu', className]
  if (montreLeVerso) {
    classes.push('carte-de-jeu-verso-visible')
  }
  if (arriveeFaceVisible) {
    classes.push('carte-de-jeu-arrivee-visible')
  }
  if (ternie) {
    classes.push('carte-de-jeu-ternie')
  }
  if (gagnante) {
    classes.push('carte-de-jeu-gagnante')
  }

  const style = { '--rang': rang } as CSSProperties

  return (
    <div className={classes.join(' ')} style={style}>
      <div className="carte-de-jeu-pivot">
        <div className="carte-de-jeu-face carte-de-jeu-recto" aria-hidden={montreLeVerso}>
          {recto}
        </div>
        <div className="carte-de-jeu-face carte-de-jeu-verso" aria-hidden={!montreLeVerso}>
          {verso ?? <span className="carte-de-jeu-motif" />}
          {montreLeVerso && !verso && <span className="pour-lecteur-d-ecran">{texteDuVerso}</span>}
        </div>
      </div>
    </div>
  )
}
