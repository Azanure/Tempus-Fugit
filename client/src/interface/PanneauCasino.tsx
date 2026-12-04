import { type CSSProperties, useEffect, useRef, useState } from 'react'
import { MISE_MAXIMUM, MISE_MINIMUM } from '../../../shared/regles'
import {
  type CaseDeLaRoue,
  CASES_DE_LA_ROUE,
  type CouleurCase,
  GAIN_SUR_UN_NUMERO,
  GAIN_SUR_UNE_COULEUR,
  NOM_DE_LA_ROUE,
} from '../../../shared/roue'
import type { Pari, ResultatTirage } from '../../../shared/types'
import { api } from '../api'
import { useEtat } from '../etat'
import { DUREE_DE_ROTATION } from '../monde/Casino'
import { mouvementsReduits } from '../reglages'
import { EclatDeGain, PileDeJetons } from './ElementsDuCasino'
import { Panneau } from './Panneau'
import './roue.css'

const ANGLE_D_UNE_CASE = 360 / CASES_DE_LA_ROUE.length
const TOURS_AVANT_DE_S_ARRETER = 4

const COULEURS_DES_CASES: Record<CouleurCase, string> = {
  rouge: 'var(--rouge)',
  noir: '#262523',
  vert: 'var(--vert)',
}

const SYMBOLES_DES_COULEURS: Record<CouleurCase, string> = {
  rouge: '◆',
  noir: '●',
  vert: '○',
}

type Phase = 'choix' | 'rotation' | 'resultat'

function texteDuPari(pari: Pari): string {
  if (typeof pari === 'number') {
    return `le ${pari} · ${CASES_DE_LA_ROUE[pari].ville}`
  }
  return pari
}

function billets(nombre: number): string {
  return `${nombre} billet${nombre > 1 ? 's' : ''}`
}

function fondDeLaRoue(): string {
  const secteurs = CASES_DE_LA_ROUE.map((caseDeLaRoue, index) => {
    const debut = index * ANGLE_D_UNE_CASE
    const fin = debut + ANGLE_D_UNE_CASE
    return `${COULEURS_DES_CASES[caseDeLaRoue.couleur]} ${debut}deg ${fin}deg`
  })
  return `conic-gradient(from ${-ANGLE_D_UNE_CASE / 2}deg, ${secteurs.join(', ')})`
}

function angleQuiAmeneLaCase(angleActuel: number, caseTiree: number): number {
  const angleVise = -caseTiree * ANGLE_D_UNE_CASE
  const reste = (((angleVise - angleActuel) % 360) + 360) % 360
  return angleActuel + reste + TOURS_AVANT_DE_S_ARRETER * 360
}

type PropsMiniRoue = {
  angle: number
  tourne: boolean
  caseGagnante: number | null
}

function MiniRoue({ angle, tourne, caseGagnante }: PropsMiniRoue) {
  const style = {
    '--angle': `${angle}deg`,
    '--duree-de-rotation': `${DUREE_DE_ROTATION}s`,
    '--angle-d-une-case': `${ANGLE_D_UNE_CASE}deg`,
    background: fondDeLaRoue(),
  } as CSSProperties

  return (
    <div className="roue-mini" aria-hidden="true">
      <span className="roue-mini-repere" />
      <div className={'roue-mini-plateau' + (tourne ? ' roue-mini-plateau-tourne' : '')} style={style}>
        {CASES_DE_LA_ROUE.map((caseDeLaRoue, index) => (
          <span
            key={caseDeLaRoue.numero}
            className={'roue-mini-numero' + (caseGagnante === index ? ' roue-mini-numero-gagnant' : '')}
            style={{ '--rotation': `${index * ANGLE_D_UNE_CASE}deg` } as CSSProperties}
          >
            {caseDeLaRoue.numero}
          </span>
        ))}
        <span className="roue-mini-moyeu" />
      </div>
    </div>
  )
}

function libelleDeLaCase(caseDeLaRoue: CaseDeLaRoue): string {
  return `${caseDeLaRoue.numero}, ${caseDeLaRoue.ville}, ${caseDeLaRoue.couleur}`
}

function JetonPose() {
  return <span className="roue-jeton-pose" aria-hidden="true" />
}

export function PanneauCasino() {
  const visiteur = useEtat((etat) => etat.visiteur)
  const definirVisiteur = useEtat((etat) => etat.definirVisiteur)
  const faireTournerLaRoue = useEtat((etat) => etat.faireTournerLaRoue)

  const [pari, setPari] = useState<Pari>('rouge')
  const [mise, setMise] = useState(MISE_MINIMUM)
  const [phase, setPhase] = useState<Phase>('choix')
  const [tirage, setTirage] = useState<ResultatTirage | null>(null)
  const [angle, setAngle] = useState(0)
  const [numeroDuTirage, setNumeroDuTirage] = useState(0)
  const [erreur, setErreur] = useState<string | null>(null)
  const minuterie = useRef<number | undefined>(undefined)
  const tirageEnAttente = useRef<ResultatTirage | null>(null)

  const billetsDuVisiteur = visiteur?.billets ?? 0
  const miseMaximum = Math.max(MISE_MINIMUM, Math.min(MISE_MAXIMUM, billetsDuVisiteur))

  function montrerLeResultat() {
    const resultat = tirageEnAttente.current
    if (!resultat) {
      return
    }
    window.clearTimeout(minuterie.current)
    tirageEnAttente.current = null
    definirVisiteur(resultat.visiteur)
    setMise((miseActuelle) => Math.max(MISE_MINIMUM, Math.min(miseActuelle, resultat.visiteur.billets)))
    setPhase('resultat')
  }

  useEffect(() => {
    return () => {
      window.clearTimeout(minuterie.current)
      if (tirageEnAttente.current) {
        definirVisiteur(tirageEnAttente.current.visiteur)
      }
    }
  }, [])

  async function lancer() {
    setErreur(null)
    try {
      const resultat = await api.jouer(pari, mise)
      tirageEnAttente.current = resultat
      setTirage(resultat)
      setNumeroDuTirage((numero) => numero + 1)
      setAngle((angleActuel) => angleQuiAmeneLaCase(angleActuel, resultat.caseTiree))
      setPhase('rotation')
      faireTournerLaRoue(resultat.caseTiree)

      const attente = mouvementsReduits() ? 0 : DUREE_DE_ROTATION * 1000
      minuterie.current = window.setTimeout(montrerLeResultat, attente)
    } catch (probleme) {
      setErreur((probleme as Error).message)
    }
  }

  const caseTiree = tirage ? CASES_DE_LA_ROUE[tirage.caseTiree] : null
  const resultatVisible = phase === 'resultat' && tirage !== null && caseTiree !== null

  let pot = null
  if (phase === 'rotation') {
    pot = <PileDeJetons nombre={mise} legende={`Sur ${texteDuPari(pari)}`} />
  } else if (resultatVisible) {
    pot = tirage.gagne ? (
      <PileDeJetons nombre={tirage.gain} legende={`+${tirage.gain}`} couleur="laiton" />
    ) : (
      <PileDeJetons nombre={mise} legende="Pour la roue" mouvement="vers-banque" />
    )
  } else if (billetsDuVisiteur > 0) {
    pot = <PileDeJetons nombre={mise} legende={`Mise · ${mise}`} />
  }

  return (
    <Panneau cote>
      <div className="roue-table">
        <div className="roue-colonne-table">
          <p className="sur-titre">Casino</p>
          <h2>{phase === 'rotation' ? 'La roue tourne…' : NOM_DE_LA_ROUE}</h2>

          <div className="tapis-de-jeu roue-tapis">
            <MiniRoue
              angle={angle}
              tourne={phase === 'rotation'}
              caseGagnante={resultatVisible ? tirage.caseTiree : null}
            />
            <div className="roue-pot" key={`${phase}-${numeroDuTirage}`}>
              {pot}
            </div>
            {resultatVisible && tirage.gagne && <EclatDeGain key={numeroDuTirage} />}
          </div>
        </div>

        <div className="roue-colonne-paris">
          {phase === 'rotation' && (
            <>
              <p className="texte" aria-live="polite">
                {billets(mise)} sur {texteDuPari(pari)}.
              </p>
              <button className="bouton roue-bouton-passer" onClick={montrerLeResultat} autoFocus>
                Voir le résultat tout de suite
              </button>
            </>
          )}

          {resultatVisible && (
            <>
              <div aria-live="polite">
                <div className={'resultat-de-manche roue-resultat ' + (tirage.gagne ? 'gagne' : 'perdu')}>
                  <span className="resultat-de-manche-symbole" aria-hidden="true">
                    {tirage.gagne ? '✓' : '✗'}
                  </span>
                  <p>
                    <strong>
                      {caseTiree.numero} · {caseTiree.ville}
                    </strong>{' '}
                    <span className="roue-resultat-couleur">
                      ({SYMBOLES_DES_COULEURS[caseTiree.couleur]} {caseTiree.couleur})
                    </span>
                    <br />
                    {tirage.gagne
                      ? `Gagné ! La roue vous rend ${billets(tirage.gain)}.`
                      : 'Perdu. Vos billets rejoignent les profondeurs.'}
                  </p>
                </div>
              </div>
              <p className="texte">Il vous reste {billets(tirage.visiteur.billets)}.</p>
              <button className="bouton bouton-principal" onClick={() => setPhase('choix')} autoFocus>
                Rejouer
              </button>
            </>
          )}

          {phase === 'choix' && (
            <>
              <p className="texte">
                Une couleur rapporte {GAIN_SUR_UNE_COULEUR} fois la mise, un numéro exact {GAIN_SUR_UN_NUMERO} fois.
              </p>

              {billetsDuVisiteur === 0 ? (
                <p className="remarque">
                  Vous n'avez plus de billet. Le gardien, à l'accueil, pourra peut-être vous aider.
                </p>
              ) : (
                <>
                  <p className="etiquette" id="roue-etiquette-pari">
                    Votre pari
                  </p>
                  <div className="roue-paris" role="group" aria-labelledby="roue-etiquette-pari">
                    <div className="paris-couleurs">
                      <button
                        className={'case case-rouge' + (pari === 'rouge' ? ' case-choisie' : '')}
                        onClick={() => setPari('rouge')}
                        aria-pressed={pari === 'rouge'}
                      >
                        {SYMBOLES_DES_COULEURS.rouge} Rouge
                        {pari === 'rouge' && <JetonPose />}
                      </button>
                      <button
                        className={'case case-noir' + (pari === 'noir' ? ' case-choisie' : '')}
                        onClick={() => setPari('noir')}
                        aria-pressed={pari === 'noir'}
                      >
                        {SYMBOLES_DES_COULEURS.noir} Noir
                        {pari === 'noir' && <JetonPose />}
                      </button>
                    </div>

                    <div className="paris-numeros">
                      {CASES_DE_LA_ROUE.map((caseDeLaRoue) => (
                        <button
                          key={caseDeLaRoue.numero}
                          title={caseDeLaRoue.ville}
                          aria-label={libelleDeLaCase(caseDeLaRoue)}
                          aria-pressed={pari === caseDeLaRoue.numero}
                          className={
                            `case case-${caseDeLaRoue.couleur}` +
                            (pari === caseDeLaRoue.numero ? ' case-choisie' : '')
                          }
                          onClick={() => setPari(caseDeLaRoue.numero)}
                        >
                          <span className="roue-case-numero">{caseDeLaRoue.numero}</span>
                          <span className="roue-case-symbole" aria-hidden="true">
                            {SYMBOLES_DES_COULEURS[caseDeLaRoue.couleur]}
                          </span>
                          {pari === caseDeLaRoue.numero && <JetonPose />}
                        </button>
                      ))}
                    </div>
                    <p className="remarque roue-legende">
                      {SYMBOLES_DES_COULEURS.rouge} rouge · {SYMBOLES_DES_COULEURS.noir} noir ·{' '}
                      {SYMBOLES_DES_COULEURS.vert} zéro, vert
                    </p>
                  </div>

                  <p className="etiquette" id="roue-etiquette-mise">
                    Votre mise
                  </p>
                  <div className="mise" role="group" aria-labelledby="roue-etiquette-mise">
                    <button
                      className="bouton"
                      onClick={() => setMise(Math.max(MISE_MINIMUM, mise - 1))}
                      disabled={mise <= MISE_MINIMUM}
                      aria-label="Miser un billet de moins"
                    >
                      −
                    </button>
                    <span className="valeur-mise" aria-live="polite">
                      {mise}
                    </span>
                    <button
                      className="bouton"
                      onClick={() => setMise(Math.min(miseMaximum, mise + 1))}
                      disabled={mise >= miseMaximum}
                      aria-label="Miser un billet de plus"
                    >
                      +
                    </button>
                  </div>

                  <button className="bouton bouton-principal" onClick={lancer}>
                    Miser {billets(mise)} sur {texteDuPari(pari)}
                  </button>
                </>
              )}
            </>
          )}

          {erreur && <p className="erreur">{erreur}</p>}
        </div>
      </div>
    </Panneau>
  )
}
