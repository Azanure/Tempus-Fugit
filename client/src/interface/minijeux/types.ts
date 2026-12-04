// Ce que le cadre (MiniJeu.tsx) donne au composant de chaque jeu.
export type PropsDuMiniJeu<Donnees> = {
  // Envoyées par le serveur au début de la partie (shared/miniJeux/<jeu>.ts).
  donnees: Donnees
  // Le visiteur a quitté la visite ou l'onglet : le temps doit s'arrêter.
  enPause: boolean
  // Lu par les lecteurs d'écran : un essai réussi, une erreur, le score…
  annoncer: (message: string) => void
  // Pour un jeu qui interroge le serveur pendant la partie (POST .../coups).
  jouerUnCoup: <Reponse>(coup: unknown) => Promise<Reponse>
  // À appeler une seule fois, quand la partie est finie : le serveur la vérifie.
  terminer: (reponse: unknown) => void
}
