import { Canvas } from '@react-three/fiber'
import { Suspense, useEffect } from 'react'
import { NeutralToneMapping } from 'three'
import { api } from './api'
import {
  entrerDansLeMusee,
  fermerLePanneau,
  fermerLesReglages,
  mettreEnPause,
  useEtat,
  vientDEtreMisEnPause,
} from './etat'
import { reagirAEchapPendantLaFinale } from './finale'
import { suivreLesFichesLues } from './fichesLues'
import { Dialogue } from './interface/Dialogue'
import { EcranReglages } from './interface/EcranReglages'
import { FicheOeuvre } from './interface/FicheOeuvre'
import { Finale } from './interface/Finale'
import { Hud } from './interface/Hud'
import { MenuPause } from './interface/MenuPause'
import { MenuPrincipal } from './interface/MenuPrincipal'
import {
  FinDuMusee,
  PanneauArchive,
  PanneauAvenir,
  PanneauBoutique,
  PanneauCarnet,
  PanneauCasino,
  PanneauDesPlans,
  PanneauVingtAns,
  prechargerLesPanneaux,
} from './interface/panneauxACharger'
import { useRaccourcisDeLaVisite } from './interface/raccourcis'
import { Tutoriel } from './interface/Tutoriel'
import { Monde } from './monde/Monde'
import { suivreLeRecit } from './recit'
import { lireLaSauvegarde, suivreLaSauvegarde } from './sauvegarde'

const INTERVALLE_DE_SYNCHRONISATION = 5000

async function synchroniser() {
  const { visiteur: visiteurConnu, definirVisiteur, definirOeuvres } = useEtat.getState()
  const visiteur = await api.reprendreLaVisite(visiteurConnu ?? lireLaSauvegarde())
  const oeuvres = await api.oeuvres()
  definirVisiteur(visiteur)
  definirOeuvres(oeuvres)
}

function reagirAEchap() {
  const { panneau, ecran, reglagesOuverts, visiteSansVerrou } = useEtat.getState()

  if (reagirAEchapPendantLaFinale()) {
    return
  }

  if (panneau) {
    fermerLePanneau()
  } else if (reglagesOuverts) {
    fermerLesReglages()
  } else if (ecran === 'pause' && !vientDEtreMisEnPause()) {
    entrerDansLeMusee()
  } else if (ecran === 'visite' && visiteSansVerrou) {
    mettreEnPause()
  }
}

export function App() {
  const panneau = useEtat((etat) => etat.panneau)
  const ecran = useEtat((etat) => etat.ecran)
  const reglagesOuverts = useEtat((etat) => etat.reglagesOuverts)

  useEffect(() => {
    synchroniser().catch(() => {})

    const intervalle = setInterval(() => {
      const { panneau } = useEtat.getState()
      const casinoOuvert = panneau?.type === 'jeu' && panneau.id === 'roulette'
      if (document.visibilityState === 'visible' && !casinoOuvert) {
        synchroniser().catch(() => {})
      }
    }, INTERVALLE_DE_SYNCHRONISATION)

    return () => clearInterval(intervalle)
  }, [])

  // Une découverte réussie débloque la suivante : on recharge aussitôt les œuvres pour lire sa fiche.
  useEffect(() => {
    return useEtat.subscribe((etat, avant) => {
      const decouvertes = etat.visiteur?.activitesReussies.length ?? 0
      const decouvertesAvant = avant.visiteur?.activitesReussies.length ?? 0
      if (decouvertes !== decouvertesAvant) {
        api.oeuvres().then(useEtat.getState().definirOeuvres).catch(() => {})
      }
    })
  }, [])

  useEffect(() => {
    const appui = (evenement: KeyboardEvent) => {
      if (evenement.key === 'Escape' && !evenement.repeat) {
        reagirAEchap()
      }
    }
    window.addEventListener('keydown', appui)
    return () => window.removeEventListener('keydown', appui)
  }, [])

  useEffect(suivreLaSauvegarde, [])
  useEffect(suivreLesFichesLues, [])
  useEffect(suivreLeRecit, [])
  useEffect(prechargerLesPanneaux, [])
  useRaccourcisDeLaVisite()

  return (
    <>
      <Canvas
        shadows
        camera={{ fov: 70, near: 0.1, far: 2500 }}
        dpr={[1, 1.25]}
        onCreated={({ gl }) => {
          gl.toneMapping = NeutralToneMapping
        }}
      >
        <Monde />
      </Canvas>

      {ecran !== 'titre' && <Hud />}
      {ecran !== 'titre' && <Tutoriel />}

      {panneau?.type === 'oeuvre' && <FicheOeuvre idOeuvre={panneau.id} />}
      {panneau?.type === 'gardien' && <Dialogue />}
      <Suspense fallback={null}>
        {panneau?.type === 'jeu' && panneau.id === 'roulette' && <PanneauCasino />}
        {panneau?.type === 'jeu' && panneau.id === 'vingtAns' && <PanneauVingtAns />}
        {panneau?.type === 'jeu' && panneau.id === 'archive' && <PanneauArchive />}
        {panneau?.type === 'jeu' && panneau.id === 'avenir' && <PanneauAvenir />}
        {panneau?.type === 'boutique' && <PanneauBoutique />}
        {panneau?.type === 'plans' && <PanneauDesPlans ongletDeDepart={panneau.onglet} />}
        {panneau?.type === 'carnet' && <PanneauCarnet />}
        {panneau?.type === 'finDuMusee' && <FinDuMusee />}
      </Suspense>
      <Finale />

      {ecran === 'titre' && <MenuPrincipal />}
      {ecran === 'pause' && <MenuPause />}
      {reglagesOuverts && <EcranReglages />}
    </>
  )
}
