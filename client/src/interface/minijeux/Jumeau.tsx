import { type CSSProperties, useId, useState } from 'react'
import type {
  DonneesJumeau,
  IdProjet,
  IdQuartier,
  Projet,
  QuartierSimule,
  ReponseAuCoupJumeau,
  ReponseJumeau,
} from '../../../../shared/miniJeux/jumeau'
import { touchesDuJeu, useFocusAuDemarrage } from './outils'
import type { PropsDuMiniJeu } from './types'
import './jumeau.css'

type Phase = 'choix' | 'calcul' | 'fini'

type Rectangle = { x: number; y: number; largeur: number; hauteur: number }

type DerniereSimulation = ReponseAuCoupJumeau & {
  plan: IdProjet[]
  numero: number
}

const PLAN_DE_LA_VILLE: Record<IdQuartier, Rectangle> = {
  hauts: { x: 6, y: 6, largeur: 92, hauteur: 84 },
  centre: { x: 104, y: 6, largeur: 82, hauteur: 84 },
  berges: { x: 206, y: 6, largeur: 88, hauteur: 84 },
  plage: { x: 6, y: 96, largeur: 92, hauteur: 84 },
  port: { x: 104, y: 96, largeur: 82, hauteur: 84 },
  docks: { x: 206, y: 96, largeur: 88, hauteur: 84 },
}

const RIVIERE_X = 196
const LITTORAL_Y = 186

function enMetres(decimetres: number): string {
  return `${(decimetres / 10).toLocaleString('fr-FR')} m`
}

function memePlan(premier: IdProjet[], second: IdProjet[]): boolean {
  return premier.length === second.length && premier.every((id) => second.includes(id))
}

function etatDuQuartier(resultat: QuartierSimule | undefined): string {
  if (!resultat) {
    return '?'
  }
  if (resultat.reloge) {
    return 'relogés'
  }
  return resultat.auSec ? 'au sec' : `${enMetres(resultat.eau)} d'eau`
}

function classeDuQuartier(resultat: QuartierSimule | undefined): string {
  if (!resultat) {
    return 'jumeau-quartier'
  }
  if (resultat.auSec) {
    return resultat.reloge ? 'jumeau-quartier au-sec reloge' : 'jumeau-quartier au-sec'
  }
  return 'jumeau-quartier inonde'
}

function AmenagementsChoisis({ plan }: { plan: IdProjet[] }) {
  const port = PLAN_DE_LA_VILLE.port
  const plage = PLAN_DE_LA_VILLE.plage
  return (
    <g aria-hidden="true">
      {plan.includes('parc') && <line className="jumeau-parc" x1={RIVIERE_X} y1={0} x2={RIVIERE_X} y2={92} />}
      {plan.includes('digue') && <line className="jumeau-digue" x1={4} y1={LITTORAL_Y} x2={296} y2={LITTORAL_Y} />}
      {plan.includes('quais') && (
        <line className="jumeau-quais" x1={port.x} y1={LITTORAL_Y - 5} x2={port.x + port.largeur} y2={LITTORAL_Y - 5} />
      )}
      {plan.includes('pompes') && (
        <>
          <circle className="jumeau-pompe" cx={176} cy={16} r={5} />
          <circle className="jumeau-pompe" cx={284} cy={106} r={5} />
        </>
      )}
      {plan.includes('reloger') && (
        <path
          className="jumeau-relogement"
          d={`M ${plage.x + 80} ${plage.y + 10} L ${plage.x + 80} ${plage.y - 14} l -4 6 m 4 -6 l 4 6`}
        />
      )}
    </g>
  )
}

export function Jumeau({ donnees, annoncer, jouerUnCoup, terminer }: PropsDuMiniJeu<DonneesJumeau>) {
  const { quartiers, projets, budget, objectif, simulations } = donnees

  const [phase, setPhase] = useState<Phase>('choix')
  const [plan, setPlan] = useState<IdProjet[]>([])
  const [simulation, setSimulation] = useState<DerniereSimulation | null>(null)
  const [message, setMessage] = useState('Choisissez des projets, puis lancez la tempête dans le jumeau.')
  const zone = useFocusAuDemarrage<HTMLDivElement>()
  const idDeLAide = useId()

  const cout = projets.filter((projet) => plan.includes(projet.id)).reduce((somme, projet) => somme + projet.cout, 0)
  const restantes = simulation ? simulation.simulationsRestantes : simulations
  const planModifie = simulation !== null && !memePlan(simulation.plan, plan)

  function abordable(projet: Projet): boolean {
    return plan.includes(projet.id) || cout + projet.cout <= budget
  }

  function basculer(projet: Projet) {
    if (phase !== 'choix') {
      return
    }
    if (plan.includes(projet.id)) {
      setPlan(plan.filter((id) => id !== projet.id))
      annoncer(`${projet.nom} retiré. Budget : ${cout - projet.cout} sur ${budget} millions.`)
      return
    }
    if (!abordable(projet)) {
      setMessage(`Budget dépassé : ${projet.nom} coûte ${projet.cout} M€, il en reste ${budget - cout}.`)
      annoncer(`Budget dépassé : il reste ${budget - cout} millions.`)
      return
    }
    setPlan([...plan, projet.id])
    annoncer(`${projet.nom} ajouté. Budget : ${cout + projet.cout} sur ${budget} millions.`)
  }

  function resumeDeLaSimulation(reponse: ReponseAuCoupJumeau): string {
    const manque = reponse.partAuSec >= objectif ? 'Objectif atteint.' : `Il en faut ${objectif} %.`
    return `${reponse.partAuSec} % des habitants au sec. ${manque}`
  }

  async function simuler() {
    if (phase !== 'choix' || restantes <= 0) {
      return
    }
    setPhase('calcul')
    setMessage('Le jumeau calcule la tempête…')
    const reponse = await jouerUnCoup<ReponseAuCoupJumeau>({ projets: plan }).catch(() => null)
    if (!reponse) {
      return
    }
    const numero = simulations - reponse.simulationsRestantes
    setSimulation({ ...reponse, plan, numero })
    setPhase('choix')
    const texte = `Simulation ${numero} : ${resumeDeLaSimulation(reponse)}`
    setMessage(texte)
    const details = quartiers.map((quartier, rang) => `${quartier.nom} : ${etatDuQuartier(reponse.quartiers[rang])}`)
    annoncer(`${texte} ${details.join('. ')}.`)
  }

  function valider() {
    if (phase !== 'choix') {
      return
    }
    setPhase('fini')
    const reponse: ReponseJumeau = { projets: plan }
    terminer(reponse)
  }

  const touches: Record<string, () => void> = { s: simuler, S: simuler, v: valider, V: valider }
  projets.forEach((projet, rang) => {
    touches[String(rang + 1)] = () => basculer(projet)
  })

  return (
    <div
      ref={zone}
      className="minijeu-zone jumeau"
      tabIndex={0}
      aria-describedby={idDeLAide}
      onKeyDown={touchesDuJeu(touches)}
    >
      <div className="minijeu-tableau">
        <span>
          Budget {cout} / {budget} M€
        </span>
        <span>Objectif {objectif} % au sec</span>
        <span>
          Simulations {simulations - restantes} / {simulations}
        </span>
      </div>

      <div className="jumeau-table">
        <svg
          className={planModifie ? 'jumeau-carte perimee' : 'jumeau-carte'}
          viewBox="0 0 300 224"
          role="img"
          aria-label="Plan de la ville : six quartiers entre la rivière et la mer."
        >
          <rect className="jumeau-mer" x={0} y={LITTORAL_Y + 2} width={300} height={40} />
          <text className="jumeau-legende-mer" x={150} y={212}>
            Mer
          </text>
          <line className="jumeau-riviere" x1={RIVIERE_X} y1={0} x2={RIVIERE_X} y2={LITTORAL_Y + 2} />

          {quartiers.map((quartier, rang) => {
            const cadre = PLAN_DE_LA_VILLE[quartier.id]
            const resultat = simulation?.quartiers[rang]
            const profondeur = resultat && !resultat.auSec ? Math.min(resultat.eau / 20, 1) : 0
            return (
              <g key={quartier.id} className={classeDuQuartier(resultat)} style={{ '--profondeur': profondeur } as CSSProperties}>
                <rect x={cadre.x} y={cadre.y} width={cadre.largeur} height={cadre.hauteur} rx={4} />
                <text className="jumeau-nom" x={cadre.x + cadre.largeur / 2} y={cadre.y + 24}>
                  {quartier.nom}
                </text>
                <text className="jumeau-habitants" x={cadre.x + cadre.largeur / 2} y={cadre.y + 42}>
                  {quartier.habitants} 000 hab.
                </text>
                <text className="jumeau-etat" x={cadre.x + cadre.largeur / 2} y={cadre.y + 66}>
                  {etatDuQuartier(resultat)}
                </text>
              </g>
            )
          })}

          <AmenagementsChoisis plan={plan} />
        </svg>

        <ul className="jumeau-projets">
          {projets.map((projet, rang) => {
            const choisi = plan.includes(projet.id)
            return (
              <li key={projet.id}>
                <button
                  type="button"
                  className={choisi ? 'jumeau-projet choisi' : 'jumeau-projet'}
                  aria-pressed={choisi}
                  aria-disabled={phase !== 'choix' || !abordable(projet)}
                  onClick={() => basculer(projet)}
                >
                  <kbd aria-hidden="true">{rang + 1}</kbd>
                  <span className="jumeau-projet-texte">
                    <span className="jumeau-projet-nom">{projet.nom}</span>
                    <span className="jumeau-projet-effet">{projet.effet}</span>
                  </span>
                  <span className="jumeau-projet-cout">{projet.cout} M€</span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      <p className="minijeu-message">
        {message}
        {planModifie && ' (Plan modifié depuis cette simulation.)'}
      </p>

      <div className="minijeu-commandes">
        <button
          type="button"
          className="bouton jumeau-simuler"
          aria-disabled={phase !== 'choix' || restantes <= 0}
          onClick={simuler}
        >
          Simuler la tempête
        </button>
        <button type="button" className="bouton bouton-principal" aria-disabled={phase !== 'choix'} onClick={valider}>
          Valider ce plan
        </button>
        <p id={idDeLAide} className="minijeu-aide">
          <kbd>1</kbd> à <kbd>5</kbd> projets · <kbd>S</kbd> simuler · <kbd>V</kbd> valider
        </p>
      </div>
    </div>
  )
}
