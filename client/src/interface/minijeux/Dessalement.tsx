import { type KeyboardEvent, useId, useReducer, useRef, useState } from 'react'
import type {
  DonneesDessalement,
  Mesure,
  Reglage,
  ReponseAuCoupDessalement,
} from '../../../../shared/miniJeux/dessalement'
import { touchesDuJeu, useBoucle, useFocusAuDemarrage } from './outils'
import type { PropsDuMiniJeu } from './types'
import './dessalement.css'

type Phase = 'reglage' | 'attente' | 'bilan' | 'fini'

type Essai = Reglage & ReponseAuCoupDessalement

type Verdict = 'bon' | 'bas' | 'haut'

type Curseur = {
  cle: keyof Reglage
  nom: string
  effets: string
}

type Jauge = {
  cle: keyof Mesure
  nom: string
  unite: string
  echelle: number
}

const CURSEURS: Curseur[] = [
  { cle: 'soleil', nom: 'Soleil', effets: '+ eau · + sel · − énergie' },
  { cle: 'pression', nom: 'Pression', effets: '+ eau · − sel · + énergie' },
  { cle: 'filtre', nom: 'Filtre fin', effets: '− sel · − eau' },
]

const SECONDES_AVANT_LE_RESULTAT = 2.2

function nombre(valeur: number): string {
  return valeur.toLocaleString('fr-FR')
}

export function Dessalement({ donnees, enPause, annoncer, jouerUnCoup, terminer }: PropsDuMiniJeu<DonneesDessalement>) {
  const { essais, reglageMaximum, debitMinimum, debitMaximum, selMaximum, energieMaximum } = donnees

  const [reglage, setReglage] = useState<Reglage>({ soleil: 5, pression: 5, filtre: 5 })
  const [historique, setHistorique] = useState<Essai[]>([])
  const [phase, setPhase] = useState<Phase>('reglage')
  const [message, setMessage] = useState('Choisissez un réglage, puis essayez-le.')
  const [, redessiner] = useReducer((image: number) => image + 1, 0)

  const minuteur = useRef(SECONDES_AVANT_LE_RESULTAT)
  const zone = useFocusAuDemarrage<HTMLDivElement>()
  const idDeLAide = useId()
  const idDesCurseurs = useId()

  const jauges: Jauge[] = [
    { cle: 'debit', nom: 'Eau douce', unite: 'm³/jour', echelle: Math.round(debitMaximum * 1.6) },
    { cle: 'sel', nom: 'Sel', unite: 'g/L', echelle: 2 },
    { cle: 'energie', nom: 'Énergie du réseau', unite: 'kWh/m³', echelle: 5 },
  ]

  function avancer(secondes: number) {
    minuteur.current -= secondes
    if (minuteur.current <= 0) {
      minuteur.current = Infinity
      setPhase('fini')
      terminer({})
    }
    redessiner()
  }

  useBoucle(avancer, !enPause && phase === 'bilan')

  function verdict(jauge: Jauge, mesure: Mesure): Verdict {
    const valeur = mesure[jauge.cle]
    if (jauge.cle === 'debit') {
      if (valeur < debitMinimum) {
        return 'bas'
      }
      return valeur > debitMaximum ? 'haut' : 'bon'
    }
    const maximum = jauge.cle === 'sel' ? selMaximum : energieMaximum
    return valeur > maximum ? 'haut' : 'bon'
  }

  function commentaire(jauge: Jauge, mesure: Mesure): string {
    const sens = verdict(jauge, mesure)
    if (sens === 'bon') {
      return 'bon'
    }
    if (jauge.cle === 'debit') {
      return sens === 'bas' ? 'trop peu' : 'trop'
    }
    return jauge.cle === 'sel' ? 'trop salée' : 'trop chère'
  }

  function annonceDeLEssai(essai: Essai, rang: number): string {
    const details = jauges
      .map((jauge) => `${jauge.nom} ${nombre(essai[jauge.cle])} ${jauge.unite}, ${commentaire(jauge, essai)}`)
      .join('. ')
    return `Essai ${rang + 1} : ${details}.`
  }

  function changer(cle: keyof Reglage, valeur: number) {
    if (phase !== 'reglage') {
      return
    }
    setReglage({ ...reglage, [cle]: valeur })
  }

  async function essayer() {
    if (phase !== 'reglage' || enPause) {
      return
    }
    setPhase('attente')
    const rang = historique.length
    const reponse = await jouerUnCoup<ReponseAuCoupDessalement>({ essai: rang, ...reglage }).catch(() => null)
    if (!reponse) {
      return
    }
    const essai = { ...reglage, ...reponse }
    setHistorique([...historique, essai])

    const fini = reponse.reussi || rang + 1 >= essais
    let resume = 'Pas encore : lisez les mesures et corrigez le réglage.'
    if (reponse.reussi) {
      resume = 'Eau potable : le village a de quoi boire.'
    } else if (fini) {
      resume = "Plus d'essai : l'eau n'est pas encore potable."
    }
    setMessage(resume)
    annoncer(`${annonceDeLEssai(essai, rang)} ${resume}`)

    if (fini) {
      minuteur.current = SECONDES_AVANT_LE_RESULTAT
    }
    setPhase(fini ? 'bilan' : 'reglage')
  }

  function essayerAvecEntree(evenement: KeyboardEvent<HTMLInputElement>) {
    if (evenement.key === 'Enter') {
      evenement.preventDefault()
      essayer()
    }
  }

  const dernier = historique[historique.length - 1]

  return (
    <div ref={zone} className="minijeu-zone dessalement" tabIndex={0} aria-describedby={idDeLAide} onKeyDown={touchesDuJeu({ Enter: essayer })}>
      <div className="minijeu-tableau">
        <span>
          Essai {Math.min(historique.length + 1, essais)} / {essais}
        </span>
        <span>
          Objectif : {debitMinimum} à {debitMaximum} m³/jour
        </span>
      </div>

      <div className="dessalement-atelier">
        <fieldset className="dessalement-reglages" aria-describedby={idDesCurseurs}>
          <legend className="dessalement-titre">Réglages</legend>
          {CURSEURS.map((curseur) => (
            <label key={curseur.cle} className="dessalement-reglage">
              <span className="dessalement-ligne">
                <span className="dessalement-nom">{curseur.nom}</span>
                <span className="dessalement-valeur">{reglage[curseur.cle]}</span>
              </span>
              <input
                type="range"
                min={0}
                max={reglageMaximum}
                step={1}
                value={reglage[curseur.cle]}
                aria-disabled={phase !== 'reglage'}
                onChange={(evenement) => changer(curseur.cle, Number(evenement.target.value))}
                onKeyDown={essayerAvecEntree}
              />
              <span className="dessalement-effets">{curseur.effets}</span>
            </label>
          ))}
          <p id={idDesCurseurs} className="visuellement-cache">
            Le soleil donne plus d'eau et moins d'énergie, mais plus de sel. La pression donne plus d'eau et moins de
            sel, mais plus d'énergie. Le filtre fin retient le sel, mais freine l'eau.
          </p>
        </fieldset>

        <div className="dessalement-mesures">
          <p className="dessalement-titre">Mesures</p>
          {jauges.map((jauge) => {
            const limite = jauge.cle === 'sel' ? selMaximum : energieMaximum
            const sens = dernier ? verdict(jauge, dernier) : null
            return (
              <div key={jauge.cle} className="dessalement-jauge">
                <span className="dessalement-ligne">
                  <span className="dessalement-nom">{jauge.nom}</span>
                  <span className={sens ? `dessalement-valeur ${sens}` : 'dessalement-valeur'}>
                    {dernier ? `${nombre(dernier[jauge.cle])} ${jauge.unite}` : '—'}
                    {sens && <span className="dessalement-sens"> · {commentaire(jauge, dernier)}</span>}
                  </span>
                </span>
                <span className="dessalement-barre" aria-hidden="true">
                  {jauge.cle === 'debit' ? (
                    <span
                      className="dessalement-zone"
                      style={{
                        left: `${(debitMinimum / jauge.echelle) * 100}%`,
                        width: `${((debitMaximum - debitMinimum) / jauge.echelle) * 100}%`,
                      }}
                    />
                  ) : (
                    <span className="dessalement-zone" style={{ left: 0, width: `${(limite / jauge.echelle) * 100}%` }} />
                  )}
                  {historique.map((essai, rang) => (
                    <span
                      key={rang}
                      className={rang === historique.length - 1 ? 'dessalement-repere dernier' : 'dessalement-repere'}
                      style={{ left: `${Math.min(essai[jauge.cle] / jauge.echelle, 1) * 100}%` }}
                    >
                      {rang + 1}
                    </span>
                  ))}
                </span>
              </div>
            )
          })}
        </div>
      </div>

      <p className="minijeu-message">{message}</p>

      <div className="minijeu-commandes">
        <button type="button" className="bouton bouton-principal" aria-disabled={phase !== 'reglage'} onClick={essayer}>
          Essayer ce réglage
        </button>
        <p id={idDeLAide} className="minijeu-aide">
          <kbd>Tab</kbd> puis <kbd>←</kbd> <kbd>→</kbd> pour régler, <kbd>Entrée</kbd> pour essayer.
        </p>
      </div>
    </div>
  )
}
