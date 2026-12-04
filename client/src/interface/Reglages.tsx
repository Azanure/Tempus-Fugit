import { CHAMP_DE_VISION, SENSIBILITE, TAILLES_DU_TEXTE, useReglages } from '../reglages'

function VolumeDeLAmbiance() {
  const volume = useReglages((reglages) => reglages.volumeDeLAmbiance)
  const definirVolume = useReglages((reglages) => reglages.definirVolumeDeLAmbiance)

  return (
    <>
      <p className="etiquette">Son</p>
      <label className="reglage">
        <span>Souffle du hall</span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={volume}
          onChange={(evenement) => definirVolume(Number(evenement.target.value))}
        />
        <span className="valeur-reglage">{Math.round(volume * 100)} %</span>
      </label>
    </>
  )
}

export function Reglages() {
  const champDeVision = useReglages((reglages) => reglages.champDeVision)
  const sensibilite = useReglages((reglages) => reglages.sensibilite)
  const tailleDuTexte = useReglages((reglages) => reglages.tailleDuTexte)
  const contrasteEleve = useReglages((reglages) => reglages.contrasteEleve)
  const reduireLesMouvements = useReglages((reglages) => reglages.reduireLesMouvements)

  const definirChampDeVision = useReglages((reglages) => reglages.definirChampDeVision)
  const definirSensibilite = useReglages((reglages) => reglages.definirSensibilite)
  const definirTailleDuTexte = useReglages((reglages) => reglages.definirTailleDuTexte)
  const definirContrasteEleve = useReglages((reglages) => reglages.definirContrasteEleve)
  const definirReduireLesMouvements = useReglages((reglages) => reglages.definirReduireLesMouvements)

  return (
    <div className="reglages">
      <p className="etiquette">Vue et souris</p>

      <label className="reglage">
        <span>Champ de vision</span>
        <input
          type="range"
          min={CHAMP_DE_VISION.minimum}
          max={CHAMP_DE_VISION.maximum}
          step={1}
          value={champDeVision}
          onChange={(evenement) => definirChampDeVision(Number(evenement.target.value))}
        />
        <span className="valeur-reglage">{champDeVision}°</span>
      </label>

      <label className="reglage">
        <span>Sensibilité de la souris</span>
        <input
          type="range"
          min={SENSIBILITE.minimum}
          max={SENSIBILITE.maximum}
          step={0.1}
          value={sensibilite}
          onChange={(evenement) => definirSensibilite(Number(evenement.target.value))}
        />
        <span className="valeur-reglage">× {sensibilite.toFixed(1)}</span>
      </label>

      <p className="etiquette">Accessibilité</p>
      <p className="reglages-gratuits">Ces réglages sont gratuits et le resteront.</p>

      <fieldset className="reglage-choix">
        <legend>Taille du texte</legend>
        {TAILLES_DU_TEXTE.map((taille) => (
          <label key={taille.valeur}>
            <input
              type="radio"
              name="taille-du-texte"
              value={taille.valeur}
              checked={tailleDuTexte === taille.valeur}
              onChange={() => definirTailleDuTexte(taille.valeur)}
            />
            {taille.libelle}
          </label>
        ))}
      </fieldset>

      <label className="reglage-case">
        <input
          type="checkbox"
          checked={contrasteEleve}
          onChange={(evenement) => definirContrasteEleve(evenement.target.checked)}
        />
        Contraste élevé
      </label>

      <label className="reglage-case">
        <input
          type="checkbox"
          checked={reduireLesMouvements}
          onChange={(evenement) => definirReduireLesMouvements(evenement.target.checked)}
        />
        Réduire les mouvements
      </label>

      <VolumeDeLAmbiance />
    </div>
  )
}
