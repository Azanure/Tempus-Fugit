import { Accueil } from './Accueil'
import { Balises } from './Balises'
import { Batiment } from './Batiment'
import { Carte } from './Carte'
import { Casino } from './Casino'
import { CameraDeLaFin } from './CameraDeLaFin'
import { Cinematique } from './Cinematique'
import { Ciel } from './Ciel'
import { Eau } from './Eau'
import { FlecheDuGuide } from './FlecheDuGuide'
import { Joueur } from './Joueur'
import { RenduEconome } from './RenduEconome'
import { Salles } from './Salles'
import { StyleDuMusee } from './style/StyleDuMusee'

export function Monde() {
  return (
    <>
      <Ciel />
      <Eau />
      <Carte />

      <Batiment />
      <Accueil />
      <Casino />
      <Salles />
      <Balises />
      <FlecheDuGuide />
      <StyleDuMusee />

      <Joueur />
      <Cinematique />
      <CameraDeLaFin />
      <RenduEconome />
    </>
  )
}
