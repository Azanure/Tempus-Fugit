import { type CSSProperties, useEffect, useState } from 'react'
import type {
  ChoixALaTable,
  IssueDeManche,
  MancheALaTable,
  PenseeDArchive,
  ReponseDeLaTable,
} from '../../../shared/affirmations'
import { trouverJeu } from '../../../shared/jeux'
import { billetsRendusEnSeCouchant, gainSiJuste, MISE_MAXIMUM, MISE_MINIMUM } from '../../../shared/regles'
import { trouverSalle } from '../../../shared/salles'
import { appeler } from '../api'
import { fermerLePanneau, useEtat } from '../etat'
import { Carte } from './Carte'
import {
  EclatDeGain,
  type HumeurDArchive,
  type MouvementDesJetons,
  OeilDArchive,
  PileDeJetons,
  pauseDramatique,
} from './ElementsDuCasino'
import { Panneau } from './Panneau'
import './archive.css'

const TOUCHES_DES_CHOIX: Record<string, ChoixALaTable> = {
  s: 'suivre',
  d: 'denoncer',
  v: 'verifier',
  c: 'coucher',
}

const PAUSE_AVANT_LA_REVELATION = 700

function billets(nombre: number): string {
  return `${nombre} billet${nombre > 1 ? 's' : ''}`
}

function texteDuCoucher(rendus: number): string {
  if (rendus === 0) {
    return "vous ne récupérez rien, mais vous n'en perdez pas plus"
  }
  return `vous récupérez ${billets(rendus)}`
}

function useTitreVisible(idOeuvre: string | null | undefined): string | null {
  const oeuvre = useEtat((etat) => etat.oeuvres.find((candidate) => candidate.id === idOeuvre))
  if (!oeuvre || oeuvre.cachee || !oeuvre.details) {
    return null
  }
  return oeuvre.details.titre
}

function presentationDuVerdict(juste: boolean | null) {
  if (juste === true) {
    return { classe: 'gagne', symbole: '✓', mot: 'Gagné.' }
  }
  if (juste === false) {
    return { classe: 'perdu', symbole: '✗', mot: 'Perdu.' }
  }
  return { classe: 'archive-neutre', symbole: '–', mot: 'Couché.' }
}

function humeurDArchive(issue: IssueDeManche | null, reflechit: boolean): HumeurDArchive {
  if (reflechit) {
    return 'calcule'
  }
  if (issue?.juste === true) {
    return 'vexee'
  }
  if (issue?.juste === false) {
    return 'satisfaite'
  }
  return 'attentive'
}

function etatDArchive(humeur: HumeurDArchive, manche: MancheALaTable | null, issue: IssueDeManche | null): string {
  switch (humeur) {
    case 'calcule':
      return 'retourne la carte…'
    case 'vexee':
      return 'vous avez vu juste'
    case 'satisfaite':
      return 'ramasse la mise'
  }
  if (manche) {
    return 'attend votre réponse'
  }
  if (issue) {
    return 'a montré sa carte'
  }
  return 'mélange ses cartes'
}

function RectoOeuvre({ idOeuvre, annee }: { idOeuvre: string; annee: number }) {
  const titre = useTitreVisible(idOeuvre)

  return (
    <div className={'archive-recto' + (titre ? '' : ' archive-recto-voile')}>
      <span className="archive-recto-annee">{annee}</span>
      {titre ? (
        <span className="archive-recto-titre">{titre}</span>
      ) : (
        <span className="archive-recto-voilee">Œuvre voilée</span>
      )}
    </div>
  )
}

function RectoAffirmation({ affirmation }: { affirmation: string }) {
  return (
    <div className="archive-affirmation-recto">
      <span className="archive-verite-etiquette">ARCHIVE affirme</span>
      <p className="archive-affirmation">« {affirmation} »</p>
    </div>
  )
}

function VersoVerdict({ issue }: { issue: IssueDeManche }) {
  const etaitUnBluff = !issue.etaitVraie

  return (
    <div className={'archive-verdict' + (etaitUnBluff ? ' archive-verdict-bluff' : ' archive-verdict-vrai')}>
      <div className="archive-verdict-entete">
        <p className="archive-verite-etiquette">{etaitUnBluff ? 'ARCHIVE bluffait' : 'ARCHIVE disait vrai'}</p>
        <span className="archive-tampon">{etaitUnBluff ? '✗ Bluff' : '✓ Vrai'}</span>
      </div>
      <p className={etaitUnBluff ? 'archive-affirmation-rappel archive-barree' : 'archive-affirmation-rappel'}>
        « {issue.affirmation} »
      </p>
      <p className="archive-verite-etiquette">La fiche</p>
      <p className="archive-correction">{issue.correction}</p>
    </div>
  )
}

function Paquet() {
  return (
    <div className="archive-paquet" aria-hidden="true">
      <span />
      <span />
      <span />
    </div>
  )
}

function Pensee({ pensee }: { pensee: PenseeDArchive }) {
  return (
    <section className="archive-pensee" aria-label="Ce que pense ARCHIVE">
      <p className="etiquette">Ce que pense ARCHIVE de vous</p>

      <ul className="archive-estimations">
        {pensee.estimations.map((estimation, position) => (
          <li key={estimation.salle} className={`archive-estimation archive-certitude-${estimation.certitude}`}>
            <span className="archive-estimation-salle">
              {estimation.numero} · {estimation.nom}
            </span>
            <span className="jauge-du-casino" aria-hidden="true">
              <span
                className="jauge-du-casino-remplissage"
                style={{ width: `${estimation.connaissance}%`, '--position': position } as CSSProperties}
              />
            </span>
            <span className="archive-estimation-valeur">
              {estimation.connaissance} %{estimation.certitude === 'faible' && <small> (au jugé)</small>}
            </span>
          </li>
        ))}
      </ul>

      <div className="archive-envie">
        <span className="archive-estimation-salle">Envie de bluffer</span>
        <span className="jauge-du-casino archive-jauge-bluff" aria-hidden="true">
          <span
            className="jauge-du-casino-remplissage"
            style={{ width: `${pensee.envieDeBluffer}%`, '--position': 4 } as CSSProperties}
          />
        </span>
        <span className="archive-estimation-valeur">{pensee.envieDeBluffer} %</span>
      </div>

      <p className="remarque">Ce qu'ARCHIVE croit que vous savez de chaque salle, et son envie de bluffer en ce moment.</p>
    </section>
  )
}

function PotDeLIssue({ issue }: { issue: IssueDeManche }) {
  let mouvement: MouvementDesJetons = 'vers-banque'
  let legende = 'Pour ARCHIVE'
  if (issue.gain > 0) {
    mouvement = 'vers-joueur'
    legende = `+${issue.gain}`
  }

  return (
    <div className="archive-pot-final">
      <PileDeJetons nombre={issue.mise} legende={legende} mouvement={mouvement} />
      {issue.gain > issue.mise && (
        <div className="archive-gain">
          <PileDeJetons nombre={issue.gain} couleur="laiton" />
        </div>
      )}
    </div>
  )
}

export function PanneauArchive() {
  const jeu = trouverJeu('archive')!
  const visiteur = useEtat((etat) => etat.visiteur)

  const [manche, setManche] = useState<MancheALaTable | null>(null)
  const [issue, setIssue] = useState<IssueDeManche | null>(null)
  const [pensee, setPensee] = useState<PenseeDArchive | null>(null)
  const [mise, setMise] = useState(MISE_MINIMUM)
  const [reprise, setReprise] = useState(false)
  const [chargee, setChargee] = useState(false)
  const [enAttente, setEnAttente] = useState(false)
  const [reflechit, setReflechit] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)

  const billetsDuVisiteur = visiteur?.billets ?? 0
  const miseMaximum = Math.max(MISE_MINIMUM, Math.min(MISE_MAXIMUM, billetsDuVisiteur))

  async function demander(chemin: string, corps?: unknown, pause = 0): Promise<ReponseDeLaTable | null> {
    setErreur(null)
    setEnAttente(true)
    setReflechit(pause > 0)
    try {
      const [reponse] = await Promise.all([appeler<ReponseDeLaTable>(chemin, 'POST', corps), pauseDramatique(pause)])
      setManche(reponse.manche)
      setIssue(reponse.issue)
      setPensee(reponse.pensee)
      useEtat.getState().definirVisiteur(reponse.visiteur)
      return reponse
    } catch (probleme) {
      setErreur((probleme as Error).message)
      return null
    } finally {
      setEnAttente(false)
      setReflechit(false)
      setChargee(true)
    }
  }

  useEffect(() => {
    demander('/archive/retour').then((reponse) => {
      setReprise(reponse?.manche != null)
    })
  }, [])

  async function tirerUneCarte() {
    setReprise(false)
    await demander('/archive/manche', { mise })
  }

  async function choisir(choix: ChoixALaTable) {
    if (!manche || enAttente) {
      return
    }
    if (choix === 'verifier' && manche.verifiee) {
      return
    }
    const pause = choix === 'verifier' ? 0 : PAUSE_AVANT_LA_REVELATION
    const reponse = await demander('/archive/reponse', { choix }, pause)
    if (reponse?.issue) {
      setReprise(false)
      setMise((miseActuelle) => Math.max(MISE_MINIMUM, Math.min(miseActuelle, reponse.visiteur.billets)))
    }
  }

  function nouvelleCarte() {
    setIssue(null)
  }

  useEffect(() => {
    const appui = (evenement: KeyboardEvent) => {
      if (evenement.ctrlKey || evenement.altKey || evenement.metaKey || evenement.repeat) {
        return
      }
      const touche = evenement.key.toLowerCase()

      if (manche) {
        const choix = TOUCHES_DES_CHOIX[touche]
        if (choix) {
          evenement.preventDefault()
          choisir(choix)
        }
        return
      }

      if (!issue) {
        if (touche === 'arrowleft' || touche === 'arrowdown' || touche === '-') {
          evenement.preventDefault()
          setMise((miseActuelle) => Math.max(MISE_MINIMUM, miseActuelle - 1))
        }
        if (touche === 'arrowright' || touche === 'arrowup' || touche === '+') {
          evenement.preventDefault()
          setMise((miseActuelle) => Math.min(miseMaximum, miseActuelle + 1))
        }
      }
    }
    window.addEventListener('keydown', appui)
    return () => window.removeEventListener('keydown', appui)
  })

  if (!chargee) {
    return (
      <Panneau cote>
        <div className="archive-table">
          <div className="archive-colonne-table">
            <p className="sur-titre">Casino</p>
            <h2>{jeu.nom}</h2>
            <p className="texte">ARCHIVE mélange ses cartes…</p>
          </div>
        </div>
      </Panneau>
    )
  }

  const miseAffichee = Math.min(mise, miseMaximum)
  const carteEnJeu = manche ?? issue
  const cleDeLaCarte = carteEnJeu ? `${carteEnJeu.oeuvre}-${carteEnJeu.annee}-${carteEnJeu.affirmation}` : 'aucune'
  const humeur = humeurDArchive(issue, reflechit)
  const salle = manche ? trouverSalle(manche.salle) : null
  const salleDeLaFiche = salle ? `salle ${salle.numero}, ${salle.nom}` : 'salle'
  const verdict = issue ? presentationDuVerdict(issue.juste) : null

  let pot = null
  if (manche) {
    pot = <PileDeJetons nombre={manche.mise} legende={`En jeu · ${manche.mise}`} />
  } else if (issue) {
    pot = <PotDeLIssue issue={issue} />
  } else if (billetsDuVisiteur > 0) {
    pot = <PileDeJetons nombre={miseAffichee} legende={`Mise · ${miseAffichee}`} />
  }

  return (
    <Panneau cote>
      <div className="archive-table">
        <div className="archive-colonne-table">
          <p className="sur-titre">{carteEnJeu ? jeu.nom : 'Casino'}</p>
          {!carteEnJeu && <h2>{jeu.nom}</h2>}

          <div className="tapis-de-jeu archive-tapis">
            <div className="archive-incarnee">
              <OeilDArchive humeur={humeur} />
              <div className="archive-incarnee-texte">
                <span className="archive-incarnee-nom">ARCHIVE</span>
                <span className="archive-incarnee-etat" aria-live="polite">
                  {etatDArchive(humeur, manche, issue)}
                </span>
              </div>
            </div>

            {pensee && (
              <p className="bulle-d-archive" key={pensee.remarque}>
                « {pensee.remarque} »
              </p>
            )}

            <div className="archive-plateau">
              <Paquet />
              <div className="archive-emplacement">
                {carteEnJeu ? (
                  <Carte
                    key={cleDeLaCarte}
                    className="archive-carte-oeuvre"
                    recto={<RectoOeuvre idOeuvre={carteEnJeu.oeuvre} annee={carteEnJeu.annee} />}
                    ternie={issue?.juste === false}
                    gagnante={issue?.juste === true}
                  />
                ) : (
                  <span className="archive-emplacement-vide" aria-hidden="true" />
                )}
              </div>
              <div className="archive-pot" key={cleDeLaCarte}>
                {pot}
              </div>
            </div>

            {issue?.juste === true && <EclatDeGain key={cleDeLaCarte} />}
          </div>

          <div className="archive-zone-affirmation">
            {carteEnJeu && (
              <Carte
                key={cleDeLaCarte}
                className="carte-affirmation"
                recto={<RectoAffirmation affirmation={carteEnJeu.affirmation} />}
                verso={issue ? <VersoVerdict issue={issue} /> : undefined}
                montreLeVerso={issue !== null}
              />
            )}
          </div>

          {manche && (
            <>
              <p className="remarque archive-raison">{manche.raison}</p>
              <p className="texte archive-mise-en-jeu">
                Mise en jeu : <strong>{billets(manche.mise)}</strong>, déjà posé{manche.mise > 1 ? 's' : ''} sur la
                table. Si vous suivez ou dénoncez à tort, elle est perdue.
              </p>
            </>
          )}

          {!carteEnJeu && (
            <p className="texte">
              ARCHIVE tire une œuvre et affirme quelque chose à son sujet. Parfois c'est vrai, parfois elle bluffe.
            </p>
          )}
        </div>

        <div className="archive-colonne-reponses">
          {manche && (
            <>
              {reprise && (
                <p className="texte archive-reprise">
                  Vous revenez à la table : la carte vous attendait. Comme vous avez pu lire la fiche, un bon choix
                  rapporte maintenant {billets(manche.gainSiJuste)}.
                </p>
              )}

              <div className="archive-choix" role="group" aria-label="Votre réponse à ARCHIVE">
                <button
                  className="bouton archive-bouton"
                  onClick={() => choisir('suivre')}
                  disabled={enAttente}
                  autoFocus
                >
                  <span className="archive-bouton-titre">
                    Suivre <kbd>S</kbd>
                  </span>
                  <span className="archive-bouton-detail">
                    « C'est vrai. » Juste : vous récupérez {billets(manche.gainSiJuste)}.
                  </span>
                </button>
                <button className="bouton archive-bouton" onClick={() => choisir('denoncer')} disabled={enAttente}>
                  <span className="archive-bouton-titre">
                    Dénoncer <kbd>D</kbd>
                  </span>
                  <span className="archive-bouton-detail">
                    « Tu bluffes. » Juste : vous récupérez {billets(manche.gainSiJuste)}.
                  </span>
                </button>
                {manche.verifiee ? (
                  <button
                    key="partir-verifier"
                    className="bouton archive-bouton archive-bouton-partir"
                    onClick={fermerLePanneau}
                    disabled={enAttente}
                    autoFocus
                  >
                    <span className="archive-bouton-titre">
                      Partir vérifier <kbd>Échap</kbd>
                    </span>
                    <span className="archive-bouton-detail">
                      La fiche est en {salleDeLaFiche}. Revenez ensuite : la carte vous attendra.
                    </span>
                  </button>
                ) : (
                  <button
                    key="aller-verifier"
                    className="bouton archive-bouton"
                    onClick={() => choisir('verifier')}
                    disabled={enAttente}
                  >
                    <span className="archive-bouton-titre">
                      Aller vérifier <kbd>V</kbd>
                    </span>
                    <span className="archive-bouton-detail">
                      La mise reste bloquée. Au retour, un bon choix rapporte{' '}
                      {billets(gainSiJuste(manche.mise, true))}.
                    </span>
                  </button>
                )}
                <button className="bouton archive-bouton" onClick={() => choisir('coucher')} disabled={enAttente}>
                  <span className="archive-bouton-titre">
                    Se coucher <kbd>C</kbd>
                  </span>
                  <span className="archive-bouton-detail">
                    Vous abandonnez : {texteDuCoucher(manche.renduSiCouche)}.
                  </span>
                </button>
              </div>
            </>
          )}

          {issue && verdict && (
            <>
              <div aria-live="polite">
                <div className={`resultat-de-manche archive-resultat ${verdict.classe}`} key={cleDeLaCarte}>
                  <span className="resultat-de-manche-symbole" aria-hidden="true">
                    {verdict.symbole}
                  </span>
                  <p>
                    <strong>{verdict.mot}</strong> {issue.reaction}
                  </p>
                </div>
              </div>

              <p className="texte">
                {issue.gain > 0
                  ? `Vous récupérez ${billets(issue.gain)} pour une mise de ${issue.mise}.`
                  : `Votre mise de ${billets(issue.mise)} est perdue.`}{' '}
                Il vous reste {billets(billetsDuVisiteur)}.
              </p>

              {issue.murmure && <p className="archive-murmure">{issue.murmure}</p>}

              <button className="bouton bouton-principal" onClick={nouvelleCarte} autoFocus>
                Nouvelle carte
              </button>
            </>
          )}

          {!carteEnJeu && (
            <>
              {billetsDuVisiteur === 0 ? (
                <p className="remarque">
                  Vous n'avez plus de billet. Le gardien, à l'accueil, pourra peut-être vous aider.
                </p>
              ) : (
                <>
                  <p className="etiquette">Votre mise</p>
                  <div className="mise">
                    <button
                      className="bouton"
                      onClick={() => setMise(Math.max(MISE_MINIMUM, miseAffichee - 1))}
                      disabled={miseAffichee <= MISE_MINIMUM}
                      aria-label="Miser un billet de moins"
                    >
                      −
                    </button>
                    <span className="valeur-mise" aria-live="polite">
                      {miseAffichee}
                    </span>
                    <button
                      className="bouton"
                      onClick={() => setMise(Math.min(miseMaximum, miseAffichee + 1))}
                      disabled={miseAffichee >= miseMaximum}
                      aria-label="Miser un billet de plus"
                    >
                      +
                    </button>
                    <span className="remarque archive-touches">
                      <kbd>←</kbd> <kbd>→</kbd>
                    </span>
                  </div>

                  <ul className="archive-regles">
                    <li>
                      <strong>Suivre</strong> ou <strong>dénoncer</strong> tout de suite : juste, vous récupérez{' '}
                      {billets(gainSiJuste(miseAffichee, false))} ; faux, vous perdez la mise.
                    </li>
                    <li>
                      <strong>Aller vérifier</strong> la fiche : juste au retour, vous récupérez{' '}
                      {billets(gainSiJuste(miseAffichee, true))}.
                    </li>
                    <li>
                      <strong>Se coucher</strong> : {texteDuCoucher(billetsRendusEnSeCouchant(miseAffichee))}.
                    </li>
                  </ul>

                  <button className="bouton bouton-principal" onClick={tirerUneCarte} disabled={enAttente} autoFocus>
                    Tirer une carte · miser {billets(miseAffichee)}
                  </button>
                </>
              )}
            </>
          )}

          {erreur && <p className="erreur">{erreur}</p>}
          {pensee && <Pensee pensee={pensee} />}
        </div>
      </div>
    </Panneau>
  )
}
