import { type CSSProperties, type PointerEvent, useId, useReducer, useRef, useState } from 'react'
import {
  coupleDeLaMaison,
  deNiveau,
  type DonneesFlottaison,
  type ReponseFlottaison,
} from '../../../../shared/miniJeux/flottaison'
import { mouvementsReduits } from '../../reglages'
import { touchesDuJeu, useBoucle, useFocusAuDemarrage } from './outils'
import type { PropsDuMiniJeu } from './types'
import './flottaison.css'

type Phase = 'pose' | 'flotte' | 'fini'

const CENTRE_X = 280
const ECART_DES_PLACES = 38
const PLANCHER_Y = 172
const EAU_AU_DEPART_Y = 216
const MONTEE_AVANT_FLOTTAISON = 40
const SECONDES_DE_MONTEE_FINALE = 1.2
const SECONDES_A_FLOT = 2.4
const PIXELS_PAR_UNITE_DE_BULLE = 4.5
const DEGRES_PAR_UNITE_DE_COUPLE = 2.5
const INCLINAISON_MAXIMALE = 15

function xDeLaPlace(place: number): number {
  return CENTRE_X + place * ECART_DES_PLACES
}

function hauteurDuMeuble(masse: number): number {
  return 12 + masse * 9
}

function borne(valeur: number, limite: number): number {
  return Math.max(-limite, Math.min(limite, valeur))
}

function sensDuCouple(couple: number, tolerance: number): string {
  if (Math.abs(couple) <= tolerance) {
    return 'de niveau'
  }
  return couple > 0 ? 'penche à droite' : 'penche à gauche'
}

export function Flottaison({ donnees, enPause, annoncer, terminer }: PropsDuMiniJeu<DonneesFlottaison>) {
  const { maisons, demiLargeur, tolerance, maisonsAReussir, secondesParMaison } = donnees

  const [phase, setPhase] = useState<Phase>('pose')
  const [rangMaison, setRangMaison] = useState(0)
  const [posees, setPosees] = useState<number[]>([])
  const [curseur, setCurseur] = useState(0)
  const [jouees, setJouees] = useState<number[][]>([])
  const [message, setMessage] = useState('')
  const [, redessiner] = useReducer((image: number) => image + 1, 0)

  const eau = useRef(0)
  const attente = useRef(0)
  const maisonAFlot = useRef(false)
  const zone = useFocusAuDemarrage<HTMLDivElement>()
  const scene = useRef<SVGSVGElement>(null)
  const idDeLAide = useId()

  const maison = maisons[rangMaison]
  const meuble = maison.meubles[posees.length]
  const toutPose = posees.length === maison.meubles.length
  const reussies = jouees.filter((places, rang) => deNiveau(maisons[rang], places, tolerance)).length
  const couple = coupleDeLaMaison(maison, posees)
  const coupleAvecLeMeuble = meuble && placeLibre(curseur) ? coupleDeLaMaison(maison, [...posees, curseur]) : couple

  function placeLibre(place: number): boolean {
    return place !== maison.fixe.place && !posees.includes(place)
  }

  function avancer(secondes: number) {
    if (phase === 'pose') {
      eau.current += toutPose ? secondes / SECONDES_DE_MONTEE_FINALE : secondes / secondesParMaison
      if (eau.current >= 1) {
        eau.current = 1
        flotter()
      }
    } else if (phase === 'flotte') {
      attente.current -= secondes
      if (attente.current <= 0) {
        attente.current = Infinity
        maisonSuivante()
      }
    }
    redessiner()
  }

  useBoucle(avancer, !enPause && phase !== 'fini')

  function flotter() {
    if (maisonAFlot.current) {
      return
    }
    maisonAFlot.current = true
    const places = [...posees]
    const droite = deNiveau(maison, places, tolerance)
    let texte = "De niveau : la maison monte bien droite le long de ses poteaux."
    if (!toutPose) {
      texte = "L'eau est arrivée avant la fin du rangement : la maison monte de travers."
    } else if (!droite) {
      texte = `Elle ${sensDuCouple(couple, tolerance)} en montant : l'eau entre par la porte.`
    }
    setJouees([...jouees, places])
    setMessage(texte)
    annoncer(texte)
    attente.current = SECONDES_A_FLOT
    setPhase('flotte')
  }

  function maisonSuivante() {
    if (rangMaison + 1 >= maisons.length) {
      setPhase('fini')
      const reponse: ReponseFlottaison = { places: jouees }
      terminer(reponse)
      return
    }
    eau.current = 0
    maisonAFlot.current = false
    setRangMaison(rangMaison + 1)
    setPosees([])
    setCurseur(0)
    setMessage('')
    setPhase('pose')
    annoncer(`Maison ${rangMaison + 2} sur ${maisons.length}. ${presenterLeMeuble(maisons[rangMaison + 1].meubles[0])}`)
  }

  function presenterLeMeuble(aPoser: { nom: string; masse: number }): string {
    return `À poser : ${aPoser.nom}, masse ${aPoser.masse}.`
  }

  function deplacer(sens: number) {
    if (phase !== 'pose' || !meuble) {
      return
    }
    const nouvelle = borne(curseur + sens, demiLargeur)
    setCurseur(nouvelle)
    annoncer(`Place ${nouvelle > 0 ? '+' : ''}${nouvelle}${placeLibre(nouvelle) ? '' : ', occupée'}.`)
  }

  function poser(place: number) {
    if (phase !== 'pose' || !meuble || enPause) {
      return
    }
    if (!placeLibre(place)) {
      setMessage('Cette place est déjà prise.')
      annoncer('Cette place est déjà prise.')
      return
    }
    const nouvelles = [...posees, place]
    const nouveauCouple = coupleDeLaMaison(maison, nouvelles)
    setPosees(nouvelles)
    const suivant = maison.meubles[nouvelles.length]
    const etat = `La maison ${sensDuCouple(nouveauCouple, tolerance)}.`
    setMessage(etat)
    annoncer(`${meuble.nom} posé. ${etat} ${suivant ? presenterLeMeuble(suivant) : "L'eau arrive."}`)
    if (suivant) {
      setCurseur(0)
    }
  }

  function placeSousLePointeur(evenement: PointerEvent<SVGSVGElement>): number {
    const matrice = scene.current?.getScreenCTM()
    if (!matrice) {
      return curseur
    }
    const point = new DOMPoint(evenement.clientX, evenement.clientY).matrixTransform(matrice.inverse())
    return borne(Math.round((point.x - CENTRE_X) / ECART_DES_PLACES), demiLargeur)
  }

  function survoler(evenement: PointerEvent<SVGSVGElement>) {
    if (phase === 'pose' && evenement.pointerType === 'mouse') {
      setCurseur(placeSousLePointeur(evenement))
    }
  }

  function toucher(evenement: PointerEvent<SVGSVGElement>) {
    const place = placeSousLePointeur(evenement)
    setCurseur(place)
    poser(place)
  }

  const eauAffichee = mouvementsReduits() ? Math.floor(eau.current * 10) / 10 : eau.current
  const aFlot = phase === 'flotte' || phase === 'fini'
  const levage = aFlot ? 24 : 0
  const penche = aFlot && !deNiveau(maison, posees, tolerance)
  const inclinaison = penche ? borne(couple * DEGRES_PAR_UNITE_DE_COUPLE, INCLINAISON_MAXIMALE) : 0
  const yDeLEau = EAU_AU_DEPART_Y - eauAffichee * MONTEE_AVANT_FLOTTAISON - (aFlot ? 10 : 0)
  const bulle = CENTRE_X - borne(coupleAvecLeMeuble, 10) * PIXELS_PAR_UNITE_DE_BULLE
  const bulleCentree = Math.abs(coupleAvecLeMeuble) <= tolerance
  const suivants = maison.meubles.slice(posees.length + 1)

  const styleDeLaMaison = {
    transform: `translateY(${-levage}px) rotate(${inclinaison}deg)`,
  } as CSSProperties

  return (
    <div
      ref={zone}
      className="minijeu-zone flottaison"
      tabIndex={0}
      aria-describedby={idDeLAide}
      onKeyDown={touchesDuJeu({
        ArrowLeft: () => deplacer(-1),
        ArrowRight: () => deplacer(1),
        ArrowDown: () => poser(curseur),
        ' ': () => poser(curseur),
        Enter: () => poser(curseur),
      })}
    >
      <div className="minijeu-tableau">
        <span>
          Maison {rangMaison + 1} / {maisons.length}
        </span>
        <span className={Math.abs(coupleAvecLeMeuble) <= tolerance ? 'flottaison-etat' : 'flottaison-etat penche'}>
          {sensDuCouple(coupleAvecLeMeuble, tolerance)}
        </span>
        <span>
          De niveau : {reussies} / {maisonsAReussir} requises
        </span>
      </div>

      <svg
        ref={scene}
        className="flottaison-scene"
        viewBox="0 0 560 220"
        role="img"
        aria-label={`Maison amphibie vue en coupe. Fixé au plancher : ${maison.fixe.nom}, masse ${maison.fixe.masse}, à la place ${maison.fixe.place}. La maison ${sensDuCouple(couple, tolerance)}.`}
        onPointerMove={survoler}
        onPointerDown={toucher}
      >
        <rect className="flottaison-sol" x={0} y={200} width={560} height={20} />
        <rect className="flottaison-eau" x={0} y={yDeLEau} width={560} height={220 - yDeLEau} />

        <line className="flottaison-poteau" x1={92} y1={28} x2={92} y2={200} />
        <line className="flottaison-poteau" x1={468} y1={28} x2={468} y2={200} />

        <g className="flottaison-maison" style={styleDeLaMaison}>
          <rect className="flottaison-anneau" x={86} y={PLANCHER_Y - 4} width={18} height={8} />
          <rect className="flottaison-anneau" x={456} y={PLANCHER_Y - 4} width={18} height={8} />
          <rect className="flottaison-caisson" x={104} y={PLANCHER_Y} width={352} height={26} />
          <rect className="flottaison-creux" x={112} y={PLANCHER_Y + 6} width={336} height={14} />
          <rect className="flottaison-murs" x={112} y={86} width={336} height={PLANCHER_Y - 86} />
          <polygon className="flottaison-toit" points={`100,86 ${CENTRE_X},44 460,86`} />

          <rect className="flottaison-niveau" x={CENTRE_X - 50} y={64} width={100} height={12} rx={6} />
          <line className="flottaison-repere" x1={CENTRE_X - 7} y1={62} x2={CENTRE_X - 7} y2={78} />
          <line className="flottaison-repere" x1={CENTRE_X + 7} y1={62} x2={CENTRE_X + 7} y2={78} />
          <circle className={bulleCentree ? 'flottaison-bulle centree' : 'flottaison-bulle'} cx={bulle} cy={70} r={5} />

          {Array.from({ length: demiLargeur * 2 + 1 }, (_, rang) => (
            <line
              key={rang}
              className="flottaison-place"
              x1={xDeLaPlace(rang - demiLargeur)}
              y1={PLANCHER_Y}
              x2={xDeLaPlace(rang - demiLargeur)}
              y2={PLANCHER_Y + 5}
            />
          ))}

          <g className="flottaison-fixe">
            <rect
              x={xDeLaPlace(maison.fixe.place) - 16}
              y={PLANCHER_Y - hauteurDuMeuble(maison.fixe.masse)}
              width={32}
              height={hauteurDuMeuble(maison.fixe.masse)}
            />
            <text x={xDeLaPlace(maison.fixe.place)} y={PLANCHER_Y - 6}>
              {maison.fixe.masse}
            </text>
            <text className="flottaison-nom" x={xDeLaPlace(maison.fixe.place)} y={PLANCHER_Y - hauteurDuMeuble(maison.fixe.masse) - 5}>
              {maison.fixe.nom}
            </text>
          </g>

          {posees.map((place, rang) => (
            <g key={rang} className="flottaison-meuble">
              <rect
                x={xDeLaPlace(place) - 15}
                y={PLANCHER_Y - hauteurDuMeuble(maison.meubles[rang].masse)}
                width={30}
                height={hauteurDuMeuble(maison.meubles[rang].masse)}
              />
              <text x={xDeLaPlace(place)} y={PLANCHER_Y - 6}>
                {maison.meubles[rang].masse}
              </text>
            </g>
          ))}

          {phase === 'pose' && meuble && (
            <g className={placeLibre(curseur) ? 'flottaison-fantome' : 'flottaison-fantome occupee'}>
              <line x1={xDeLaPlace(curseur)} y1={100 + hauteurDuMeuble(meuble.masse)} x2={xDeLaPlace(curseur)} y2={PLANCHER_Y} />
              <rect x={xDeLaPlace(curseur) - 15} y={100} width={30} height={hauteurDuMeuble(meuble.masse)} />
              <text x={xDeLaPlace(curseur)} y={100 + hauteurDuMeuble(meuble.masse) - 6}>
                {meuble.masse}
              </text>
            </g>
          )}
        </g>
      </svg>

      <p className="minijeu-message">
        {phase === 'pose' && meuble ? (
          <>
            À poser : <strong>{meuble.nom}</strong> (masse {meuble.masse})
            {suivants.length > 0 && <> · puis {suivants.map((autre) => `${autre.nom} (${autre.masse})`).join(', ')}</>}
          </>
        ) : (
          message
        )}
      </p>

      <div className="minijeu-commandes">
        <button
          type="button"
          className="bouton bouton-principal"
          aria-disabled={phase !== 'pose' || !meuble || !placeLibre(curseur)}
          onClick={() => poser(curseur)}
        >
          Poser ici
        </button>
        <p id={idDeLAide} className="minijeu-aide">
          <kbd>←</kbd> <kbd>→</kbd> déplacer le meuble · <kbd>Espace</kbd> le poser. Ou un clic sur le plancher.
        </p>
      </div>
    </div>
  )
}
