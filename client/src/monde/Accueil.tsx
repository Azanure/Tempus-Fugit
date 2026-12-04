import { Suspense } from 'react'
import {
  BANC,
  BUREAU_D_ACCUEIL,
  TAILLE_DU_BANC,
  TAILLE_DU_BUREAU,
} from './agencement'
import { Gardien } from './Gardien'
import { BOIS_SOMBRE, LAITON, NOIR_MAT, PIERRE_BLANCHE } from './materiaux'

export function Accueil() {
  return (
    <group>
      <Bureau />
      <Suspense fallback={null}>
        <Gardien />
      </Suspense>
      <Banc />
    </group>
  )
}

function Bureau() {
  const [largeur, hauteur, profondeur] = TAILLE_DU_BUREAU
  const epaisseurDuPlateau = 0.05

  return (
    <group position={BUREAU_D_ACCUEIL}>
      <mesh position={[0, (hauteur - epaisseurDuPlateau) / 2, 0]} material={PIERRE_BLANCHE} castShadow receiveShadow>
        <boxGeometry args={[largeur, hauteur - epaisseurDuPlateau, profondeur]} />
      </mesh>
      <mesh position={[0, hauteur - epaisseurDuPlateau / 2, -0.04]} material={BOIS_SOMBRE} castShadow receiveShadow>
        <boxGeometry args={[largeur + 0.06, epaisseurDuPlateau, profondeur + 0.14]} />
      </mesh>

      <Lampe position={[1.35, hauteur, -0.15]} />
      <Registre position={[-0.6, hauteur, -0.05]} />
    </group>
  )
}

function Lampe({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.01, 0]} material={NOIR_MAT}>
        <cylinderGeometry args={[0.09, 0.1, 0.02, 24]} />
      </mesh>
      <mesh position={[0, 0.22, 0]} material={NOIR_MAT}>
        <cylinderGeometry args={[0.008, 0.008, 0.42, 8]} />
      </mesh>
      <mesh position={[-0.12, 0.43, 0]} rotation-z={Math.PI / 2} material={NOIR_MAT}>
        <cylinderGeometry args={[0.008, 0.008, 0.25, 8]} />
      </mesh>
      <mesh position={[-0.24, 0.39, 0]} material={LAITON}>
        <cylinderGeometry args={[0.03, 0.09, 0.1, 24, 1, true]} />
      </mesh>
      <mesh position={[-0.24, 0.36, 0]}>
        <sphereGeometry args={[0.025, 12, 12]} />
        <meshBasicMaterial color="#fff1c9" toneMapped={false} />
      </mesh>
    </group>
  )
}

function Registre({ position }: { position: [number, number, number] }) {
  return (
    <group position={position} rotation-y={0.12}>
      <mesh position={[0, 0.012, 0]} material={BOIS_SOMBRE}>
        <boxGeometry args={[0.62, 0.024, 0.42]} />
      </mesh>
      <mesh position={[-0.155, 0.027, 0]} rotation-z={0.03}>
        <boxGeometry args={[0.29, 0.008, 0.39]} />
        <meshStandardMaterial color="#f4efe2" roughness={0.9} />
      </mesh>
      <mesh position={[0.155, 0.027, 0]} rotation-z={-0.03}>
        <boxGeometry args={[0.29, 0.008, 0.39]} />
        <meshStandardMaterial color="#f4efe2" roughness={0.9} />
      </mesh>
    </group>
  )
}

function Banc() {
  const [largeur, hauteur, profondeur] = TAILLE_DU_BANC

  return (
    <group position={BANC}>
      <mesh position={[0, hauteur - 0.06, 0]} material={PIERRE_BLANCHE} castShadow receiveShadow>
        <boxGeometry args={[largeur, 0.12, profondeur]} />
      </mesh>
      {[-1, 1].map((cote) => (
        <mesh
          key={cote}
          position={[cote * (largeur / 2 - 0.35), (hauteur - 0.12) / 2, 0]}
          material={PIERRE_BLANCHE}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[0.3, hauteur - 0.12, profondeur - 0.1]} />
        </mesh>
      ))}
    </group>
  )
}
