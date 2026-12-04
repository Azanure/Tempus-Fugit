import { useEffect } from 'react'
import { useReglages } from '../../reglages'
import { LAITON } from '../materiaux'
import { Jardin } from './Jardin'
import { Lustres } from './Lustres'
import { Particules } from './Particules'
import { reglerLeSouffle } from './souffleDuHall'
import { useChoixActif, useEstActif } from './styleActif'
import { TapisRouge } from './TapisRouge'
import '../../interface/themes.css'

// Ce que le visiteur a installé dans son musée depuis la boutique du gardien.
export function StyleDuMusee() {
  const jardin = useEstActif('jardin')
  const tapisRouge = useEstActif('tapis-rouge')
  const lustres = useEstActif('lustres')
  const poussiere = useEstActif('poussiere')

  return (
    <>
      <Accents />
      <ThemeDeLInterface />
      <SouffleDuHall />

      {jardin && <Jardin />}
      {tapisRouge && <TapisRouge />}
      {lustres && <Lustres />}
      {poussiere && <Particules />}
    </>
  )
}

type Metal = {
  couleur: string
  metal: number
  rugosite: number
}

const ACCENTS: Record<string, Metal> = {
  or: { couleur: '#b39b6e', metal: 0.8, rugosite: 0.35 },
  cuivre: { couleur: '#c07a55', metal: 0.85, rugosite: 0.3 },
  'vert-de-gris': { couleur: '#6f9a87', metal: 0.35, rugosite: 0.62 },
  argent: { couleur: '#c4c8cd', metal: 0.9, rugosite: 0.24 },
}

// Le laiton est partagé par tout le musée : changer ce seul matériau change tous les accents d'un coup.
function Accents() {
  const idDeLAccent = useChoixActif('accent')

  useEffect(() => {
    const metal = ACCENTS[idDeLAccent] ?? ACCENTS.or
    LAITON.color.set(metal.couleur)
    LAITON.metalness = metal.metal
    LAITON.roughness = metal.rugosite
  }, [idDeLAccent])

  return null
}

const THEMES_SOMBRES = ['tapis-vert', 'ambre']

function ThemeDeLInterface() {
  const idDuTheme = useChoixActif('interface')

  useEffect(() => {
    const classes = document.documentElement.classList
    const classe = `theme-${idDuTheme}`
    classes.add(classe)
    classes.toggle('theme-sombre', THEMES_SOMBRES.includes(idDuTheme))

    return () => {
      classes.remove(classe)
      classes.remove('theme-sombre')
    }
  }, [idDuTheme])

  return null
}

function SouffleDuHall() {
  const installe = useEstActif('souffle')
  const volume = useReglages((reglages) => reglages.volumeDeLAmbiance)

  useEffect(() => {
    reglerLeSouffle(installe ? volume : 0)
  }, [installe, volume])

  return null
}
