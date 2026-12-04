import { Float, Text } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { BoxGeometry, CircleGeometry, CylinderGeometry } from 'three'
import type { OeuvreVue } from '../../../shared/types'
import { POLICE_DES_TITRES, POLICE_DU_TEXTE_MOYENNE } from '../polices'
import { useMouvementsReduits } from '../reglages'
import { HAUTEUR_DES_SALLES, type Position } from './agencement'
import { materiauDeLueur } from './casino/outils'
import { creerTextureDeFaisceau, creerTextureDeHalo } from './casino/textures'
import { FormeDeLOeuvre, FormeVoilee } from './FormesDesOeuvres'
import { LAITON, PIERRE_BLANCHE } from './materiaux'
import { Rideau } from './Rideau'

export const HAUTEUR_DU_PIEDESTAL = 1
export const COTE_DU_PIEDESTAL = 0.8
export const HAUTEUR_DE_L_OEUVRE = 1.85

// « verrouillee » : pas encore accessible ; « prochaine » : celle à découvrir maintenant.
export type EtatDuSocle = 'verrouillee' | 'prochaine' | 'decouverte'

type Props = {
  oeuvre: OeuvreVue
  etat: EtatDuSocle
  position: Position
  rotation: number
}

const COULEURS_DE_L_ANNEE: Record<EtatDuSocle, string> = {
  verrouillee: '#9a958b',
  prochaine: '#3a3834',
  decouverte: '#7d6a45',
}

function legende(oeuvre: OeuvreVue, etat: EtatDuSocle): string {
  if (etat === 'verrouillee') {
    return 'À découvrir'
  }
  return oeuvre.details?.titre ?? 'Œuvre voilée'
}

export function Oeuvre({ oeuvre, etat, position, rotation }: Props) {
  return (
    <group position={position} rotation-y={rotation}>
      <mesh position={[0, HAUTEUR_DU_PIEDESTAL / 2, 0]} material={PIERRE_BLANCHE} castShadow receiveShadow>
        <boxGeometry args={[COTE_DU_PIEDESTAL, HAUTEUR_DU_PIEDESTAL, COTE_DU_PIEDESTAL]} />
      </mesh>

      <group position={[0, 0.72, COTE_DU_PIEDESTAL / 2 + 0.002]}>
        <Text font={POLICE_DES_TITRES} fontSize={0.12} color={COULEURS_DE_L_ANNEE[etat]} anchorY="bottom">
          {String(oeuvre.annee)}
        </Text>
        <Text
          font={POLICE_DU_TEXTE_MOYENNE}
          fontSize={0.03}
          letterSpacing={0.18}
          maxWidth={0.7}
          textAlign="center"
          position={[0, -0.03, 0]}
          color="#5b5852"
          anchorY="top"
        >
          {legende(oeuvre, etat).toUpperCase()}
        </Text>
      </group>

      {etat !== 'verrouillee' && <FormeQuiFlotte oeuvre={oeuvre} />}
      <Rideau ferme={etat === 'verrouillee'} annee={oeuvre.annee} />
      {etat === 'decouverte' && <mesh geometry={GEOMETRIE_DU_LISERE} material={LAITON} />}
      {etat === 'prochaine' && <Faisceau />}
    </group>
  )
}

function FormeQuiFlotte({ oeuvre }: { oeuvre: OeuvreVue }) {
  const mouvementsReduits = useMouvementsReduits()

  const forme = (
    <group position={[0, HAUTEUR_DE_L_OEUVRE, 0]} scale={0.8}>
      {oeuvre.cachee ? <FormeVoilee /> : <FormeDeLOeuvre forme={oeuvre.forme} />}
    </group>
  )

  if (mouvementsReduits) {
    return forme
  }
  return (
    <Float speed={1.2} rotationIntensity={0.15} floatIntensity={0.6} floatingRange={[-0.06, 0.06]}>
      {forme}
    </Float>
  )
}

// Une découverte réussie : un filet de laiton fait le tour du haut du socle.
const GEOMETRIE_DU_LISERE = new BoxGeometry(COTE_DU_PIEDESTAL + 0.012, 0.035, COTE_DU_PIEDESTAL + 0.012).translate(
  0,
  HAUTEUR_DU_PIEDESTAL - 0.06,
  0,
)

// La prochaine œuvre à découvrir reçoit un faisceau de lumière qui tombe du plafond.
const LONGUEUR_DU_FAISCEAU = HAUTEUR_DES_SALLES - HAUTEUR_DU_PIEDESTAL

const GEOMETRIE_DU_FAISCEAU = new CylinderGeometry(0.22, 0.62, LONGUEUR_DU_FAISCEAU, 40, 1, true).translate(
  0,
  HAUTEUR_DES_SALLES - LONGUEUR_DU_FAISCEAU / 2,
  0,
)
const GEOMETRIE_DE_LA_FLAQUE = new CircleGeometry(1.15, 48).rotateX(-Math.PI / 2).translate(0, 0.012, 0)

const OPACITE_DU_FAISCEAU = 0.09
const OPACITE_DE_LA_FLAQUE = 0.32

const LUEUR_DU_FAISCEAU = materiauDeLueur(creerTextureDeFaisceau(), '#ffe6b8', OPACITE_DU_FAISCEAU)
const LUEUR_DE_LA_FLAQUE = materiauDeLueur(creerTextureDeHalo(), '#ffdca6', OPACITE_DE_LA_FLAQUE)

function Faisceau() {
  const mouvementsReduits = useMouvementsReduits()

  useFrame(({ clock }) => {
    const respiration = mouvementsReduits ? 1 : 0.8 + 0.2 * Math.sin(clock.elapsedTime * 1.6)
    LUEUR_DU_FAISCEAU.opacity = OPACITE_DU_FAISCEAU * respiration
    LUEUR_DE_LA_FLAQUE.opacity = OPACITE_DE_LA_FLAQUE * respiration
  })

  return (
    <group>
      <mesh geometry={GEOMETRIE_DU_FAISCEAU} material={LUEUR_DU_FAISCEAU} />
      <mesh geometry={GEOMETRIE_DE_LA_FLAQUE} material={LUEUR_DE_LA_FLAQUE} />
    </group>
  )
}
