import { useEffect, useId, useReducer, useRef, useState } from 'react'
import {
  kilosDeLaCouche,
  poserUneCouche,
  premiereCouche,
  type Couche,
  type DonneesCoffrage,
  type ReponseCoffrage,
} from '../../../../shared/miniJeux/coffrage'
import { mouvementsReduits } from '../../reglages'
import { touchesDuJeu, useBoucle, useFocusAuDemarrage } from './outils'
import type { PropsDuMiniJeu } from './types'
import './coffrage.css'

type Phase = 'glisse' | 'fini'

type Chute = Couche & {
  y: number
  vitesse: number
}

const SOL = 208
const HAUTEUR_DE_COUCHE = 18
const PESANTEUR = 900
const VITESSE_SI_MOUVEMENTS_REDUITS = 0.7
const DELAI_AVANT_LA_FIN = 1200

function hautDeLaCouche(rang: number): number {
  return SOL - (rang + 1) * HAUTEUR_DE_COUCHE
}

export function Coffrage({ donnees, enPause, annoncer, terminer }: PropsDuMiniJeu<DonneesCoffrage>) {
  const { couches, largeurDeLaScene, largeurInitiale, tolerance, kilosParPixel } = donnees

  const [posees, setPosees] = useState<Couche[]>(() => [premiereCouche(largeurDeLaScene, largeurInitiale)])
  const [positions, setPositions] = useState<number[]>([])
  const [phase, setPhase] = useState<Phase>('glisse')
  const [message, setMessage] = useState('')
  const [, redessiner] = useReducer((image: number) => image + 1, 0)

  const x = useRef(0)
  const sens = useRef(1)
  const chutes = useRef<Chute[]>([])
  const fin = useRef(0)
  const zone = useFocusAuDemarrage<HTMLDivElement>()
  const idDeLAide = useId()

  useEffect(() => () => window.clearTimeout(fin.current), [])

  const dessous = posees[posees.length - 1]
  const montees = posees.length - 1
  const kilos = posees.slice(1).reduce((total, couche) => total + kilosDeLaCouche(couche, kilosParPixel), 0)
  const vitesse = donnees.vitesseInitiale + donnees.acceleration * montees

  function glisser(secondes: number) {
    const ralenti = mouvementsReduits() ? VITESSE_SI_MOUVEMENTS_REDUITS : 1
    const bout = largeurDeLaScene - dessous.largeur
    x.current += sens.current * vitesse * ralenti * secondes
    if (x.current >= bout) {
      x.current = bout
      sens.current = -1
    } else if (x.current <= 0) {
      x.current = 0
      sens.current = 1
    }
  }

  function faireTomber(secondes: number) {
    for (const chute of chutes.current) {
      chute.vitesse += PESANTEUR * secondes
      chute.y += chute.vitesse * secondes
    }
    chutes.current = chutes.current.filter((chute) => chute.y < SOL + 40)
  }

  function avancer(secondes: number) {
    if (phase === 'glisse') {
      glisser(secondes)
    }
    faireTomber(secondes)
    redessiner()
  }

  useBoucle(avancer, !enPause && (phase === 'glisse' || chutes.current.length > 0))

  function lacherUnMorceau(morceau: Couche) {
    if (morceau.largeur > 0 && !mouvementsReduits()) {
      chutes.current.push({ ...morceau, y: hautDeLaCouche(posees.length), vitesse: 0 })
    }
  }

  function finirBientot(texte: string, toutesLesPositions: number[]) {
    setPhase('fini')
    setMessage(texte)
    annoncer(texte)
    const reponse: ReponseCoffrage = { positions: toutesLesPositions }
    fin.current = window.setTimeout(() => terminer(reponse), DELAI_AVANT_LA_FIN)
  }

  function preparerLaSuivante(largeur: number, rang: number) {
    const depuisLaGauche = rang % 2 === 0
    x.current = depuisLaGauche ? 0 : largeurDeLaScene - largeur
    sens.current = depuisLaGauche ? 1 : -1
  }

  function poser() {
    if (phase !== 'glisse' || enPause) {
      return
    }
    const position = x.current
    const nouvellesPositions = [...positions, position]
    setPositions(nouvellesPositions)
    const { couche, parfaite } = poserUneCouche(dessous, position, tolerance)

    if (!couche) {
      lacherUnMorceau({ x: position, largeur: dessous.largeur })
      finirBientot('La couche est tombée à côté du chantier.', nouvellesPositions)
      return
    }

    if (!parfaite) {
      const aGauche = position < dessous.x
      lacherUnMorceau({
        x: aGauche ? position : couche.x + couche.largeur,
        largeur: dessous.largeur - couche.largeur,
      })
    }
    const nouvellesPosees = [...posees, couche]
    setPosees(nouvellesPosees)

    const gain = kilosDeLaCouche(couche, kilosParPixel)
    const texte = `${parfaite ? 'Parfait ! ' : ''}Couche ${montees + 1} : ${gain} kg de CO₂ gardés.`
    if (montees + 1 >= couches) {
      finirBientot(`${texte} Les ${couches} couches sont montées.`, nouvellesPositions)
      return
    }
    setMessage(texte)
    annoncer(texte)
    preparerLaSuivante(couche.largeur, montees + 1)
  }

  const hautDuBut = hautDeLaCouche(couches)

  return (
    <div
      ref={zone}
      className="minijeu-zone coffrage"
      tabIndex={0}
      aria-describedby={idDeLAide}
      onKeyDown={touchesDuJeu({ ' ': poser, Enter: poser })}
    >
      <div className="minijeu-tableau">
        <span>
          Couches {montees} / {couches}
        </span>
        <span>CO₂ gardé {kilos} kg</span>
      </div>

      <svg
        className="coffrage-scene"
        viewBox={`0 0 ${largeurDeLaScene} 220`}
        role="img"
        aria-label={`Un chantier. ${montees} couches de béton sur ${couches} sont montées ; la suivante glisse de gauche à droite.`}
        onPointerDown={poser}
      >
        <line className="coffrage-but" x1={0} x2={largeurDeLaScene} y1={hautDuBut} y2={hautDuBut} />
        <text className="coffrage-legende" x={8} y={hautDuBut - 5}>
          {couches} couches
        </text>

        <rect className="coffrage-sol" x={0} y={SOL} width={largeurDeLaScene} height={220 - SOL} />

        {posees.map((couche, rang) => (
          <g key={rang}>
            <rect
              className={rang === 0 ? 'coffrage-beton fondation' : 'coffrage-beton'}
              x={couche.x}
              y={hautDeLaCouche(rang)}
              width={couche.largeur}
              height={HAUTEUR_DE_COUCHE}
            />
            {rang > 0 && (
              <text className="coffrage-kilos" x={couche.x + couche.largeur + 6} y={hautDeLaCouche(rang) + 13}>
                +{kilosDeLaCouche(couche, kilosParPixel)} kg
              </text>
            )}
          </g>
        ))}

        {phase === 'glisse' && (
          <rect
            className="coffrage-frais"
            x={x.current}
            y={hautDeLaCouche(posees.length)}
            width={dessous.largeur}
            height={HAUTEUR_DE_COUCHE}
          />
        )}

        {chutes.current.map((chute, rang) => (
          <rect key={rang} className="coffrage-chute" x={chute.x} y={chute.y} width={chute.largeur} height={HAUTEUR_DE_COUCHE} />
        ))}
      </svg>

      <p className="minijeu-message">{message}</p>

      <div className="minijeu-commandes">
        <button type="button" className="bouton bouton-principal" aria-disabled={phase !== 'glisse'} onClick={poser}>
          Couler la couche
        </button>
        <p id={idDeLAide} className="minijeu-aide">
          <kbd>Espace</kbd> ou <kbd>Entrée</kbd>, ou un clic sur le chantier, quand la couche est au-dessus de la précédente.
        </p>
      </div>
    </div>
  )
}
