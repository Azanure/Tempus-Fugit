import { type CSSProperties, useId, useState } from 'react'
import {
  LONGUEUR_D_ONDE_MAXIMUM,
  LONGUEUR_D_ONDE_MINIMUM,
  REFERENCES,
  type DonneesRaies,
  type Gaz,
  type Reference,
  type ReponseAuCoupRaies,
} from '../../../../shared/miniJeux/raies'
import { touchesDuJeu, useFocusAuDemarrage } from './outils'
import type { PropsDuMiniJeu } from './types'
import './raies.css'

type Phase = 'choix' | 'attente' | 'verdict' | 'fini'

type Verdict = ReponseAuCoupRaies & {
  choix: number
}

const LARGEUR = 460
const GRADUATIONS = [0.6, 1, 1.4, 1.8, 2.2]
const TOUCHES_DES_GAZ: Record<Gaz, string> = { eau: 'e', oxygene: 'o', methane: 'm', dioxyde: 'c' }

function xDeLaLongueur(longueur: number): number {
  return ((longueur - LONGUEUR_D_ONDE_MINIMUM) / (LONGUEUR_D_ONDE_MAXIMUM - LONGUEUR_D_ONDE_MINIMUM)) * LARGEUR
}

function aLaLongueur(longueur: number): CSSProperties {
  return { left: `${(xDeLaLongueur(longueur) / LARGEUR) * 100}%` }
}

function enMicrometres(longueur: number): string {
  return longueur.toLocaleString('fr-FR')
}

function formules(gaz: Gaz[]): string {
  return REFERENCES.filter((reference) => gaz.includes(reference.gaz))
    .map((reference) => reference.formule)
    .join(' · ')
}

function Reperes({ actifs, hauteur }: { actifs: Reference[]; hauteur: number }) {
  return (
    <>
      {actifs.flatMap((reference) =>
        reference.raies.map((raie) => (
          <line
            key={`${reference.gaz}-${raie}`}
            className={`raies-repere raies-${reference.gaz}`}
            x1={xDeLaLongueur(raie)}
            y1={0}
            x2={xDeLaLongueur(raie)}
            y2={hauteur}
          />
        )),
      )}
    </>
  )
}

export function Raies({ donnees, annoncer, jouerUnCoup, terminer }: PropsDuMiniJeu<DonneesRaies>) {
  const { manches, erreursPermises } = donnees

  const [rang, setRang] = useState(0)
  const [phase, setPhase] = useState<Phase>('choix')
  const [reperes, setReperes] = useState<Gaz[]>([])
  const [verdict, setVerdict] = useState<Verdict | null>(null)
  const [erreurs, setErreurs] = useState(0)
  const [message, setMessage] = useState('')
  const zone = useFocusAuDemarrage<HTMLDivElement>()
  const idDeLAide = useId()

  const planetes = manches[rang]
  const actifs = REFERENCES.filter((reference) => reperes.includes(reference.gaz))

  function basculer(reference: Reference) {
    if (phase === 'fini') {
      return
    }
    const affiche = !reperes.includes(reference.gaz)
    setReperes(affiche ? [...reperes, reference.gaz] : reperes.filter((gaz) => gaz !== reference.gaz))
    const positions = reference.raies.map(enMicrometres).join(', ')
    annoncer(
      affiche
        ? `Raies ${reference.formule} affichées : ${positions} micromètres.`
        : `Raies ${reference.formule} masquées.`,
    )
  }

  async function choisir(choix: number) {
    if (phase !== 'choix') {
      return
    }
    setPhase('attente')
    const reponse = await jouerUnCoup<ReponseAuCoupRaies>({ manche: rang, choix }).catch(() => null)
    if (!reponse) {
      return
    }
    setVerdict({ ...reponse, choix })
    if (!reponse.juste) {
      setErreurs((nombre) => nombre + 1)
    }
    const air = formules(reponse.gazDesPlanetes[choix])
    const texte = reponse.juste
      ? `Juste : l'air du Monde ${choix + 1} contient ${air}.`
      : `Non : l'air du Monde ${choix + 1} contient ${air}. C'était le Monde ${reponse.bonne + 1}.`
    setMessage(texte)
    annoncer(texte)
    setPhase('verdict')
  }

  function mancheSuivante() {
    if (phase !== 'verdict') {
      return
    }
    if (rang + 1 >= manches.length) {
      setPhase('fini')
      terminer({})
      return
    }
    setRang(rang + 1)
    setVerdict(null)
    setMessage('')
    setPhase('choix')
    annoncer(`Manche ${rang + 2} sur ${manches.length}.`)
  }

  function decrireLeSpectre(numero: number): string {
    const positions = planetes[numero].raies.map((raie) => enMicrometres(raie.position)).join(', ')
    return `Monde ${numero + 1}, raies sombres à ${positions} micromètres.`
  }

  const touches: Record<string, () => void> = { Enter: mancheSuivante, ' ': mancheSuivante }
  planetes.forEach((_, numero) => {
    touches[String(numero + 1)] = () => choisir(numero)
  })
  REFERENCES.forEach((reference) => {
    touches[TOUCHES_DES_GAZ[reference.gaz]] = () => basculer(reference)
  })

  function classeDuMonde(numero: number): string {
    if (!verdict) {
      return 'raies-monde'
    }
    if (numero === verdict.bonne) {
      return 'raies-monde bon'
    }
    return numero === verdict.choix ? 'raies-monde faux' : 'raies-monde'
  }

  return (
    <div
      ref={zone}
      className="minijeu-zone raies"
      tabIndex={0}
      aria-describedby={idDeLAide}
      onKeyDown={touchesDuJeu(touches)}
    >
      <div className="minijeu-tableau">
        <span>
          Manche {rang + 1} / {manches.length}
        </span>
        <span>Cherché : H₂O + O₂ + CH₄</span>
        <span className={erreurs > erreursPermises ? 'raies-erreurs trop' : 'raies-erreurs'}>
          Erreurs : {erreurs} / {erreursPermises}
        </span>
      </div>

      <div className="raies-reperes" role="group" aria-label="Raies de référence">
        {REFERENCES.map((reference) => (
          <button
            key={reference.gaz}
            type="button"
            className={`raies-bouton raies-${reference.gaz}`}
            aria-pressed={reperes.includes(reference.gaz)}
            aria-disabled={phase === 'fini'}
            onClick={() => basculer(reference)}
          >
            <span className="raies-echantillon" aria-hidden="true" />
            {reference.formule}
            <kbd aria-hidden="true">{TOUCHES_DES_GAZ[reference.gaz].toUpperCase()}</kbd>
          </button>
        ))}
      </div>

      <div className="raies-spectres">
        {planetes.map((planete, numero) => (
          <button
            key={`${rang}-${planete.nom}`}
            type="button"
            className={classeDuMonde(numero)}
            aria-disabled={phase !== 'choix'}
            aria-label={decrireLeSpectre(numero)}
            onClick={() => choisir(numero)}
          >
            <span className="raies-nom">
              <kbd aria-hidden="true">{numero + 1}</kbd> {planete.nom}
              {verdict && <span className="raies-air">{formules(verdict.gazDesPlanetes[numero])}</span>}
            </span>
            <svg className="raies-spectre" viewBox={`0 0 ${LARGEUR} 30`} preserveAspectRatio="none" aria-hidden="true">
              <rect className="raies-fond" x={0} y={4} width={LARGEUR} height={22} />
              {planete.raies.map((raie) => (
                <rect
                  key={raie.position}
                  className="raies-raie"
                  x={xDeLaLongueur(raie.position) - 1.5}
                  y={4}
                  width={3}
                  height={22}
                  opacity={raie.profondeur}
                />
              ))}
              <Reperes actifs={actifs} hauteur={30} />
            </svg>
          </button>
        ))}

        <div className="raies-graduees raies-axe" aria-hidden="true">
          {GRADUATIONS.map((graduation) => (
            <span key={graduation} style={aLaLongueur(graduation)}>
              {enMicrometres(graduation)}
            </span>
          ))}
          <span className="raies-unite">µm</span>
        </div>
      </div>

      <p className="minijeu-message">{message}</p>

      <div className="minijeu-commandes">
        <button type="button" className="bouton bouton-principal" aria-disabled={phase !== 'verdict'} onClick={mancheSuivante}>
          {rang + 1 >= manches.length ? 'Terminer' : 'Manche suivante'}
        </button>
        <p id={idDeLAide} className="minijeu-aide">
          <kbd>E</kbd> <kbd>O</kbd> <kbd>M</kbd> <kbd>C</kbd> raies de référence · <kbd>1</kbd> à <kbd>3</kbd> choisir un monde ·{' '}
          <kbd>Entrée</kbd> suite
        </p>
      </div>
    </div>
  )
}
