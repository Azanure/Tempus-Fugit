import { useId, useReducer, useRef, useState } from 'react'
import {
  dansLaBande,
  etatAuTemps,
  toutesDansLaBande,
  type DonneesHorloges,
  type Dose,
  type ReponseHorloges,
} from '../../../../shared/miniJeux/horloges'
import { touchesDuJeu, useBoucle, useFocusAuDemarrage } from './outils'
import type { PropsDuMiniJeu } from './types'
import './horloges.css'

type Phase = 'soin' | 'fini'

const LARGEUR_DE_COLONNE = 92
const HAUT_DE_LA_JAUGE = 28
const BAS_DE_LA_JAUGE = 186
const DEMI_JAUGE = 13
const SECONDES_D_ALERTE = 10

function xDeLaColonne(rang: number): number {
  return 4 + rang * LARGEUR_DE_COLONNE + LARGEUR_DE_COLONNE / 2
}

export function Horloges({ donnees, enPause, annoncer, terminer }: PropsDuMiniJeu<DonneesHorloges>) {
  const { cellules, ageMaximum, bandeBasse, bandeHaute, dose, secondes } = donnees

  const [phase, setPhase] = useState<Phase>('soin')
  const [selection, setSelection] = useState(0)
  const [message, setMessage] = useState('')
  const [, redessiner] = useReducer((image: number) => image + 1, 0)

  const temps = useRef(0)
  const doses = useRef<Dose[]>([])
  const termine = useRef(false)
  const zone = useFocusAuDemarrage<HTMLDivElement>()
  const idDeLAide = useId()

  const etat = etatAuTemps(donnees, doses.current, temps.current)
  const dansLaBandeMaintenant = etat.ages.filter((age, rang) => !etat.oubliees[rang] && dansLaBande(donnees, age)).length
  const tempsRestant = Math.max(Math.ceil(secondes - temps.current), 0)

  function yDeLAge(age: number): number {
    return BAS_DE_LA_JAUGE - (age / ageMaximum) * (BAS_DE_LA_JAUGE - HAUT_DE_LA_JAUGE)
  }

  function finir(fin: number) {
    if (termine.current) {
      return
    }
    termine.current = true
    setPhase('fini')
    const reponse: ReponseHorloges = { doses: doses.current, fin }
    terminer(reponse)
  }

  function avancer(secondesEcoulees: number) {
    const avant = Math.ceil(secondes - temps.current)
    temps.current = Math.min(temps.current + secondesEcoulees, secondes)
    if (avant > SECONDES_D_ALERTE && Math.ceil(secondes - temps.current) === SECONDES_D_ALERTE) {
      annoncer(`Plus que ${SECONDES_D_ALERTE} secondes.`)
    }
    const nouvelEtat = etatAuTemps(donnees, doses.current, temps.current)
    if (toutesDansLaBande(donnees, nouvelEtat) || temps.current >= secondes) {
      finir(temps.current)
    }
    redessiner()
  }

  useBoucle(avancer, !enPause && phase === 'soin')

  function decrire(rang: number, age: number, oubliee: boolean): string {
    const nom = cellules[rang].nom
    if (oubliee) {
      return `${nom} : redevenue cellule souche, elle a oublié son rôle.`
    }
    const arrondi = Math.round(age)
    if (dansLaBande(donnees, age)) {
      return `${nom} : âge ${arrondi}, dans la bande.`
    }
    return arrondi < bandeBasse ? `${nom} : âge ${arrondi}, trop jeune, elle va revieillir.` : `${nom} : âge ${arrondi}.`
  }

  function donner(rang: number) {
    if (phase !== 'soin' || enPause || etat.oubliees[rang]) {
      return
    }
    doses.current = [...doses.current, { cellule: rang, temps: temps.current }]
    const apres = etatAuTemps(donnees, doses.current, temps.current)
    const texte = decrire(rang, apres.ages[rang], apres.oubliees[rang])
    setSelection(rang)
    setMessage(texte)
    annoncer(texte)
    if (apres.oubliees[rang] || toutesDansLaBande(donnees, apres)) {
      finir(temps.current)
    }
  }

  function choisir(decalage: number) {
    if (phase !== 'soin') {
      return
    }
    const nouvelle = (selection + decalage + cellules.length) % cellules.length
    setSelection(nouvelle)
    annoncer(decrire(nouvelle, etat.ages[nouvelle], etat.oubliees[nouvelle]))
  }

  const touches: Record<string, () => void> = {
    ArrowLeft: () => choisir(-1),
    ArrowRight: () => choisir(1),
    ArrowDown: () => donner(selection),
    ' ': () => donner(selection),
    Enter: () => donner(selection),
  }
  cellules.forEach((_, rang) => {
    touches[String(rang + 1)] = () => donner(rang)
  })

  function classeDeLaCellule(rang: number): string {
    const age = etat.ages[rang]
    let classe = 'horloges-cellule'
    if (etat.oubliees[rang]) {
      classe += ' oubliee'
    } else if (dansLaBande(donnees, age)) {
      classe += ' dans-la-bande'
    } else if (Math.round(age) < bandeBasse) {
      classe += ' trop-jeune'
    }
    if (rang === selection && phase === 'soin') {
      classe += ' choisie'
    }
    return classe
  }

  return (
    <div
      ref={zone}
      className="minijeu-zone horloges"
      tabIndex={0}
      aria-describedby={idDeLAide}
      onKeyDown={touchesDuJeu(touches)}
    >
      <div className="minijeu-tableau">
        <span className={tempsRestant <= SECONDES_D_ALERTE ? 'horloges-temps presse' : 'horloges-temps'}>
          Temps : {tempsRestant} s
        </span>
        <span>
          Dans la bande : {dansLaBandeMaintenant} / {cellules.length}
        </span>
        <span>Une dose : −{dose} ans</span>
      </div>

      <svg
        className="horloges-scene"
        viewBox="0 0 560 220"
        role="img"
        aria-label={`Six cellules et leur âge. La bande dorée va de ${bandeBasse} à ${bandeHaute} ans. ${cellules.map((_, rang) => decrire(rang, etat.ages[rang], etat.oubliees[rang])).join(' ')}`}
      >
        <rect
          className="horloges-bande"
          x={4}
          y={yDeLAge(bandeHaute + 0.5)}
          width={552}
          height={yDeLAge(bandeBasse - 0.5) - yDeLAge(bandeHaute + 0.5)}
        />
        <rect className="horloges-oubli" x={4} y={yDeLAge(dose)} width={552} height={BAS_DE_LA_JAUGE - yDeLAge(dose)} />

        {cellules.map((cellule, rang) => {
          const x = xDeLaColonne(rang)
          const age = etat.ages[rang]
          return (
            <g key={cellule.nom} className={classeDeLaCellule(rang)} onPointerDown={() => donner(rang)}>
              <rect className="horloges-colonne" x={x - LARGEUR_DE_COLONNE / 2 + 3} y={2} width={LARGEUR_DE_COLONNE - 6} height={216} rx={6} />
              <text className="horloges-nom" x={x} y={18}>
                {cellule.nom}
              </text>
              <rect className="horloges-jauge" x={x - DEMI_JAUGE} y={HAUT_DE_LA_JAUGE} width={DEMI_JAUGE * 2} height={BAS_DE_LA_JAUGE - HAUT_DE_LA_JAUGE} rx={3} />
              <rect className="horloges-age" x={x - DEMI_JAUGE} y={yDeLAge(age)} width={DEMI_JAUGE * 2} height={BAS_DE_LA_JAUGE - yDeLAge(age)} rx={3} />
              <text className="horloges-valeur" x={x} y={208}>
                {etat.oubliees[rang] ? 'souche' : Math.round(age)}
              </text>
            </g>
          )
        })}
      </svg>

      <p className="minijeu-message">{message}</p>

      <div className="minijeu-commandes">
        <button
          type="button"
          className="bouton bouton-principal"
          aria-disabled={phase !== 'soin' || etat.oubliees[selection]}
          onClick={() => donner(selection)}
        >
          Une dose
        </button>
        <p id={idDeLAide} className="minijeu-aide">
          <kbd>←</kbd> <kbd>→</kbd> choisir · <kbd>Espace</kbd> une dose · <kbd>1</kbd> à <kbd>6</kbd> directement. Ou un clic
          sur la cellule.
        </p>
      </div>
    </div>
  )
}
