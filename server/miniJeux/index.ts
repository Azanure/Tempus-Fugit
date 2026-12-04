import type { Moteur } from '../../shared/miniJeux'
import { miniJeuAspirateur } from './aspirateur'
import { miniJeuBalayage } from './balayage'
import { miniJeuCoda } from './coda'
import { miniJeuFronde } from './fronde'
import { miniJeuImpression } from './impression'
import { miniJeuLettreFautive } from './lettreFautive'
import { miniJeuMemoire } from './memoire'
import { miniJeuNegociation } from './negociation'
import { miniJeuPasserelles } from './passerelles'
import { miniJeuPlasma } from './plasma'
import { miniJeuRecolte } from './recolte'
import { miniJeuTri } from './tri'
import { miniJeuPaillasse } from './paillasse'
import { miniJeuCircuitAuSel } from './circuitAuSel'
import { miniJeuMoustiquaire } from './moustiquaire'
import { miniJeuCalendrierDesPiqures } from './calendrierDesPiqures'
import { miniJeuLeconDesLangues } from './leconDesLangues'
import { miniJeuCoffrage } from './coffrage'
import { miniJeuJumeau } from './jumeau'
import { miniJeuMiroirs } from './miroirs'
import { miniJeuFlottaison } from './flottaison'
import { miniJeuHorloges } from './horloges'
import { miniJeuCompteARebours } from './compteARebours'
import { miniJeuRaies } from './raies'
import { miniJeuCroisementDeCoraux } from './croisementDeCoraux'
import { miniJeuMangroves } from './mangroves'
import { miniJeuQubits } from './qubits'
import { miniJeuEncodageAdn } from './encodageAdn'
import { miniJeuMiseALAbri } from './miseALAbri'
import { miniJeuAtterrissage } from './atterrissage'
import { miniJeuVannes } from './vannes'
import { miniJeuPrevision } from './prevision'
import { miniJeuMuraille } from './muraille'
import { miniJeuDessalement } from './dessalement'
import { miniJeuBonjour } from './bonjour'
import { miniJeuLevitation } from './levitation'
import type { ModuleDeMiniJeu } from './types'

// Un module par jeu, sous le même nom que dans shared/miniJeux/index.ts.
export const MINI_JEUX: Record<Moteur, ModuleDeMiniJeu<unknown, unknown>> = {
  fronde: miniJeuFronde,
  tri: miniJeuTri,
  paillasse: miniJeuPaillasse,
  circuitAuSel: miniJeuCircuitAuSel,
  moustiquaire: miniJeuMoustiquaire,
  calendrierDesPiqures: miniJeuCalendrierDesPiqures,
  leconDesLangues: miniJeuLeconDesLangues,
  coffrage: miniJeuCoffrage,
  passerelles: miniJeuPasserelles,
  recolte: miniJeuRecolte,
  negociation: miniJeuNegociation,
  memoire: miniJeuMemoire,
  impression: miniJeuImpression,
  aspirateur: miniJeuAspirateur,
  plasma: miniJeuPlasma,
  coda: miniJeuCoda,
  lettreFautive: miniJeuLettreFautive,
  balayage: miniJeuBalayage,
  jumeau: miniJeuJumeau,
  miroirs: miniJeuMiroirs,
  flottaison: miniJeuFlottaison,
  horloges: miniJeuHorloges,
  compteARebours: miniJeuCompteARebours,
  raies: miniJeuRaies,
  croisementDeCoraux: miniJeuCroisementDeCoraux,
  mangroves: miniJeuMangroves,
  qubits: miniJeuQubits,
  encodageAdn: miniJeuEncodageAdn,
  miseALAbri: miniJeuMiseALAbri,
  atterrissage: miniJeuAtterrissage,
  vannes: miniJeuVannes,
  prevision: miniJeuPrevision,
  muraille: miniJeuMuraille,
  dessalement: miniJeuDessalement,
  bonjour: miniJeuBonjour,
  levitation: miniJeuLevitation,
}
