import { Text } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Group } from 'three'
import { estDebloquee, estDecouverte, prochaineDecouverte } from '../../../shared/progression'
import { type Salle, trouverSalle } from '../../../shared/salles'
import type { OeuvreVue, Visiteur } from '../../../shared/types'
import { useEtat } from '../etat'
import { POLICE_DES_TITRES, POLICE_DU_TEXTE, POLICE_DU_TEXTE_MOYENNE } from '../polices'
import { EMPLACEMENTS_DES_OEUVRES, type PlanDeSalle, PLANS_DES_SALLES, type Rectangle } from './agencement'
import { type EtatDuSocle, Oeuvre } from './Oeuvre'

const COULEUR_DES_INSCRIPTIONS = '#3a3834'
const COULEUR_DES_LEGENDES = '#6b675f'
const COULEUR_DU_GUIDE = '#8a6f3e'

export function Salles() {
  return (
    <group>
      {PLANS_DES_SALLES.map((plan) => (
        <SalleDuMusee key={plan.id} plan={plan} salle={trouverSalle(plan.id)!} />
      ))}
    </group>
  )
}

// Plus loin, les œuvres d'une salle ne sont plus dessinées : à travers une porte, on ne les distinguerait presque plus.
const DISTANCE_D_AFFICHAGE_DES_OEUVRES = 25

function distanceALaSalle(x: number, z: number, zone: Rectangle): number {
  const ecartX = Math.max(zone.x[0] - x, 0, x - zone.x[1])
  const ecartZ = Math.max(zone.z[0] - z, 0, z - zone.z[1])
  return Math.hypot(ecartX, ecartZ)
}

function etatDuSocle(oeuvre: OeuvreVue, visiteur: Visiteur | null): EtatDuSocle {
  if (estDecouverte(visiteur, oeuvre.id)) {
    return 'decouverte'
  }
  return estDebloquee(visiteur, oeuvre.id) ? 'prochaine' : 'verrouillee'
}

function SalleDuMusee({ plan, salle }: { plan: PlanDeSalle; salle: Salle }) {
  const oeuvres = useEtat((etat) => etat.oeuvres).filter((oeuvre) => oeuvre.salle === salle.id)
  const visiteur = useEtat((etat) => etat.visiteur)
  const prochaine = prochaineDecouverte(visiteur)
  const prochaineIci = prochaine?.salle === salle.id
  // Quand la prochaine découverte n'est pas ici, le mur du fond indique où aller.
  const suite = prochaine && !prochaineIci ? trouverSalle(prochaine.salle) : undefined
  const groupeDesOeuvres = useRef<Group>(null)

  useFrame(({ camera }) => {
    if (groupeDesOeuvres.current) {
      const distance = distanceALaSalle(camera.position.x, camera.position.z, plan.zone)
      groupeDesOeuvres.current.visible = distance < DISTANCE_D_AFFICHAGE_DES_OEUVRES
    }
  })

  return (
    <group>
      <Enseigne plan={plan} salle={salle} prochaineIci={prochaineIci} />
      <MurDuFond plan={plan} salle={salle} vide={oeuvres.length === 0} suite={suite} />

      <group ref={groupeDesOeuvres}>
        {oeuvres.map((oeuvre) => {
          const emplacement = EMPLACEMENTS_DES_OEUVRES.find((place) => place.id === oeuvre.id)
          if (!emplacement) {
            return null
          }
          return (
            <Oeuvre
              key={oeuvre.id}
              oeuvre={oeuvre}
              etat={etatDuSocle(oeuvre, visiteur)}
              position={emplacement.position}
              rotation={emplacement.rotation}
            />
          )
        })}
      </group>
    </group>
  )
}

function Enseigne({ plan, salle, prochaineIci }: { plan: PlanDeSalle; salle: Salle; prochaineIci: boolean }) {
  return (
    <group position={plan.enseigne.position} rotation-y={plan.enseigne.rotation}>
      <Text font={POLICE_DES_TITRES} fontSize={0.75} color={COULEUR_DES_INSCRIPTIONS} anchorY="bottom">
        {salle.numero}
      </Text>
      <Text
        font={POLICE_DU_TEXTE_MOYENNE}
        fontSize={0.17}
        letterSpacing={0.3}
        position={[0, -0.08, 0]}
        color={COULEUR_DES_LEGENDES}
        anchorY="top"
      >
        {salle.nom.toUpperCase()}
      </Text>
      {prochaineIci && (
        <Text
          font={POLICE_DU_TEXTE_MOYENNE}
          fontSize={0.12}
          letterSpacing={0.3}
          position={[0, -0.5, 0]}
          color={COULEUR_DU_GUIDE}
          anchorY="top"
        >
          PROCHAINE DÉCOUVERTE ICI
        </Text>
      )}
    </group>
  )
}

type ProprietesDuMurDuFond = {
  plan: PlanDeSalle
  salle: Salle
  vide: boolean
  suite?: Salle
}

function MurDuFond({ plan, salle, vide, suite }: ProprietesDuMurDuFond) {
  return (
    <group position={plan.murDuFond.position} rotation-y={plan.murDuFond.rotation}>
      <Text
        font={POLICE_DU_TEXTE_MOYENNE}
        fontSize={0.13}
        letterSpacing={0.3}
        position={[0, 0.95, 0]}
        color={COULEUR_DES_LEGENDES}
        anchorY="middle"
      >
        {`SALLE ${salle.numero}  ·  ${salle.periode}`}
      </Text>
      <Text
        font={POLICE_DES_TITRES}
        fontSize={0.8}
        position={[0, 0.35, 0]}
        color={COULEUR_DES_INSCRIPTIONS}
        anchorY="middle"
      >
        {salle.nom}
      </Text>
      <Text
        font={POLICE_DU_TEXTE}
        fontSize={0.15}
        position={[0, -0.3, 0]}
        color={COULEUR_DES_LEGENDES}
        anchorY="middle"
      >
        {salle.description}
      </Text>
      {vide && (
        <Text
          font={POLICE_DU_TEXTE_MOYENNE}
          fontSize={0.11}
          letterSpacing={0.3}
          position={[0, -1.1, 0]}
          color="#9a958b"
          anchorY="middle"
        >
          SALLE EN PRÉPARATION
        </Text>
      )}
      {!vide && suite && (
        <Text
          font={POLICE_DU_TEXTE_MOYENNE}
          fontSize={0.11}
          letterSpacing={0.3}
          position={[0, -1.1, 0]}
          color={COULEUR_DU_GUIDE}
          anchorY="middle"
        >
          {`PROCHAINE DÉCOUVERTE : SALLE ${suite.numero}  ·  ${suite.nom.toUpperCase()}`}
        </Text>
      )}
    </group>
  )
}
