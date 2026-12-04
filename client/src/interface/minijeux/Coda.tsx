import { useEffect, useId, useReducer, useRef, useState } from 'react'
import {
  codaParId,
  departsDesCodas,
  dureeDeLaCoda,
  dureeDeLaPhrase,
  instantsDesClics,
  type Coda as CodaDuCachalot,
  type DonneesCoda,
  type IdDeCoda,
  type ReponseAEcouter,
  type ReponseAuCoupCoda,
} from '../../../../shared/miniJeux/coda'
import { useMouvementsReduits } from '../../reglages'
import { touchesDuJeu, useBoucle, useFocusAuDemarrage } from './outils'
import type { PropsDuMiniJeu } from './types'
import './coda.css'

type Phase = 'attente' | 'ecoute' | 'reponse' | 'verdict' | 'fini'

type Lecture = {
  phrase: IdDeCoda[]
  departs: number[]
  debut: number
}

type Frappe = {
  id: IdDeCoda
  debut: number
}

type Son = {
  contexte: AudioContext
  bruit: AudioBuffer
  sortie: GainNode
}

type CodaEnCours = {
  rang: number
  id: IdDeCoda
  depuis: number
}

const AMORCE = 0.6
const MAINTIEN = 0.3
const SECONDES_APRES_UNE_BONNE_REPONSE = 1.4
const SECONDES_APRES_UNE_ERREUR = 3.2
const PIXELS_PAR_SECONDE = 60
const LARGEUR_D_UNE_CASE = 60

function creerLeSon(): Son | null {
  if (typeof AudioContext === 'undefined') {
    return null
  }
  const contexte = new AudioContext()
  const longueur = Math.floor(contexte.sampleRate * 0.03)
  const bruit = contexte.createBuffer(1, longueur, contexte.sampleRate)
  const echantillons = bruit.getChannelData(0)
  for (let rang = 0; rang < longueur; rang++) {
    echantillons[rang] = (Math.random() * 2 - 1) * Math.exp(-rang / (contexte.sampleRate * 0.004))
  }
  const sortie = contexte.createGain()
  sortie.connect(contexte.destination)
  return { contexte, bruit, sortie }
}

function cliquer(son: Son, quand: number, frequence: number) {
  const source = son.contexte.createBufferSource()
  source.buffer = son.bruit
  const filtre = son.contexte.createBiquadFilter()
  filtre.type = 'bandpass'
  filtre.frequency.value = frequence
  filtre.Q.value = 3
  source.connect(filtre).connect(son.sortie)
  source.start(quand)
}

function jouerUneCoda(son: Son, coda: CodaDuCachalot, debut: number) {
  for (const instant of instantsDesClics(coda)) {
    cliquer(son, debut + instant, coda.frequence)
  }
}

function clicsPasses(coda: CodaDuCachalot, depuis: number): number {
  return instantsDesClics(coda).filter((instant) => instant <= depuis).length
}

function Motif({ coda, allumes }: { coda: CodaDuCachalot; allumes: number }) {
  return (
    <svg className="coda-motif" viewBox="0 0 56 12" aria-hidden="true">
      {instantsDesClics(coda).map((instant, rang) => (
        <circle
          key={rang}
          className={rang < allumes ? 'coda-clic allume' : 'coda-clic'}
          cx={4 + instant * PIXELS_PAR_SECONDE}
          cy={6}
          r={3.2}
        />
      ))}
    </svg>
  )
}

function Cachalot() {
  return (
    <g className="coda-cachalot">
      <path d="M 196 58 C 196 34 170 28 120 30 C 80 32 52 44 34 58 C 26 50 14 44 6 46 C 14 54 16 62 8 72 C 18 72 28 68 34 62 C 60 82 110 88 150 84 C 184 80 196 74 196 58 Z" />
      <circle className="coda-oeil" cx={168} cy={58} r={2.2} />
    </g>
  )
}

export function Coda({ donnees, enPause, annoncer, jouerUnCoup, terminer }: PropsDuMiniJeu<DonneesCoda>) {
  const { codas, longueurs, erreursPermises } = donnees

  const [phase, setPhase] = useState<Phase>('attente')
  const [manche, setManche] = useState(0)
  const [erreurs, setErreurs] = useState(0)
  const [essai, setEssai] = useState<IdDeCoda[]>([])
  const [verdict, setVerdict] = useState<ReponseAuCoupCoda | null>(null)
  const [message, setMessage] = useState('')
  const [sonActif, setSonActif] = useState(true)
  const [, redessiner] = useReducer((image: number) => image + 1, 0)

  const horloge = useRef(0)
  const lecture = useRef<Lecture | null>(null)
  const frappe = useRef<Frappe | null>(null)
  const minuteur = useRef(Infinity)
  const son = useRef<Son | null>(null)
  const dejaLance = useRef(false)

  const zone = useFocusAuDemarrage<HTMLDivElement>()
  const idDeLAide = useId()
  const reduits = useMouvementsReduits()

  function leSon(): Son | null {
    if (!son.current) {
      son.current = creerLeSon()
    }
    if (son.current) {
      son.current.sortie.gain.setValueAtTime(sonActif ? 0.8 : 0, son.current.contexte.currentTime)
    }
    return son.current
  }

  useEffect(() => {
    return () => {
      son.current?.contexte.close()
      son.current = null
    }
  }, [])

  useEffect(() => {
    const contexte = son.current?.contexte
    if (!contexte || contexte.state === 'closed') {
      return
    }
    if (enPause) {
      contexte.suspend()
    } else {
      contexte.resume()
    }
  }, [enPause])

  useEffect(() => {
    if (!dejaLance.current) {
      dejaLance.current = true
      ecouter()
    }
  }, [])

  function nomsDe(phrase: IdDeCoda[]): string {
    return phrase.map((id) => codaParId(codas, id).nom).join(', ')
  }

  function programmerLeSon(phrase: IdDeCoda[], departs: number[]) {
    const sonore = leSon()
    if (!sonore) {
      return
    }
    sonore.contexte.resume()
    const debut = sonore.contexte.currentTime + AMORCE
    phrase.forEach((id, rang) => jouerUneCoda(sonore, codaParId(codas, id), debut + departs[rang]))
  }

  async function ecouter() {
    setPhase('attente')
    const reponse = await jouerUnCoup<ReponseAEcouter>({ action: 'ecouter' }).catch(() => null)
    if (!reponse) {
      return
    }
    const departs = departsDesCodas(reponse.phrase, donnees)
    lecture.current = { phrase: reponse.phrase, departs, debut: horloge.current }
    frappe.current = null
    programmerLeSon(reponse.phrase, departs)
    setEssai([])
    setVerdict(null)
    setMessage('Écoutez le cachalot…')
    annoncer(`Le cachalot joue ${reponse.phrase.length} codas : ${nomsDe(reponse.phrase)}.`)
    setPhase('ecoute')
  }

  function avancer(secondes: number) {
    horloge.current += secondes
    const enLecture = lecture.current
    if (phase === 'ecoute' && enLecture) {
      const ecoule = horloge.current - enLecture.debut - AMORCE
      if (ecoule >= dureeDeLaPhrase(enLecture.phrase, donnees)) {
        setPhase('reponse')
        setMessage('À vous : répétez la phrase.')
        annoncer('À vous.')
      }
    }
    if (phase === 'verdict') {
      minuteur.current -= secondes
      if (minuteur.current <= 0) {
        continuer()
      }
    }
    redessiner()
  }

  useBoucle(avancer, !enPause && phase !== 'attente' && phase !== 'fini')

  function taper(id: IdDeCoda) {
    const enLecture = lecture.current
    if (phase !== 'reponse' || enPause || !enLecture) {
      return
    }
    frappe.current = { id, debut: horloge.current }
    const sonore = leSon()
    if (sonore) {
      sonore.contexte.resume()
      jouerUneCoda(sonore, codaParId(codas, id), sonore.contexte.currentTime + 0.02)
    }
    const nouvelEssai = [...essai, id]
    setEssai(nouvelEssai)
    const rang = nouvelEssai.length - 1
    if (id !== enLecture.phrase[rang] || nouvelEssai.length === enLecture.phrase.length) {
      envoyer(nouvelEssai)
    }
  }

  function messageDuVerdict(reponse: ReponseAuCoupCoda): string {
    if (reponse.juste && reponse.fini) {
      return 'Juste ! Le cachalot vous a compris.'
    }
    if (reponse.juste) {
      return "Juste ! La phrase s'allonge."
    }
    const suite = reponse.fini ? '' : ` Erreurs : ${reponse.erreurs} sur ${erreursPermises} permises.`
    return `Ce n'était pas ça. Il fallait : ${nomsDe(reponse.attendu)}.${suite}`
  }

  async function envoyer(codasJouees: IdDeCoda[]) {
    setPhase('attente')
    const reponse = await jouerUnCoup<ReponseAuCoupCoda>({ action: 'repondre', codas: codasJouees }).catch(() => null)
    if (!reponse) {
      return
    }
    const texte = messageDuVerdict(reponse)
    setVerdict(reponse)
    setManche(reponse.manche)
    setErreurs(reponse.erreurs)
    setMessage(texte)
    annoncer(texte)
    minuteur.current = reponse.juste ? SECONDES_APRES_UNE_BONNE_REPONSE : SECONDES_APRES_UNE_ERREUR
    setPhase('verdict')
  }

  function continuer() {
    if (phase !== 'verdict' || !verdict) {
      return
    }
    minuteur.current = Infinity
    if (verdict.fini) {
      setPhase('fini')
      terminer({})
      return
    }
    ecouter()
  }

  function basculerLeSon() {
    const actif = !sonActif
    setSonActif(actif)
    if (son.current) {
      son.current.sortie.gain.setValueAtTime(actif ? 0.8 : 0, son.current.contexte.currentTime)
    }
  }

  function codaQuiJoue(): CodaEnCours | null {
    const enLecture = lecture.current
    if (phase === 'ecoute' && enLecture) {
      const ecoule = horloge.current - enLecture.debut - AMORCE
      for (const [rang, id] of enLecture.phrase.entries()) {
        const depuis = ecoule - enLecture.departs[rang]
        if (depuis >= 0 && depuis < dureeDeLaCoda(codaParId(codas, id)) + MAINTIEN) {
          return { rang, id, depuis }
        }
      }
      return null
    }
    if (frappe.current) {
      const depuis = horloge.current - frappe.current.debut
      if (depuis < dureeDeLaCoda(codaParId(codas, frappe.current.id)) + MAINTIEN) {
        return { rang: -1, id: frappe.current.id, depuis }
      }
    }
    return null
  }

  function dernierClic(enCours: CodaEnCours | null): number {
    if (!enCours || enCours.rang < 0) {
      return Infinity
    }
    const instants = instantsDesClics(codaParId(codas, enCours.id)).filter((instant) => instant <= enCours.depuis)
    return enCours.depuis - instants[instants.length - 1]
  }

  const enCours = codaQuiJoue()
  const longueur = lecture.current?.phrase.length ?? longueurs[manche] ?? longueurs[longueurs.length - 1]
  const depuisLeClic = dernierClic(enCours)
  const xDesCases = 560 - longueur * LARGEUR_D_UNE_CASE - 6

  function contenuDeLaCase(rang: number) {
    if (phase === 'verdict' && verdict) {
      const id = verdict.attendu[rang]
      let etat = 'attendue'
      if (rang < essai.length) {
        etat = essai[rang] === id ? 'juste' : 'faux'
      }
      return { id, allumes: Infinity, etat }
    }
    const enLecture = lecture.current
    if (phase === 'ecoute' && enLecture) {
      if (enCours && enCours.rang === rang) {
        return { id: enCours.id, allumes: clicsPasses(codaParId(codas, enCours.id), enCours.depuis), etat: 'joue' }
      }
      const ecoule = horloge.current - enLecture.debut - AMORCE
      return { id: null, allumes: 0, etat: ecoule >= enLecture.departs[rang] ? 'cachee' : 'vide' }
    }
    const id = essai[rang] ?? null
    return { id, allumes: Infinity, etat: id ? 'jouee' : 'vide' }
  }

  return (
    <div
      ref={zone}
      className="minijeu-zone coda"
      tabIndex={0}
      aria-describedby={idDeLAide}
      onKeyDown={touchesDuJeu({
        '1': () => taper(codas[0].id),
        '2': () => taper(codas[1].id),
        '3': () => taper(codas[2].id),
        '4': () => taper(codas[3].id),
        Enter: continuer,
        ' ': continuer,
      })}
    >
      <div className="minijeu-tableau">
        <span>
          Manche {Math.min(manche + 1, longueurs.length)} / {longueurs.length}
        </span>
        <span className={erreurs > erreursPermises ? 'coda-erreurs trop' : 'coda-erreurs'}>
          Erreurs : {erreurs} / {erreursPermises} permises
        </span>
      </div>

      <svg
        className="coda-scene"
        viewBox="0 0 560 110"
        role="img"
        aria-label="Un cachalot, et à droite les cases de la phrase qu'il joue."
      >
        <path className="coda-vague" d="M 0 100 Q 35 94 70 100 T 140 100 T 210 100 T 280 100 T 350 100 T 420 100 T 490 100 T 560 100" />
        <Cachalot />
        {depuisLeClic < 0.3 &&
          [0, 1, 2].map((rang) => {
            const rayon = reduits ? 10 + rang * 8 : 8 + rang * 8 + depuisLeClic * 40
            return (
              <path
                key={rang}
                className="coda-onde"
                d={`M ${200 + rayon * 0.5} ${58 - rayon} A ${rayon} ${rayon} 0 0 1 ${200 + rayon * 0.5} ${58 + rayon}`}
              />
            )
          })}

        {Array.from({ length: longueur }, (_, rang) => {
          const { id, allumes, etat } = contenuDeLaCase(rang)
          const x = xDesCases + rang * LARGEUR_D_UNE_CASE
          const coda = id ? codaParId(codas, id) : null
          return (
            <g key={rang} className={`coda-case ${etat}`} transform={`translate(${x} 26)`}>
              <rect width={LARGEUR_D_UNE_CASE - 6} height={60} rx={4} />
              {coda && (
                <>
                  <text className="coda-nom-case" x={(LARGEUR_D_UNE_CASE - 6) / 2} y={22}>
                    {coda.nom}
                  </text>
                  {instantsDesClics(coda).map((instant, rangDuClic) => (
                    <circle
                      key={rangDuClic}
                      className={rangDuClic < allumes ? 'coda-clic allume' : 'coda-clic'}
                      cx={3 + instant * PIXELS_PAR_SECONDE}
                      cy={40}
                      r={3}
                    />
                  ))}
                </>
              )}
              {etat === 'cachee' && (
                <text className="coda-nom-case" x={(LARGEUR_D_UNE_CASE - 6) / 2} y={36}>
                  ?
                </text>
              )}
            </g>
          )
        })}
      </svg>

      <div className="coda-touches">
        {codas.map((coda, rang) => {
          const joue = enCours?.id === coda.id
          return (
            <button
              key={coda.id}
              type="button"
              className={joue ? 'coda-touche joue' : 'coda-touche'}
              aria-disabled={phase !== 'reponse'}
              aria-label={`${coda.nom}, rythme ${coda.rythme}`}
              onClick={() => taper(coda.id)}
            >
              <span className="coda-entete">
                <kbd aria-hidden="true">{rang + 1}</kbd>
                {coda.nom}
              </span>
              <Motif coda={coda} allumes={joue && enCours ? clicsPasses(coda, enCours.depuis) : 0} />
              <span className="coda-rythme" aria-hidden="true">
                {coda.rythme}
              </span>
            </button>
          )
        })}
      </div>

      <p className="minijeu-message">{message}</p>

      <div className="minijeu-commandes">
        <p id={idDeLAide} className="minijeu-aide">
          <kbd>1</kbd> à <kbd>4</kbd> ou un clic pour répondre
          {phase === 'verdict' && (
            <>
              {' '}
              · <kbd>Entrée</kbd> pour continuer
            </>
          )}
        </p>
        <button
          type="button"
          className="bouton bouton-discret coda-son"
          aria-pressed={sonActif}
          onClick={basculerLeSon}
        >
          {sonActif ? 'Son activé' : 'Son coupé'}
        </button>
      </div>
    </div>
  )
}
