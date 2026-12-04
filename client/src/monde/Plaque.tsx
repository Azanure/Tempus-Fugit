import { Text } from '@react-three/drei'
import { BoxGeometry, CylinderGeometry } from 'three'
import { POLICE_DES_TITRES, POLICE_DU_TEXTE_MOYENNE } from '../polices'
import type { Position } from './agencement'
import { fusionner, type Piece } from './casino/outils'
import { LAITON, NOIR_MAT } from './materiaux'

type Props = {
  position: Position
  rotation?: number
  titre: string
  sousTitre?: string
}

const HAUTEUR_DU_PUPITRE = 0.95
const INCLINAISON = -0.6
const LARGEUR_DU_PANNEAU = 0.52
const HAUTEUR_DU_PANNEAU = 0.32
const CENTRE_DU_PANNEAU: Position = [0, HAUTEUR_DU_PUPITRE + 0.05, 0.02]

function surLePanneau(pieces: Piece[]): Piece {
  return { geometrie: fusionner(pieces), position: CENTRE_DU_PANNEAU, rotation: [INCLINAISON, 0, 0] }
}

const GEOMETRIE_DU_SUPPORT = fusionner([
  { geometrie: new BoxGeometry(0.04, HAUTEUR_DU_PUPITRE, 0.04), position: [0, HAUTEUR_DU_PUPITRE / 2, 0] },
  { geometrie: new CylinderGeometry(0.15, 0.16, 0.02, 32), position: [0, 0.01, 0] },
  surLePanneau([{ geometrie: new BoxGeometry(LARGEUR_DU_PANNEAU, HAUTEUR_DU_PANNEAU, 0.02) }]),
])

const GEOMETRIE_DU_LAITON = fusionner([
  { geometrie: new CylinderGeometry(0.161, 0.161, 0.006, 32), position: [0, 0.023, 0] },
  { geometrie: new CylinderGeometry(0.03, 0.03, 0.02, 16), position: [0, 0.035, 0] },
  surLePanneau([
    { geometrie: new BoxGeometry(LARGEUR_DU_PANNEAU + 0.012, 0.008, 0.026), position: [0, HAUTEUR_DU_PANNEAU / 2, 0] },
    { geometrie: new BoxGeometry(LARGEUR_DU_PANNEAU + 0.012, 0.008, 0.026), position: [0, -HAUTEUR_DU_PANNEAU / 2, 0] },
    { geometrie: new BoxGeometry(0.008, HAUTEUR_DU_PANNEAU, 0.026), position: [LARGEUR_DU_PANNEAU / 2, 0, 0] },
    { geometrie: new BoxGeometry(0.008, HAUTEUR_DU_PANNEAU, 0.026), position: [-LARGEUR_DU_PANNEAU / 2, 0, 0] },
    { geometrie: new BoxGeometry(0.12, 0.0025, 0.002), position: [0, -0.005, 0.011] },
  ]),
])

export function Plaque({ position, rotation = 0, titre, sousTitre }: Props) {
  return (
    <group position={position} rotation-y={rotation}>
      <mesh geometry={GEOMETRIE_DU_SUPPORT} material={NOIR_MAT} castShadow />
      <mesh geometry={GEOMETRIE_DU_LAITON} material={LAITON} />

      <group position={CENTRE_DU_PANNEAU} rotation-x={INCLINAISON}>
        <Text
          font={POLICE_DES_TITRES}
          fontSize={0.055}
          maxWidth={0.44}
          textAlign="center"
          lineHeight={1.1}
          position={[0, sousTitre ? 0.012 : 0, 0.011]}
          color="#efeae0"
          anchorY={sousTitre ? 'bottom' : 'middle'}
        >
          {titre}
        </Text>
        {sousTitre && (
          <Text
            font={POLICE_DU_TEXTE_MOYENNE}
            fontSize={0.022}
            letterSpacing={0.2}
            lineHeight={1.5}
            maxWidth={0.46}
            textAlign="center"
            position={[0, -0.022, 0.011]}
            color="#b9b2a5"
            anchorY="top"
          >
            {sousTitre.toUpperCase()}
          </Text>
        )}
      </group>
    </group>
  )
}
