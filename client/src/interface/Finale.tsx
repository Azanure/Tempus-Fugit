import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react'
import { CREDITS } from '../../../shared/credits'
import { LEGENDES_DE_LA_FINALE, type PageDeFin, RECIT_FINAL } from '../../../shared/fins'
import { INDICES } from '../../../shared/indices'
import { FIN_DU_MONDE } from '../../../shared/recit'
import { passerLaCinematique, quitterLaFinale } from '../finale'
import { useFin } from '../monde/temps'
import { noterLeMoment } from '../recit'
import { useDialogueAuClavier } from './Menu'
import './fins.css'

function LegendeDeLaCinematique({ etape }: { etape: 'decollage' | 'engloutissement' }) {
  const legende = LEGENDES_DE_LA_FINALE[etape]
  const refBouton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    refBouton.current?.focus()
  }, [])

  return (
    <div className="legende-de-la-fin">
      <div className="legende-texte" role="status">
        <div key={etape} className="legende-apparition">
          <p className="sur-titre">{legende.surTitre}</p>
          <p className="legende-titre">{legende.titre}</p>
          <p>{legende.texte}</p>
        </div>
      </div>
      <button ref={refBouton} className="bouton bouton-discret legende-passer" onClick={passerLaCinematique}>
        Passer <kbd>Échap</kbd>
      </button>
    </div>
  )
}

function PageDuRecit({ page }: { page: PageDeFin }) {
  return (
    <div className="recit-page">
      <p className="sur-titre">ARCHIVE</p>
      <h2 id="titre-de-la-finale">{page.titre}</h2>
      {page.paragraphes.map((paragraphe) => (
        <p key={paragraphe} className="fin-paragraphe">
          {paragraphe}
        </p>
      ))}
      {page.avecLesIndices && (
        <ul className="recit-indices">
          {INDICES.map((indice) => (
            <li key={indice.id}>
              <strong>{indice.nom}.</strong> {indice.description}{' '}
              <span className="generique-discret">({indice.ou})</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function BlocDuGenerique({ rang, children }: { rang: number; children: ReactNode }) {
  return (
    <div className="generique-bloc" style={{ '--rang': rang } as CSSProperties}>
      {children}
    </div>
  )
}

function Generique() {
  return (
    <div className="generique">
      <BlocDuGenerique rang={0}>
        <h2 id="titre-de-la-finale" className="generique-merci">
          {CREDITS.remerciement}
        </h2>
      </BlocDuGenerique>
      <BlocDuGenerique rang={1}>
        <p className="generique-competition">{CREDITS.competition}</p>
        <p>{CREDITS.edition}</p>
      </BlocDuGenerique>
      <BlocDuGenerique rang={2}>
        <p className="etiquette">Le sujet</p>
        <p>{CREDITS.sujet}</p>
      </BlocDuGenerique>
      <BlocDuGenerique rang={3}>
        <p className="etiquette">Une création de l'équipe</p>
        <p className="generique-equipe">{CREDITS.equipe}</p>
        {CREDITS.membres.length > 0 && (
          <ul className="generique-liste">
            {CREDITS.membres.map((membre) => (
              <li key={membre}>{membre}</li>
            ))}
          </ul>
        )}
      </BlocDuGenerique>
      <div className="generique-colonnes">
        <BlocDuGenerique rang={4}>
          <p className="etiquette">Les défis relevés</p>
          <ul className="generique-liste">
            {CREDITS.defis.map((defi) => (
              <li key={defi.nom}>
                {defi.nom} <span className="generique-discret">· {defi.partenaire}</span>
              </li>
            ))}
          </ul>
        </BlocDuGenerique>
        <BlocDuGenerique rang={5}>
          <p className="etiquette">Modèles 3D</p>
          <ul className="generique-liste">
            {CREDITS.modeles.map((modele) => (
              <li key={modele.oeuvre}>
                {modele.oeuvre} <span className="generique-discret">· {modele.auteur}, {modele.licence}</span>
              </li>
            ))}
          </ul>
        </BlocDuGenerique>
      </div>
    </div>
  )
}

type Partie = 'recit' | 'generique'

function TexteFinal() {
  const [partie, setPartie] = useState<Partie>('recit')
  const [numeroDePage, setNumeroDePage] = useState(0)
  const { refDialogue, auFocus, auClavier } = useDialogueAuClavier(true)
  const refSuivant = useRef<HTMLButtonElement>(null)

  const dernierePage = numeroDePage === RECIT_FINAL.length - 1

  useEffect(() => {
    noterLeMoment(FIN_DU_MONDE).catch(() => {})
  }, [])

  // Chaque page se lit depuis le haut, même quand le bouton focalisé est plus bas.
  useEffect(() => {
    refDialogue.current?.scrollTo({ top: 0 })
    refSuivant.current?.focus({ preventScroll: true })
  }, [partie, numeroDePage, refDialogue])

  // L'appui sur Échap qui a passé la cinématique ne doit pas aussi passer le récit.
  useEffect(() => {
    const apparition = performance.now()
    const appui = (evenement: KeyboardEvent) => {
      if (evenement.key !== 'Escape' || evenement.repeat || evenement.timeStamp < apparition) {
        return
      }
      if (partie === 'recit') {
        setPartie('generique')
      } else {
        quitterLaFinale(false)
      }
    }
    window.addEventListener('keydown', appui)
    return () => window.removeEventListener('keydown', appui)
  }, [partie])

  function suivant() {
    if (dernierePage) {
      setPartie('generique')
    } else {
      setNumeroDePage(numeroDePage + 1)
    }
  }

  return (
    <div
      ref={refDialogue}
      className="ecran-de-fin finale"
      role="dialog"
      aria-modal="true"
      aria-labelledby="titre-de-la-finale"
      onFocus={auFocus}
      onKeyDown={auClavier}
    >
      <div className="fin-contenu">
        {partie === 'recit' ? (
          <>
            <PageDuRecit key={numeroDePage} page={RECIT_FINAL[numeroDePage]} />
            <p className="recit-pagination" aria-hidden="true">
              {numeroDePage + 1} / {RECIT_FINAL.length}
            </p>
            <div className="fin-actions">
              <button ref={refSuivant} className="bouton bouton-principal" onClick={suivant}>
                {dernierePage ? 'Voir le générique' : 'Suivant'}
              </button>
              <button className="bouton bouton-discret" onClick={() => setPartie('generique')}>
                Passer <kbd>Échap</kbd>
              </button>
            </div>
          </>
        ) : (
          <>
            <Generique />
            <div className="fin-actions generique-actions">
              <button ref={refSuivant} className="bouton bouton-principal" onClick={() => quitterLaFinale(true)}>
                Revenir au menu principal
              </button>
              <button className="bouton bouton-discret" onClick={() => quitterLaFinale(false)}>
                Rester dans le musée <kbd>Échap</kbd>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export function Finale() {
  const etape = useFin((fin) => fin.etape)

  if (etape === 'decollage' || etape === 'engloutissement') {
    return <LegendeDeLaCinematique etape={etape} />
  }
  if (etape === 'terminee') {
    return <TexteFinal />
  }
  return null
}
