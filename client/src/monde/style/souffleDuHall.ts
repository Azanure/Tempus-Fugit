// Le souffle du hall, fabriqué par le navigateur : un bruit sourd de grande salle et la mer qui va et vient au loin.

type Ambiance = {
  contexte: AudioContext
  volume: GainNode
}

const VOLUME_MAXIMUM = 0.5
const DUREE_DU_FONDU = 1.2

let ambiance: Ambiance | null = null
let miseEnVeille: number | undefined

function creerUnBruit(contexte: AudioContext): AudioBufferSourceNode {
  const duree = 4
  const tampon = contexte.createBuffer(1, contexte.sampleRate * duree, contexte.sampleRate)
  const echantillons = tampon.getChannelData(0)

  // Un bruit « brun » : chaque échantillon s'écarte un peu du précédent, ce qui donne un son grave et doux.
  let precedent = 0
  for (let i = 0; i < echantillons.length; i++) {
    precedent = (precedent + 0.02 * (Math.random() * 2 - 1)) / 1.02
    echantillons[i] = precedent * 3.5
  }

  const source = contexte.createBufferSource()
  source.buffer = tampon
  source.loop = true
  return source
}

function filtre(contexte: AudioContext, type: BiquadFilterType, frequence: number, q = 0.7): BiquadFilterNode {
  const noeud = contexte.createBiquadFilter()
  noeud.type = type
  noeud.frequency.value = frequence
  noeud.Q.value = q
  return noeud
}

function brancherLaSalle(contexte: AudioContext, sortie: AudioNode) {
  const bruit = creerUnBruit(contexte)
  const niveau = contexte.createGain()
  niveau.gain.value = 0.55

  bruit.connect(filtre(contexte, 'lowpass', 220)).connect(niveau).connect(sortie)
  bruit.start()
}

// Une vague : du bruit qui monte et descend lentement, à son propre rythme.
function brancherUneVague(contexte: AudioContext, sortie: AudioNode, periode: number, frequence: number) {
  const bruit = creerUnBruit(contexte)
  const niveau = contexte.createGain()
  niveau.gain.value = 0.25

  const houle = contexte.createOscillator()
  houle.frequency.value = 1 / periode
  const profondeur = contexte.createGain()
  profondeur.gain.value = 0.22
  houle.connect(profondeur).connect(niveau.gain)

  bruit.connect(filtre(contexte, 'bandpass', frequence, 0.6)).connect(niveau).connect(sortie)
  bruit.start(0, Math.random() * 3)
  houle.start()
}

function creerLAmbiance(): Ambiance {
  const contexte = new AudioContext()
  const volume = contexte.createGain()
  volume.gain.value = 0
  volume.connect(contexte.destination)

  brancherLaSalle(contexte, volume)
  brancherUneVague(contexte, volume, 9, 420)
  brancherUneVague(contexte, volume, 13, 700)

  return { contexte, volume }
}

// Le navigateur n'autorise le son qu'après un geste du visiteur : on attend le prochain clic ou la prochaine touche.
function reprendreAuProchainGeste(contexte: AudioContext) {
  const reprendre = () => {
    contexte.resume()
    window.removeEventListener('pointerdown', reprendre)
    window.removeEventListener('keydown', reprendre)
  }
  window.addEventListener('pointerdown', reprendre)
  window.addEventListener('keydown', reprendre)
}

export function reglerLeSouffle(volume: number) {
  if (volume <= 0 && !ambiance) {
    return
  }
  if (!ambiance) {
    ambiance = creerLAmbiance()
  }

  const { contexte } = ambiance
  if (contexte.state === 'suspended' && volume > 0) {
    contexte.resume().catch(() => {})
    reprendreAuProchainGeste(contexte)
  }
  ambiance.volume.gain.setTargetAtTime(volume * VOLUME_MAXIMUM, contexte.currentTime, DUREE_DU_FONDU / 3)

  window.clearTimeout(miseEnVeille)
  if (volume <= 0) {
    // Silencieux, le son ne doit plus rien calculer.
    miseEnVeille = window.setTimeout(() => contexte.suspend(), DUREE_DU_FONDU * 1000)
  }
}
