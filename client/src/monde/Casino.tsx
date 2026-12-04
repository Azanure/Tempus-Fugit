import { type IdentifiantDeJeu, trouverJeu } from '../../../shared/jeux'
import {
  HAUTEUR_DE_LA_ROUE,
  HAUTEUR_DE_LA_TABLE_DE_VINGT_ANS,
  type Position,
  POSITIONS_DES_JEUX,
  TAILLE_DE_LA_TABLE_DE_DES,
} from './agencement'
import { Ampoules, ContourDApproche, Enseigne, Suspension, Tapis } from './casino/Ambiance'
import { Jetons } from './casino/Jetons'
import { PupitreDeLAvenir } from './casino/Pupitre'
import { TableDeRoulette } from './casino/Roulette'
import { TableDArchive } from './casino/TableDArchive'
import { TableDeVingtEtUn } from './casino/VingtAns'
import { Plaque } from './Plaque'

export { DUREE_DE_ROTATION } from './casino/Roulette'

const VERS_L_OUEST = -Math.PI / 2

export function Casino() {
  return (
    <group>
      <Tapis />
      <Ampoules />
      <Enseigne />

      <Suspension id="roulette" hauteurDuPlateau={HAUTEUR_DE_LA_ROUE + 0.02} flaque={[1.5, 1.5]} />
      <Suspension id="vingtAns" hauteurDuPlateau={HAUTEUR_DE_LA_TABLE_DE_VINGT_ANS} flaque={[1.4, 1.4]} />
      <Suspension id="archive" hauteurDuPlateau={TAILLE_DE_LA_TABLE_DE_DES[1]} flaque={[1.7, 0.9]} />

      <TableDeRoulette />
      <TableDeVingtEtUn />
      <TableDArchive />
      <PupitreDeLAvenir />
      <Jetons />

      <ContourDApproche id="roulette" />
      <ContourDApproche id="vingtAns" />
      <ContourDApproche id="archive" />
      <ContourDApproche id="avenir" />

      <PlaqueDuJeu id="roulette" decalage={[-2.3, 0, 0]} />
      <PlaqueDuJeu id="vingtAns" decalage={[-2.3, 0, 0.9]} />
      <PlaqueDuJeu id="archive" decalage={[-2.3, 0, 0]} />
      <PlaqueDuJeu id="avenir" decalage={[-1.4, 0, 1.6]} />
    </group>
  )
}

function PlaqueDuJeu({ id, decalage }: { id: IdentifiantDeJeu; decalage: Position }) {
  const jeu = trouverJeu(id)!
  const [x, , z] = POSITIONS_DES_JEUX[id]

  return (
    <Plaque
      position={[x + decalage[0], 0, z + decalage[2]]}
      rotation={VERS_L_OUEST}
      titre={jeu.nom}
      sousTitre={jeu.disponible ? jeu.description : 'Ouverture prochaine'}
    />
  )
}
