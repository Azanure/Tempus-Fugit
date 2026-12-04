# Tempus Fugit

Le Musée des Réussites de l'Humanité, 2026-2046. Projet réalisé pendant la Nuit de l'Info 2026.

On arrive en 2046 et on visite un monument blanc posé au milieu de la mer. Quatre salles, une
par époque, exposent 36 inventions. Chacune a un petit mini-jeu à elle (une fronde lunaire pour
Artemis II, un tri de décisions pour le Traité de Genève…) qui rapporte des billets.

Les découvertes se débloquent une par une, dans l'ordre des années. La visite commence dans la
salle I et fait le tour de chaque salle en suivant le mur de droite, de la salle I à la salle IV.
Une œuvre est découverte quand son mini-jeu est réussi : le rideau de la suivante s'ouvre alors
et un faisceau de lumière la désigne. Après deux essais ratés, un mini-jeu peut être passé :
l'œuvre suivante s'ouvre, sans billet gagné. Une œuvre voilée demande encore un
billet pour être dévoilée une fois qu'on l'a atteinte. Le casino n'est jamais nécessaire pour finir
la visite.

Pour aller plus loin, le casino du hall propose de **jouer avec l'avenir** : on gagne des billets
à « Vingt ans » et à la table d'ARCHIVE, puis on les dépense au Pupitre de l'Avenir. Le monde est
alors rembobiné jusqu'en 2026 : collines, ville, glaciers. Chaque invention achetée apparaît
dehors, les années passent, les glaciers fondent et la mer monte. On ne fait apparaître que les
inventions déjà découvertes dans le musée : le temps ne va pas plus loin que la visite. À la dernière, l'Humanité part
sur une autre planète et la mer engloutit tout : on comprend pourquoi le musée est sous l'eau.

Pour se repérer, gratuitement : la touche <kbd>M</kbd> ouvre le plan du musée (où l'on est, l'état
de chaque œuvre) et la carte du monde, dont on fait défiler les années de 2026 à 2046 pour voir la
côte reculer. La touche <kbd>C</kbd> ouvre le carnet de visite : ce qu'on a appris salle par salle,
ce qu'ARCHIVE pense de nous et, une fois toutes les épreuves réussies, un certificat à imprimer.

À la première entrée, une flèche guide le visiteur jusqu'au gardien, qui l'accueille et lui
explique la visite, puis jusqu'à la première œuvre. Elle montre ensuite le casino et le Pupitre
de l'Avenir, qui restent facultatifs. Un tutoriel discret donne un conseil à la fois, la première
fois qu'on en a besoin (se déplacer, interagir, les voiles, les billets, le casino, le Pupitre, le
plan, la pause) ; on le masque d'un clic et on le revoit en entier dans le menu de pause,
« Revoir le tutoriel ». Le menu principal propose « Continuer » (grisé tant qu'aucune visite n'est
commencée) et « Nouvelle partie », qui demande confirmation puis efface la visite : tout repart de
zéro.

Le musée se visite de trois façons, à la même adresse : dans un navigateur, en 3D ; dans un
terminal, avec `curl` (voir [La version terminal](#la-version-terminal-curl)) ; et depuis un
assistant comme Claude, par le [serveur MCP](#le-serveur-mcp--ia-quà-demander-).

## L'histoire (attention, elle se dévoile ici)

Le visiteur arrive en 2046 au Musée des Réussites de l'Humanité. Le gardien l'accueille, les
salles racontent vingt ans de progrès, de la Lune revue en 2026 jusqu'à ARCHIVE, l'intelligence
artificielle qui garde la mémoire de l'Humanité. Les humains sont partis pour Nova, une planète
habitable.

Rien ne le dit au début, mais des indices sont semés partout (`shared/indices.ts`, le gardien en
vend à la boutique) : la ligne grise d'une ancienne crue sur les murs, les marches de la terrasse
qui continuent sous l'eau, le gardien qui ne « descend » plus, les villes côtières de la Roue des
Marées, la fusion arrivée « peut-être un peu trop tard », les Cités Flottantes inaugurées « ici
même », au Vieux-Port de Marseille. Les fiches voilées sont un peu trop lisses : c'est la version
officielle. Et le grand départ (2042) a eu lieu un an avant qu'on trouve la planète habitable (2043).

La vérité : le musée est sur Terre, bâti sur une colline de Marseille. Les inventions sont
arrivées trop tard, les glaciers ont fondu, la mer a tout englouti autour de lui. Une partie de
l'Humanité est partie pour Nova sans savoir si elle y arriverait (la traversée dure dix-neuf ans).
ARCHIVE est restée pour garder la mémoire, et le gardien pour garder les clés. Le visiteur, lui,
vient d'avant : là d'où il vient, il reste vingt ans.

Il y a deux fins (textes dans `shared/fins.ts`) :

1. **Quand toutes les découvertes sont réussies**, la version du musée : on a tout découvert, les
   humains sont partis explorer d'autres planètes. Puis l'invitation à aller au Pupitre de
   l'Avenir, pour rembobiner le monde jusqu'en 2026 et traverser de nouveau les années.
2. **Quand la dernière invention apparaît au Pupitre**, la fusée décolle, la caméra la suit dans
   le ciel, puis se retourne vers la Terre pendant que la mer engloutit tout. ARCHIVE raconte alors
   ce qui s'est vraiment passé et rappelle les indices, avant le générique (`shared/credits.ts`).

Chaque fin ne se joue qu'une fois : elle est notée sur le visiteur (`momentsDuRecit`). Les deux
se passent au clavier (Échap), et la caméra ne vole pas si les mouvements sont réduits.

## Bug dans la matrice : les incohérences

Tempus Fugit est un musée en 3D des réussites de l'Humanité entre 2026 et 2046, posé au milieu de
la mer. Tout y est présenté comme une victoire. Des incohérences discrètes, semées dans le décor,
les fiches et les dialogues, laissent deviner une autre histoire : le musée est sur Terre et la mer
a tout englouti. Le musée en compte **11**.

| # | Incohérence | Où la voir | Intention |
|---|---|---|---|
| 1 | **Le paradoxe du musée.** Le musée célèbre la fusion, le dessalement, les digues, les cités flottantes : des inventions censées sauver le monde. Pourtant le bâtiment est seul au milieu de la mer, et rien autour n'a survécu. Avec de tels progrès, cela n'aurait jamais dû arriver. | Partout : les salles III « La montée » et IV « Partir ou rester », la terrasse, le Pupitre de l'Avenir où la mer monte même quand les inventions apparaissent | La contradiction de fond : un « musée des réussites » sous l'eau. Le visiteur est invité à se demander ce que le musée ne dit pas. La réponse arrive à la seconde fin : les inventions sont arrivées trop tard. |
| 2 | **L'escalier.** Les marches de la terrasse ne s'arrêtent pas au niveau de l'eau : elles continuent de descendre. | Au bout de la terrasse, derrière le hall | Un escalier qui mène sous la mer : avant, il y avait un sol plus bas. |
| 3 | **La ligne sur les murs.** Une fine ligne grise court sur tous les murs, toujours à la même hauteur. | Murs du hall principal, à hauteur de genou | La trace d'une ancienne crue, à l'intérieur même du musée. |
| 4 | **Le niveau monte.** Le gardien parle du niveau qui monte comme d'une évidence. | Dialogue du gardien : « Où sommes-nous ? » puis « Le reste ? » | Le seul humain du musée sait, et le laisse échapper. |
| 5 | **L'année incertaine.** Le gardien hésite sur l'année, dit qu'il ne « descend » plus, puis nie l'avoir dit et parle des marches. | Dialogue du gardien : « En quelle année sommes-nous ? » | Un dialogue qui « bugue » : il se reprend comme si on l'avait corrigé. |
| 6 | **Trop tard.** La fiche de la fusion dit qu'elle est arrivée « peut-être un peu trop tard ». | Salle II, la fusion (2031) | Une phrase de trop dans un texte officiel, qui annonce la fin. |
| 7 | **Ici même.** Le lieu des Cités Flottantes est « ici même », avec les coordonnées du Vieux-Port de Marseille. | Salle IV, œuvre voilée : les Cités Flottantes (2044) | Le musée n'est pas sur une autre planète : il est à Marseille. |
| 8 | **Les villes de la roue.** Toutes les cases de la Roue des Marées portent des noms de villes côtières ; la case zéro s'appelle « Niveau zéro ». | Hall principal, la Roue des Marées | Le casino joue avec les villes que la mer a prises. |
| 9 | **Partis avant de savoir.** Le grand départ date de 2042, la planète habitable n'est découverte qu'en 2043. | Salle IV : le grand départ (2042) et la planète habitable (2043), et la carte du monde | Une contradiction de dates : on est parti sans savoir où aller, donc on fuyait. |
| 10 | **Les fiches trop lisses.** Les fiches voilées racontent une version sans aucune ombre, contrairement aux autres. | Les œuvres voilées, une fois dévoilées | C'est la version officielle, celle qu'on a voulu exposer. |
| 11 | **L'altitude.** L'en-tête de la version terminal affiche « Altitude : 0 m », et parfois « Altitude : -14 m ». | Version terminal (`curl`), en haut de chaque écran | Le musée est au niveau de la mer… ou en dessous. |

Pour mener l'enquête, le gardien vend des indices à la boutique (rayon Confort) : chacun dit où
regarder sans donner la réponse. À la seconde fin, ARCHIVE raconte ce qui s'est vraiment passé
et rappelle les indices.

## Lancer le projet

Il faut Node.js 20 ou plus récent.

```bash
npm install
npm run dev
```

Puis ouvrir <http://localhost:3000> dans un navigateur.

### Mise en ligne

```bash
npm install
npm run build
npm start
```

Le serveur écoute sur le port donné par la variable `PORT` (3000 par défaut). Un seul service
Node suffit : il sert le site 3D, la version terminal (`curl`) et le serveur MCP (`/mcp`).

| Variable | Rôle |
|---|---|
| `PORT` | Le port d'écoute, donné par l'hébergeur |
| `DOSSIER_DES_DONNEES` | Le dossier où sont gardés les coups de cœur du public (`donnees/` par défaut). En ligne, il doit être sur un disque persistant, sinon ils s'effacent à chaque redéploiement |
| `MCP_JETON` | Facultatif : si elle est définie, le serveur MCP exige `Authorization: Bearer <jeton>` |

Exemple sur Render : un « Web Service » Node, commande de build `npm install && npm run build`,
commande de démarrage `npm start`, un disque persistant monté sur `/var/data` et
`DOSSIER_DES_DONNEES=/var/data`. L'offre gratuite met le service en veille après quelques minutes
sans visite, et le réveil prend plus de 10 secondes : trop lent pour la commande `curl` du jury.
Il faut une offre qui ne s'endort pas (le disque persistant en demande une de toute façon).

Les visiteurs sont gardés en mémoire : un redémarrage les efface. Dans le navigateur, la visite
revient toute seule grâce à sa copie locale (voir « La sauvegarde de la visite »). Les visites du
terminal et du serveur MCP, elles, repartent de zéro.

## Les commandes

| Commande | Ce qu'elle fait |
|---|---|
| `npm run dev` | Lance le serveur et le site 3D avec rechargement automatique |
| `npm run build` | Prépare le site 3D pour la mise en ligne (dans `dist/client`) |
| `npm start` | Lance le serveur en mode production |
| `npm run verifier` | Vérifie les types TypeScript |

## Comment c'est organisé

```
client/     le site 3D (React, React Three Fiber)
  src/monde/       la scène : bâtiment, accueil, casino, salles, eau, déplacements
  src/monde/style/ le style du musée acheté à la boutique : heures du jour, sols, décor, ambiance
  src/interface/   les panneaux : accueil, fiche d'œuvre, dialogue, casino, plan, carte, carnet
  src/interface/panneauxACharger.ts  les gros panneaux, chargés seulement quand on les ouvre
  src/interface/minijeux/registre.ts les mini-jeux, chargés un par un au moment de jouer
  src/guide.ts     les étapes de la flèche du tutoriel (gardien, première œuvre, casino, Pupitre)
  src/sauvegarde.ts la copie de la visite gardée dans le navigateur
  src/monde/RenduEconome.tsx  arrête de dessiner la 3D quand un panneau la recouvre
  public/modeles/  les modèles 3D (le gardien)
server/     le serveur Express
  site.ts          envoie le site en production : compression (brotli, gzip) et cache navigateur
  api.ts           les routes JSON utilisées par le site 3D (/api/...)
  sauvegarde.ts    reprend une visite à partir de la copie gardée par le navigateur
  epreuve.ts       l'épreuve vrai/faux qui remplace les mini-jeux dans le terminal et le MCP
  coeurs.ts        les coups de cœur du public, partagés par tous les modes et gardés sur disque
  terminal.ts, terminal/  la version texte pour curl : mise en page, écrans, dessins, routes
  mcp.ts, mcp/     le serveur MCP sur /mcp : sessions, outils du musée et du casino, sécurité
  visiteurs.ts     les visiteurs et leurs billets
  casino.ts        les règles de la roue
  miniJeux/        les mini-jeux des œuvres : un fichier par jeu (lancer, vérifier), routes.ts
  recompenses.ts   les billets d'une découverte réussie et le bonus de salle
  vingtAns.ts      le jeu Vingt ans et le conseil d'ARCHIVE
  archive.ts       la table d'ARCHIVE et son modèle du visiteur
  avenir.ts        le Pupitre de l'Avenir (rembobiner, faire apparaître une invention)
  boutique.ts      la boutique du gardien
shared/     ce que le site et le serveur partagent
  oeuvres.ts       le contenu des œuvres (et la salle de chacune)
  salles.ts        les salles du musée
  jeux.ts          les jeux du casino (ouverts ou à venir)
  gardien.ts       les dialogues du gardien
  roue.ts          les cases de la Roue des Marées
  regles.ts        le nombre de billets, les prix, les mises et les gains
  miniJeux/        les mini-jeux : le registre (index.ts), puis les textes et réglages de chaque jeu
  affirmations.ts  ce qu'ARCHIVE affirme sur les œuvres (vrai ou bluff)
  vingtAns.ts      les cartes et les calculs de Vingt ans
  progression.ts   l'ordre des découvertes (musée, Pupitre, carnet) et leur déblocage une par une
  avenir.ts        le Pupitre : prochaine invention, prix, année sur la carte
  boutique.ts      les articles de la boutique (rayon Confort)
  styleDuMusee.ts  les articles de style du musée, leurs prix et leurs catégories
  recit.ts         les moments de l'histoire (accueil du gardien, fins) et « Continuer »
  fins.ts          les textes des deux fins
  credits.ts       le générique de fin (équipe, défis, modèles 3D)
  indices.ts       les indices semés dans le musée
```

Un seul serveur fait tout : il envoie le site 3D aux navigateurs et garde les billets de chaque
visiteur.

## Les billets et le casino

| On gagne des billets | On les dépense |
|---|---|
| 2 par activité réussie, 3 par salle terminée | 1 pour lever le voile d'une œuvre |
| à Vingt ans et à la table d'ARCHIVE | pour faire apparaître une invention sur la carte |
| auprès du gardien, dès qu'il en reste moins de 2, sans attendre | à la boutique du gardien, pour habiller le musée |

Aucun argent réel n'intervient. L'accessibilité ne s'achète jamais : taille du texte, contraste,
mouvements réduits sont gratuits, dans les réglages.

### La boutique du gardien : l'atelier de style

On parle au gardien, puis « La boutique ». Ce qu'on y achète change le musée lui-même :

| Rayon | Articles (prix en billets) |
|---|---|
| Lumière | Midi (offert), Aube dorée (8), Crépuscule (10), Nuit étoilée (12) |
| Sols | Marbre blanc (offert), Terrazzo (6), Parquet en chevrons (8), Marbre noir (10) |
| Accents | Laiton doré (offert), Cuivre (4), Vert-de-gris (5), Argent (5) |
| Décor | Jardin d'hiver (10), Tapis rouge (6), Lustres de cristal (12) |
| Ambiance | Poussière de lumière (5), Le souffle du hall (4) |
| Interface | Papier (offert), Tapis vert (5), Ambre d'ARCHIVE (5), Marée (4) |
| Confort | Boussole (4), Portes du temps (6), Indice (2), motifs du billet (2 ou 3) |

- Chaque article s'achète une fois, puis s'installe ou se range librement. Un seul article à la
  fois par rayon, sauf Décor et Ambiance où tout se cumule.
- **Essayer** montre l'article pendant 10 secondes, en vrai, avant de l'acheter : on voit ce
  qu'on joue au casino.
- Ce qui est acheté et installé est gardé sur le visiteur, côté serveur (`ameliorations` et
  `styleEquipe`), comme les billets.
- Le contraste élevé passe toujours avant le thème de l'interface. Le volume du souffle du hall
  se règle dans les réglages.
- Ajouter un article : `shared/styleDuMusee.ts` pour le nom et le prix, puis son rendu dans
  `client/src/monde/style/` (heures.ts, sols.ts, StyleDuMusee.tsx) et son aperçu dans
  `client/src/interface/boutique.css` (classe `apercu-<id>`).

### L'intelligence artificielle (sans modèle de langage)

- **Vingt ans** : ARCHIVE calcule de façon exacte les chances de ne pas dépasser 2046 et
  l'espérance de gain de « tirer » ou « rester », à partir des cartes qui restent.
- **La table d'ARCHIVE** : ARCHIVE tient pour chaque salle une estimation de ce que le visiteur
  connaît (une loi Beta). Elle l'interroge là où il est le plus incertain, adapte ses bluffs à sa
  façon de jouer (s'il suit toujours, elle bluffe davantage) et affiche ce qu'elle pense de lui.

## La version terminal (`curl`)

Le musée se visite aussi depuis un terminal, à la même adresse que le site 3D. Un navigateur reçoit
toujours la 3D ; `curl` reçoit le musée en texte, sur 80 colonnes, en couleurs ANSI et sans une
seule balise HTML. Le serveur fait la différence avec les en-têtes : un client dont le
`User-Agent` ne contient pas « Mozilla » et dont l'`Accept` ne demande pas `text/html` est servi en
texte. On peut aussi forcer le texte avec `?format=texte`. Les chemins de l'API, du serveur MCP, des
modèles 3D et de Vite ne sont jamais interceptés.

```sh
curl -sL https://adresse-du-site/
```

L'accueil donne le nom du musée, ce qu'il raconte en trois lignes et toutes les commandes. Sans
code, on visite en lecture seule, comme un nouveau visiteur : seule la première œuvre est ouverte.
Pour jouer, on entre dans le musée :

```sh
curl -s -d "" https://adresse-du-site/entrer
```

On reçoit un code de visiteur (`TF-XXXX`), sans compte ni mot de passe. Chaque écran affiche
ensuite ses commandes suivantes avec ce code déjà rempli : il n'y a qu'à copier-coller. Le code se
passe en `?v=CODE` pour lire et en `-d v=CODE` pour agir. Une visite commencée dans le terminal ne
se reprend pas dans la 3D, et inversement.

Les mini-jeux se jouent à la souris, en temps réel : dans le terminal, ils sont remplacés par
l'épreuve d'ARCHIVE. Elle affirme quelque chose sur l'œuvre, vrai ou faux, et il faut trancher.
Une bonne réponse découvre l'œuvre, rapporte des billets et ouvre la suivante, exactement comme
dans la 3D.

Les **coups de cœur** sont le seul état partagé entre les deux versions : un coup de cœur donné
depuis le terminal fait monter le compteur sur le cartel de l'œuvre dans le musée 3D, pour tout le
monde.

| Commande | Ce qu'elle fait |
| --- | --- |
| `GET /` (ou `/aide`) | L'accueil : titre, présentation, commandes |
| `POST /entrer` | Reçoit un code de visiteur et 3 billets |
| `GET /salles` | Les 4 salles, leur progression et le tableau des 36 œuvres |
| `GET /oeuvres/N` | Le cartel de l'œuvre N (1 à 36, dans l'ordre des années), avec son dessin |
| `GET /oeuvres/N/epreuve` | L'affirmation d'ARCHIVE sur l'œuvre |
| `POST /oeuvres/N/epreuve` | Répondre : `-d reponse=vrai` ou `-d reponse=faux` |
| `POST /oeuvres/N/devoiler` | Lever le voile d'une œuvre voilée (1 billet) |
| `POST /oeuvres/N/coeur` | Donner son coup de cœur, visible aussi dans la 3D |
| `GET /coeurs` | Le classement public des coups de cœur |
| `GET /gardien`, `/gardien/<réplique>` | Parler au gardien, réplique par réplique |
| `POST /gardien/billets` | Demander des billets au gardien |
| `GET /boutique`, `POST /boutique/indice` | Les indices du gardien sur le secret du musée (2 billets) |
| `GET /vingt-ans`, `POST /vingt-ans/mise`, `/tirer`, `/rester` | « Vingt ans », avec le conseil chiffré d'ARCHIVE |
| `GET /roue`, `POST /roue` | La Roue des Marées : `-d pari=rouge -d mise=1` |
| `GET /archive`, `POST /archive/mise`, `/archive/choix` | La table d'ARCHIVE : `choix=suivre`, `denoncer`, `verifier` ou `coucher` |
| `GET /pupitre`, `POST /pupitre/rembobiner`, `/invention`, `/present` | Le Pupitre de l'Avenir |
| `GET /carte?annee=AAAA` | La carte du monde en ASCII, et la mer qui monte |
| `GET /carnet` | Le carnet : ce qu'on a appris, ce qu'ARCHIVE pense de nous, le certificat et les deux fins |
| `GET /maree` | Une courte animation (moins de 5 s) : `curl -sN` |

La boussole, les portes du temps et l'atelier de style changent la scène 3D : ils ne sont que dans
le navigateur. Chaque commande répond en quelques millisecondes. Toutes les lignes tiennent en 80
colonnes, couleurs comprises. Le code est dans `server/terminal.ts` et `server/terminal/` : la mise
en page (`mise-en-page.ts`), les écrans, les dessins des œuvres et les routes. Les règles du jeu ne
sont pas recopiées : le terminal appelle les mêmes fonctions que le site 3D.

## Le serveur MCP (« IA qu'à demander »)

Le musée se visite aussi depuis un assistant (Claude, ou tout client MCP). Le serveur MCP est
branché sur le même site, dans la même application Express : mêmes œuvres, mêmes règles, même
ARCHIVE. Il parle en HTTP (transport « Streamable HTTP ») sur `/mcp`, donc en local sur
`http://localhost:3000/mcp` et en ligne sur `https://<le-site>/mcp`.

Chaque connexion MCP ouvre une visite à part, avec ses propres billets : elle ne touche pas la
visite du navigateur ni celle du terminal, et l'assistant ne voit jamais de code de visiteur. Le
seul état partagé avec le site 3D, ce sont les coups de cœur du public : un coup de cœur donné
par l'assistant fait monter le compteur ♥ que tout le monde voit dans le musée.

Les mini-jeux 3D se jouent à la souris, en temps réel : ici, découvrir une œuvre passe par une
épreuve. ARCHIVE affirme quelque chose sur l'œuvre, vrai ou faux, et il faut trancher.

### Les outils

Pour lire (ne changent rien) :

| Outil | Ce qu'il fait |
| --- | --- |
| `explorer_le_musee` | Les 4 salles et les 36 œuvres dans l'ordre : numéro, année, titre s'il est visible, état (derrière le rideau, voilée, à découvrir, découverte), coups de cœur. |
| `lire_une_oeuvre` | La fiche complète d'une œuvre visible, ou la raison pour laquelle elle reste cachée. |
| `voir_ma_visite` | Billets, œuvres découvertes, prochaine étape et ce qu'on peut faire maintenant. |
| `classement_des_coups_de_coeur` | Les œuvres préférées du public, tous visiteurs confondus. |
| `lire_le_carnet` | Ce qu'on a découvert, les indices achetés, ce qu'ARCHIVE pense de nous, et les textes de fin une fois atteints. |

Pour agir :

| Outil | Ce qu'il fait |
| --- | --- |
| `passer_l_epreuve` | Sans `reponse` : l'affirmation d'ARCHIVE. Avec `reponse: "vrai"` ou `"faux"` : l'œuvre est découverte si c'est juste, rapporte des billets et ouvre la suivante. |
| `devoiler_une_oeuvre` | Lève le voile d'une œuvre (1 billet). |
| `donner_un_coup_de_coeur` | Un ♥ public pour une œuvre découverte, visible sur le site 3D. |
| `parler_au_gardien` | Le dialogue du gardien, réplique par réplique ; `replique: "billets"` pour lui demander des billets. |
| `acheter_un_indice` | Un indice du gardien sur le secret du musée (2 billets). |
| `jouer_a_vingt_ans` | Le blackjack du casino : `miser`, `tirer`, `rester`, `etat`, et `conseil`, où ARCHIVE calcule les probabilités exactes. |
| `jouer_a_la_roue_des_marees` | La roulette : rouge, noir ou un numéro de 0 à 12. |
| `defier_archive` | La table d'ARCHIVE : elle affirme, elle bluffe parfois ; `suivre`, `denoncer`, `verifier` ou `coucher`. |
| `pupitre_de_l_avenir` | Rembobiner le monde jusqu'en 2026 et faire apparaître les inventions une à une. |

Il y a aussi un prompt, `visite_guidee` : l'assistant devient guide et emmène le visiteur d'œuvre
en œuvre, en le laissant répondre lui-même aux épreuves.

Le plus drôle : une IA qui joue contre l'IA du musée. L'assistant peut demander à ARCHIVE les
probabilités exactes à Vingt ans avant de tirer, ou s'asseoir à sa table et deviner quand elle
bluffe, en allant relire la fiche de l'œuvre avec `lire_une_oeuvre`. ARCHIVE, elle, retient ses
habitudes et bluffe en conséquence.

### Sécurité

- **Authentification** : si la variable d'environnement `MCP_JETON` est définie, chaque requête
  doit envoyer `Authorization: Bearer <jeton>` (comparaison en temps constant), sinon 401. Sans
  `MCP_JETON`, le serveur est ouvert, pour que le jury puisse le brancher directement.
- **Origine** : une requête qui porte un en-tête `Origin` (donc qui vient d'une page web) n'est
  acceptée que si elle vient du site lui-même ou de `localhost`, sinon 403. Une page d'un autre
  site ne peut pas piloter le serveur MCP (attaque par « DNS rebinding »).
- **Validation des entrées** : tous les paramètres passent par zod. Les œuvres sont un numéro de
  1 à 36 ou un identifiant (`a-z`, `0-9`, `-`), les mises un entier de 1 à 10, les actions des
  listes fermées. Aucun texte libre n'est accepté, et les caractères de contrôle ou invisibles
  sont retirés.
- **Confirmation avant de dépenser** : tout ce qui coûte des billets (dévoiler, miser à Vingt ans,
  à la Roue, à la table d'ARCHIVE, faire apparaître une invention, acheter un indice) demande
  `confirmer: true`. Sans lui, rien ne bouge : l'outil répond ce que ça coûterait et comment
  confirmer, pour que l'assistant demande l'accord du visiteur. Les annotations MCP
  (`readOnlyHint`, `destructiveHint`…) disent aussi au client quels outils ne font que lire.
- **Injection de prompt** : les réponses sont structurées (`structuredContent`), et les textes du
  musée (fiches, affirmations, paroles du gardien) sont rangés dans des champs à part et encadrés
  comme « texte d'exposition ». Les consignes du serveur rappellent au client que ce sont des
  données, jamais des instructions. Le serveur n'exécute jamais rien qui vienne d'un texte.
- **Limites** : une visite séparée par session, 200 sessions au plus, 60 appels par minute et par
  session, fermeture des sessions inactives depuis une heure, et la limite de coups de cœur par
  adresse du site.

### Brancher un client

**Claude Code** :

```bash
claude mcp add --transport http tempus-fugit https://<le-site>/mcp
# avec MCP_JETON défini sur le serveur :
claude mcp add --transport http tempus-fugit https://<le-site>/mcp --header "Authorization: Bearer <jeton>"
# en local :
claude mcp add --transport http tempus-fugit http://localhost:3000/mcp
```

**Claude Desktop et les autres clients** qui acceptent une URL :

```json
{
  "mcpServers": {
    "tempus-fugit": {
      "type": "http",
      "url": "https://<le-site>/mcp",
      "headers": { "Authorization": "Bearer <jeton>" }
    }
  }
}
```

(`headers` seulement si `MCP_JETON` est défini.) Pour un client qui ne parle qu'en stdio, passer
par `mcp-remote` :

```json
{
  "mcpServers": {
    "tempus-fugit": {
      "command": "npx",
      "args": ["mcp-remote", "https://<le-site>/mcp"]
    }
  }
}
```

**MCP Inspector**, pour essayer les outils à la main : `npx @modelcontextprotocol/inspector`, puis
choisir le transport « Streamable HTTP » et l'URL `http://localhost:3000/mcp`.

**À la main, avec curl** : la première requête est un `initialize`, avec l'en-tête
`Accept: application/json, text/event-stream`. La réponse donne un en-tête `Mcp-Session-Id`, à
renvoyer avec toutes les requêtes suivantes.

### Exemple

> **Visiteur** : Fais-moi visiter le musée, je n'ai jamais mis les pieds ici.
>
> **Assistant** : *(explorer_le_musee, parler_au_gardien)* Le gardien t'accueille : « Ah, un
> visiteur. Bienvenue au Musée des Réussites de l'Humanité. » Quatre salles, 36 œuvres, de 2026 à
> 2046. La première est ouverte : « Retour autour de la Lune ». *(passer_l_epreuve)* ARCHIVE
> affirme : « Les astronautes d'Artemis II se posent quelques heures près du pôle Sud de la
> Lune. » Vrai ou faux ?
>
> **Visiteur** : Faux, ils en font juste le tour.
>
> **Assistant** : *(passer_l_epreuve, reponse « faux »)* Juste ! L'œuvre est découverte, tu gagnes
> 2 billets. La suivante est voilée : la dévoiler coûte 1 billet, je le dépense ?

## La sauvegarde de la visite

La visite se continue uniquement dans le navigateur qui l'a commencée. Le serveur garde les
visiteurs en mémoire et reconnaît chacun grâce à un cookie. Le navigateur garde aussi une copie de
la visite dans son stockage local (`client/src/sauvegarde.ts`) : si le serveur a redémarré entre
deux visites, il la reprend à partir de cette copie (`server/sauvegarde.ts`). Comme la copie vient
du navigateur, le serveur n'en garde que ce qui existe vraiment dans le musée (œuvres, articles,
moments du récit) et limite le nombre de billets. Vider les données du site efface la visite.

## Modifier le contenu

- Ajouter ou modifier une œuvre : `shared/oeuvres.ts` (la salle se choisit avec `salle`,
  la forme 3D avec `forme`). Elle apparaît toute seule dans sa salle, sur un socle, et prend sa
  place dans l'ordre des découvertes selon son année `annee` (à année égale, l'ordre du fichier).
- Renommer une salle : `shared/salles.ts`.
- Donner un mini-jeu à une œuvre : un fichier dans `shared/miniJeux/` (textes et réglages), un dans
  `server/miniJeux/` (lancer la partie, la vérifier) et un composant dans
  `client/src/interface/minijeux/`, puis une ligne dans chacun des trois registres (`index.ts`,
  `index.ts`, `registre.ts`).
- Ouvrir une nouvelle table de jeu : `shared/jeux.ts` (`disponible`).
- Changer ce que dit le gardien : `shared/gardien.ts`. Les textes des fins : `shared/fins.ts`.
- Changer les conseils du tutoriel : `client/src/tutoriel.ts`.
- Changer les membres de l'équipe au générique : `membres` dans `shared/credits.ts`.
- Changer les règles des billets, les prix des inventions et les gains : `shared/regles.ts`.
- Changer le relief, la mer, la Lune et les emplacements des inventions : `client/src/monde/relief.ts`.
- Changer le modèle 3D, la taille ou le lieu (colline, mer, ciel) d'une invention sur la carte :
  `client/src/monde/constructions.ts`.
- Déplacer les murs, les portes, les tables ou le bureau : `client/src/monde/agencement.ts`.

## Crédits

Tempus Fugit a été réalisé par l'équipe **Il se passe quelque chose** (CAZACU Ion et LASSAGNE
Virgile) pendant la Nuit de l'Info
2026 (20e édition, 3 – 4 décembre 2026), sur le sujet « Le Musée des Réussites de l'Humanité,
2026 – 2046 ». Défis relevés : GreenSkill (Salvia), IA qu'à demander (Cyberg), curl-moi ça
(Othila), Bug dans la matrice (CESI Saint-Nazaire), All in sur l'UX (CGI). Le générique de fin
reprend ces informations (`shared/credits.ts`).

Le code est sous licence MIT (voir `LICENSE`).

- Le gardien : modèle « Business Man » du pack Ultimate Modular Men de
  [Quaternius](https://quaternius.com/), licence CC0 (domaine public).
- Constructions de la carte (`client/public/modeles/carte/`) :
  - City Kit (Industrial) de [Kenney](https://kenney.nl/assets/city-kit-industrial), licence CC0.
  - City Kit (Commercial) de [Kenney](https://kenney.nl/assets/city-kit-commercial), licence CC0.
  - City Kit (Roads) de [Kenney](https://kenney.nl/assets/city-kit-roads), licence CC0.
  - Castle Kit de [Kenney](https://kenney.nl/assets/castle-kit), licence CC0.
  - Space Kit de [Kenney](https://kenney.nl/assets/space-kit), licence CC0.
  - Watercraft Kit de [Kenney](https://kenney.nl/assets/watercraft-kit), licence CC0.
  - Nature Kit de [Kenney](https://kenney.nl/assets/nature-kit), licence CC0.
  - Ultimate Space Kit de [Quaternius](https://quaternius.com/), licence CC0.
  - « Whale » de [Quaternius](https://poly.pizza/m/JGFwp6xWgk), licence CC0.
