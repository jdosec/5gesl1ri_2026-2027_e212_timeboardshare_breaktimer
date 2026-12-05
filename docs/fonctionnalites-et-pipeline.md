# Screen Timer — Fonctionnalités et pipeline CI/CD

Ce document a deux parties :

- **Partie A — Fonctionnalités** : ce que fait l'application, du point de vue de l'utilisateur (pas de code).
- **Partie B — Pipeline CI/CD** : comment GitLab teste, construit et publie le site à chaque `git push`
  (expliqué avec le code, ligne par ligne).

---

# Partie A — Fonctionnalités

## A1. L'écran affiché

L'écran est divisé en deux parties : la **bannière** en haut (logo, titre, compte à rebours, heures) et le **texte**
(consignes et FAQ) qui prend **tout le reste** de l'écran. Il occupe toujours exactement la hauteur de la fenêtre :
rien ne sort de l'écran, même en plein écran avec beaucoup de texte.

### Bannière (en haut)

De gauche à droite : logo et titre, **compte à rebours** (au milieu), puis les cases d'heures.

| Élément | Rôle |
|---|---|
| **Logo** | Logo HE²B ESI par défaut. Peut être remplacé par le logo d'un autre département (voir A6) ou caché. |
| **Mnémonique** | Code du cours, ex. `RES5`, écrit en couleur au-dessus du titre. |
| **Titre** | Nom de l'épreuve, ex. « Examen de réseaux ». Trop long → 2 lignes maximum puis « … ». |
| **Heure** | Heure actuelle de l'ordinateur (avec les secondes si l'option est activée). |
| **Début** | Heure de début de l'épreuve. |
| **Fin** | Heure de fin de l'épreuve. |
| **Sortie dès** | Heure à partir de laquelle les étudiants peuvent partir. Devient **verte** quand elle est atteinte. Cachée s'il n'y a pas d'heure de sortie. |

Chaque élément peut être caché individuellement (case à cocher dans le panneau, ou paramètre `hide`).

### Compte à rebours (au milieu de la bannière)

Le chiffre change selon le moment :

| Moment | Texte au-dessus | Chiffre | Message |
|---|---|---|---|
| Avant le début | « L'épreuve commence dans » | temps avant le début (couleur principale) | (l'heure de début est dans sa case) |
| Pendant | « Temps restant » | temps restant, ex. `1:25` | (l'heure de sortie est dans la case « Sortie dès ») |
| Pendant, après l'heure de sortie | « Temps restant » | temps restant | **« Vous êtes libre de partir ! »** dans une **bande verte** sur toute la largeur, juste sous la bannière ; la case « Sortie dès » devient verte |
| 15 dernières minutes | | chiffre en **orange** | |
| 5 dernières minutes | | chiffre en **rouge** | |
| Fini | | « **Épreuve terminée !** » en rouge | |

- Le temps restant est arrondi à la minute **supérieure** : s'il reste 40 secondes, on affiche `0:01`, jamais `0:00` trop tôt.
- Par défaut, l'heure de sortie est **30 minutes après le début** (`+30`). On peut mettre une autre durée (`+45`),
  une heure fixe (`09:15`) ou rien du tout (pas de message de sortie).
- Les deux messages (« Vous êtes libre de partir ! » et « Épreuve terminée ! ») et les seuils orange/rouge (15 et 5 min)
  sont modifiables.
- Une épreuve qui passe minuit (23:00 → 01:00) est gérée correctement.

### Consignes et FAQ (sous la bannière, toute la place restante)

- **Consignes** : le texte des consignes, mis en forme (gras, couleurs, tailles, listes… voir A5).
- **Consignes ET FAQ par pages, sur 2 colonnes** : si tout le texte tient dans la carte avec une taille bien lisible,
  il est sur **une seule page**. Sinon il est découpé en **pages remplies** (on ne coupe jamais une puce ou une
  question en deux, et un titre n'est jamais seul en bas d'une page). Quand une carte prend toute la largeur, le texte
  est sur **2 colonnes** (réglable : 1 ou 2). Le titre indique « **page 2/3** » et des points en bas montrent la page affichée.
- **Secondes par page** : chaque page de consignes reste affichée **20 secondes**, chaque page de FAQ **20 secondes**
  (les deux réglables dans *Affichage Consignes / FAQ*).
- **⏸ Pause / ▶ Lecture** : bouton en bas à droite, touche **P** ou **espace**. Plus rien ne défile : l'écran reste sur
  la page affichée (pratique pendant une explication). « en pause » est écrit à côté du titre. Boutons **‹ ›**
  (flèches **←** **→**, ou clic sur une carte) pour changer de page à la main, même en pause.
- **Pas de retour forcé au début** : changer un réglage (ou une mise à jour du pad) ne ramène plus aux consignes ;
  l'écran reste sur la page affichée.
- **Nouvelle question** : quand une question est **ajoutée** (dans le pad ou le panneau), la FAQ s'affiche tout de suite
  sur la page qui contient cette question (sauf en pause), et la question est écrite **en rouge** avec une étiquette
  **NOUVEAU** pendant **60 secondes** (réglable en secondes, 0 = jamais). Pendant que les consignes sont affichées,
  « ● Nouvelle question dans la FAQ » apparaît à côté du titre « Consignes ». Les questions déjà présentes à
  l'ouverture de la page ne sont pas marquées, et un F5 ne les fait pas redevenir « nouvelles ».
- **Deux façons de les afficher** (section « Affichage Consignes / FAQ ») :
  - **Alterner en plein écran** (par défaut) : toutes les pages des consignes, puis toutes les pages de la FAQ,
    chacune en pleine largeur, et ainsi de suite.
  - **Côte à côte** : consignes à gauche (60 %), FAQ à droite (40 %) ; chaque carte fait défiler ses propres pages.
- S'il n'y a ni consignes ni FAQ, le compte à rebours s'agrandit et prend tout l'écran (pratique pour une pause).

## A2. Taille automatique, plein écran et écrans différents

- **Taille du texte automatique** : la page calcule la plus grande taille de texte possible pour que **tout** le texte
  des consignes (et de la FAQ) tienne dans sa zone. Peu de texte → texte très grand ; beaucoup de texte → texte plus petit,
  mais jamais coupé.
- **Mode compact automatique** : s'il y a vraiment beaucoup de texte, la bannière (et le compte à rebours) rétrécit
  un peu pour laisser plus de place au texte. Les heures restent toujours visibles.
- **Responsive** : tout s'adapte à la taille de l'écran (projecteur 16:9, vieux projecteur 4:3, écran ultra-large,
  ordinateur portable). Sur **GSM**, la page passe en une colonne et défile normalement.
- **Plein écran** : touche **F**, double-clic sur l'écran, ou bouton ⛶.
- **Zoom du texte** : boutons **A− / A+** ou touches **−** / **+** (et **0** pour revenir à la taille automatique).
  Au-delà de 100 %, une barre de défilement apparaît si le texte dépasse.
- **Zoom général** (panneau → Affichage) : agrandit ou réduit tout l'écran.

## A3. Mode pause

Mode prévu pour les pauses entre deux heures de cours (`mode=pause`, ou « Pause » dans le panneau). Il change
les valeurs par défaut :

- titre « Pause », durée **15 minutes**, **secondes affichées** ;
- orange à 2 minutes de la fin, rouge à 1 minute ;
- pas de message « libre de partir » ;
- message de fin : « Fin de la pause, on reprend ! » ;
- texte « Reprise dans » au-dessus du compte à rebours, et « Reprise à 10:45 » à côté.

Bouton **▶ Commencer maintenant** : la pause démarre tout de suite et dure 15 minutes à partir de maintenant.

## A4. Le panneau de configuration

S'ouvre avec la touche **C** ou le bouton **⚙ Configurer** (en bas à droite, visible quand on bouge la souris).
Sur un grand écran, l'affichage se pousse à gauche : on voit **en direct** le résultat de chaque changement.

| Section | Contenu |
|---|---|
| **Horaire** | Mode (examen / pause), début, fin, durée (utilisée s'il n'y a pas d'heure de fin), sortie autorisée, afficher les secondes. Boutons **▶ Commencer maintenant**, **Fin +5 min**, **Fin −5 min**. |
| **Bannière** | Mnémonique, titre, logo, éléments affichés (cases à cocher : logo, mnémonique, titre, heure, début, fin, sortie, consignes, FAQ). |
| **Consignes** | Le texte, avec la barre de mise en forme (A5). |
| **FAQ rotative** | Les questions/réponses, la durée de l'étiquette « NOUVEAU » (60 s). |
| **Affichage Consignes / FAQ** | Alterner en plein écran ou côte à côte ; 1 ou 2 colonnes ; secondes par page des consignes (20 s) et de la FAQ (20 s) ; boutons ‹ ⏸ ›. |
| **Messages** | Message de sortie, message de fin, seuils orange et rouge. |
| **Affichage** | Thème clair / sombre / automatique, couleur principale, zoom général, zoom du texte. |
| **Configuration partagée** | Lien d'un fichier partagé et/ou d'un pad, fréquence de relecture, bouton « Relire maintenant », état de la lecture (A8). |
| **Partager** | Lien à envoyer aux surveillants, bouton « Copier au format JSON » (A7). |

Si on n'indique pas d'heure de début, c'est l'heure d'ouverture de la page qui est utilisée.
Elle est gardée pendant que l'onglet reste ouvert : rafraîchir la page (F5) ne remet pas le chrono à zéro.

## A5. Mise en forme du texte (consignes et FAQ)

On sélectionne du texte puis on clique sur un bouton de la barre d'outils. Ça marche aussi sur du texte déjà écrit.
Recliquer sur le même bouton enlève la mise en forme.

| Bouton | Effet | Ce qui est écrit dans le texte |
|---|---|---|
| **G** (Ctrl+B) | gras | `**texte**` |
| *I* (Ctrl+I) | italique | `*texte*` |
| S (Ctrl+U) | souligné | `__texte__` |
| B | barré | `~~texte~~` |
| Sur | surligné | `==texte==` |
| ● ● ● ● ● | rouge, orange, vert, bleu, violet | `{rouge\|texte}` |
| 🎨 | n'importe quelle couleur | `{#0a7f3f\|texte}` |
| **Taille ▾** | taille comme dans Word : 8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48, 72 | `{16\|texte}` |
| T | titre | `# Titre` |
| • | liste à puces | `- élément` |
| 1. | liste numérotée | `1. élément` |
| ❝ | encadré important | `> texte` |
| ⌫ | enlève la mise en forme de la sélection | |

- **Taille** : **12 = taille normale**. Comme le texte s'adapte automatiquement à l'écran, la taille est relative :
  24 = deux fois plus grand que le reste, 9 = un peu plus petit. Choisir 12 sur un texte agrandi lui rend sa taille normale.
- Les styles se combinent : `{20|{rouge|**Calculatrices interdites**}}`.
- **FAQ** : une question par ligne commençant par `?`, la réponse sur les lignes en dessous. Une ligne qui ne
  commence pas par `?` fait partie de la réponse précédente.
- **Sécurité** : le texte vient d'un lien que n'importe qui peut fabriquer. Le HTML est donc toujours désactivé
  (impossible d'injecter un `<script>`), et les liens n'acceptent que `http(s)://` et `mailto:`.

## A6. Logo

Dans **Bannière → Logo** :

- **Logo ESI** : le logo par défaut.
- **Aucun** : pas de logo.
- **Lien d'une image** : on colle le lien d'une image en ligne (site du département, Dropbox, Google Drive…).
  Les liens de partage Dropbox / Drive sont convertis automatiquement en lien direct vers l'image. Ce logo est mis dans
  le lien partagé : tous les locaux le voient.
- **Importer PNG / JPG** (ou glisser une image sur l'aperçu) : l'image est prise sur l'ordinateur. Elle est réduite
  automatiquement et gardée **sur cet ordinateur seulement** : elle n'est pas mise dans le lien partagé (trop lourde).
  Pour les autres locaux, il faut utiliser un lien d'image.

Si l'image ne peut pas être affichée (lien privé, pas une image), un message l'indique sous le champ.

## A7. Partager l'affichage : le lien

**Tous les paramètres peuvent être mis dans l'adresse (GET)** : `…/index.html?mnemo=RES5&title=Examen&end=11:30`.
La liste complète est dans [parametres-url.md](parametres-url.md).

- **Copier le lien** (section Partager, ou bouton 🔗) : fabrique l'adresse avec tous les réglages actuels. Elle ne contient
  que ce qui est différent des valeurs par défaut, pour rester la plus courte possible. L'enseignant l'envoie aux
  surveillants : tout le monde a **le même affichage**.
- **Inclure mes modifications locales dans le lien** (coché par défaut) : met aussi dans le lien ce qu'on a changé dans
  son propre panneau. Décoché : on transfère le lien tel qu'on l'a reçu.
- **Copier au format JSON** : copie tous les réglages au format JSON, prêt à être collé dans le pad ou le fichier
  partagé (A8). On prépare tout dans le panneau avec la barre de mise en forme, on copie, on colle : pas besoin d'écrire
  le JSON à la main.
- Si la page est ouverte depuis un fichier sur le disque (`file:///C:/…`), un avertissement rappelle que ce lien ne
  marche que sur cet ordinateur : pour partager, il faut la version en ligne (GitLab Pages).

## A8. Configuration partagée : fichier et pad (synchronisation)

But : l'enseignant modifie les consignes ou la FAQ **pendant l'examen**, et **tous les écrans** se mettent à jour,
sans renvoyer de lien.

Deux sources, utilisables seules ou ensemble :

| Source | Quoi | Exemple |
|---|---|---|
| **Fichier partagé** (`config`) | N'importe quel lien de partage d'un fichier `.json` : Dropbox, Google Drive, Google Docs, OneDrive / SharePoint, GitHub, Gist, GitLab, Nextcloud, Pastebin, ou un lien direct. La page reconnaît le service et convertit le lien pour lire le contenu brut. Le service reconnu et l'adresse réellement lue sont affichés sous le champ. | `https://www.dropbox.com/scl/fi/…/exam.json?dl=0` |
| **Framapad / Etherpad** (`pad`) | Un pad de texte collaboratif. On peut coller l'adresse telle qu'elle est dans la barre du navigateur (même avec `?lang=fr`). | `https://hebdo.framapad.org/p/exam-res5` |

- **Contenu en JSON** :
  ```json
  {
    "title": "Examen de réseaux",
    "end": "11:30",
    "consignes": ["- **Éteignez** vos GSM", "- Calculatrices {rouge|interdites}"],
    "faq": [
      { "question": "Puis-je aller aux toilettes ?", "reponse": "Oui, accompagné d'un surveillant." }
    ]
  }
  ```
  On peut ne mettre que ce qu'on veut changer : `{ "faq": [ … ] }` ne change que la FAQ.
- **JSON tolérant** : une virgule en trop, des guillemets “ ”, un retour à la ligne dans un texte ou une ligne
  `// commentaire` sont acceptés. Si le JSON est vraiment faux, le panneau affiche « **JSON invalide (ligne 5)** ».
- **Synchronisation** : la page relit le fichier et le pad toutes les **60 secondes** (réglable ; 0 = jamais).
- **Les modifications du pad s'imposent** : une valeur que l'enseignant **change** dans le pad remplace la valeur
  modifiée sur un PC (« forcer les modifications »), sauf pour une partie mise sur **OFF** (ex. horaire d'un local en retard).
  Un texte copié dans le pad puis relu n'est plus considéré comme « différent » à cause d'une ligne vide ou d'un espace.
- **Guide JSON pour débutants** : ⚙ → *Configuration partagée* → **📘 Comment écrire le JSON ?** : les règles, toutes
  les clés avec un exemple, un modèle à copier et un bouton **Vérifier mon JSON**. Voir aussi `docs/format-json.md`.
  Les erreurs fréquentes (guillemets “ ”, virgule oubliée ou en trop) sont corrigées automatiquement ; sinon le message
  donne le numéro **et le contenu** de la ligne fautive.
  Bouton « Relire maintenant » pour forcer.
- **État visible** : un point de couleur à côté des boutons (vert = OK, orange = en cours, rouge = erreur) et une ligne
  d'état sous chaque champ (« Synchronisé à 10:42:05 — 3 paramètre(s) lu(s) : title, consignes, faq »). Les messages
  d'erreur expliquent la cause : lien introuvable (404), accès refusé, document Word/PDF au lieu d'un fichier texte,
  page web au lieu du contenu, service qui refuse la lecture.
- **Hors ligne** : la dernière version reçue est gardée dans le navigateur. Si Internet coupe, l'écran continue de
  l'afficher.
- **Priorité** si plusieurs sources donnent le même paramètre (la dernière gagne) :

  ```
  valeurs par défaut  <  fichier partagé  <  pad  <  paramètres du lien  <  modifications locales
  ```

## A9. Modifications locales (local override)

Chaque surveillant peut ajuster l'affichage **sur son ordinateur uniquement**, sans toucher au lien des autres.
Exemple : son local a commencé 10 minutes en retard, il change l'heure de début.

- Les modifications sont enregistrées dans le navigateur (elles restent après un F5), **séparément pour chaque lien** :
  deux examens différents ne se mélangent pas.
- Un **point orange** à côté d'un champ indique une valeur modifiée localement ; le bouton **↺** la remet comme dans
  le lien / le pad.
- Si une modification locale « cache » une valeur venant du pad ou du fichier, un **avertissement orange** en haut du
  panneau le signale (sinon on ne comprend pas pourquoi le pad ne met plus à jour ce champ).
  Le bouton **↺ Suivre le pad partout** retire d'un coup ces modifications locales : le pad reprend la main
  (l'adresse du pad, elle, est gardée).
- Une modification locale **identique** à ce que contient le pad est retirée automatiquement. Exemple : on règle tout
  dans le panneau, « Copier au format JSON », on colle dans le pad → dès que le pad est lu, c'est lui qui commande.
- **Annuler toutes mes modifications locales** remet tout comme dans le lien.
- Un autre onglet ouvert sur le même ordinateur et le même lien suit les mêmes modifications.

### Mises à jour ON / OFF par partie

Dans **Configuration partagée → Recevoir les mises à jour du lien / pad pour** (et dans la section Horaire), une case
par partie : **Horaire** (mode, début, fin, durée, sortie), **Bannière** (titre, mnémonique, logo, éléments affichés),
**Consignes**, **FAQ**, **Affichage** (thème, couleur, zooms, alternance, messages…).

- **Coché (ON, par défaut)** : cette partie suit le pad / le lien.
- **Décoché (OFF)** : cet ordinateur **fige** ses valeurs actuelles pour cette partie. Si un autre enseignant change
  cette partie dans le pad, rien ne change sur cet écran.
- Exemple : votre local a commencé 15 minutes en retard. Décochez **Horaire**, réglez votre heure de début : si un
  collègue modifie l'heure dans le pad pour son local, votre écran garde la vôtre. Les consignes et la FAQ continuent,
  elles, d'arriver du pad.
- Recocher la case remet la partie sur les valeurs du pad. Le choix ON/OFF est gardé dans le navigateur (F5 compris).

## A10. Autres fonctionnalités

- **Boutons discrets** : les boutons (A−, A+, plein écran, partager, configurer, aide) n'apparaissent que quand on bouge
  la souris, puis disparaissent avec le curseur après 2,5 secondes : écran propre pendant l'examen.
- **Raccourcis clavier** : **F** plein écran · **C** configuration · **+ / − / 0** zoom du texte · **P** / **espace** pause / lecture ·
  **→** / **N** page suivante · **←** page précédente · **H** aide · **Échap** fermer.
- **Aide** (bouton **?** ou touche **H**) : raccourcis et syntaxe de mise en forme.
- **Anti-veille** : la page demande au navigateur d'empêcher l'écran de se mettre en veille pendant qu'elle est affichée
  (si le navigateur le permet).
- **Thème sombre** et couleur principale personnalisable.
- **Version portable** `screen-timer.html` : un seul fichier contenant tout (HTML, CSS, JavaScript, logo).
  On le met sur une clé USB et on l'ouvre d'un double-clic, même sans Internet.
- **Compatibilité ExamHours** : les anciens noms de paramètres (`endTime`, `leaveTime`, `manualScale`) sont acceptés.
- **Données** : rien n'est envoyé à un serveur. Le navigateur garde seulement les modifications locales, la dernière
  configuration partagée reçue et l'heure d'ouverture de la page.

---

# Partie B — Le pipeline CI/CD

## B1. Vue d'ensemble

**CI (intégration continue)** : à chaque `git push`, GitLab **teste** et **construit** automatiquement le projet.
**CD (déploiement continu)** : si tout réussit sur la branche `main`, GitLab **publie** le site en ligne.
Personne ne copie de fichiers à la main sur un serveur.

```
Ton PC                 GitLab                                              Internet
──────                 ──────                                              ────────
git push ─────────►  1. reçoit le code
                     2. lit le fichier .gitlab-ci.yml
                     3. crée un pipeline de 3 étapes :

                        ┌─────────┐      ┌─────────┐      ┌─────────┐
                        │  tests  │ ───► │  build  │ ───► │  pages  │
                        │npm test │      │npm run  │      │ publie  │
                        │         │      │  build  │      │ public/ │
                        └─────────┘      └─────────┘      └─────────┘
                         stage test       stage build      stage deploy
                                                                │
                     4. copie public/ sur son serveur web ──────┴──► https://….gitlab.io/
```

- Chaque étape (« job ») tourne sur un **runner** : une machine temporaire fournie par GitLab. Concrètement, c'est un
  **conteneur Docker**, comparable à une VM qu'on crée sur Proxmox pour une tâche puis qu'on supprime.
- Le runner télécharge le code du commit, exécute les commandes du job, envoie le résultat à GitLab, puis disparaît.
- Si un job échoue, les jobs suivants **ne sont pas lancés** : le site en ligne reste sur la dernière version qui
  fonctionnait. Une version cassée n'est jamais publiée.

## B2. Les fichiers qui font fonctionner le pipeline

| Fichier | Rôle |
|---|---|
| `.gitlab-ci.yml` | La « recette » du pipeline GitLab : quelles étapes, dans quel ordre, avec quelles commandes. GitLab le détecte tout seul à la racine du dépôt. |
| `package.json` | Définit les commandes `npm test` et `npm run build` utilisées par le pipeline. |
| `tests/*.test.js` | Les tests automatiques (33 tests). |
| `tools/build.js` | Le script qui fabrique le dossier `public/` à publier. |
| `.gitignore` | Contient `public/` : le dossier n'est **jamais** envoyé dans Git, c'est le pipeline qui le recrée. |
| `.github/workflows/ci.yml` | Même pipeline pour GitHub (copie de secours, voir B9). |

## B3. `.gitlab-ci.yml` ligne par ligne

```yaml
 1  # Pipeline GitLab : tests -> build -> publication sur GitLab Pages.
 2  image: node:22-alpine
 3
 4  stages:
 5    - test
 6    - build
 7    - deploy
 8
 9  tests:
10    stage: test
11    script:
12      - node --version
13      - npm test
14
15  build:
16    stage: build
17    script:
18      - npm run build
19    artifacts:
20      name: screen-timer-portable
21      paths:
22        - public/
23      expire_in: 1 month
24
25  # Le job DOIT s'appeler "pages" et fournir un dossier "public/" : GitLab le publie.
26  pages:
27    stage: deploy
28    needs: [build]
29    script:
30      - echo "Publication de public/ sur GitLab Pages"
31    artifacts:
32      paths:
33        - public/
34    rules:
35      - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH
```

| Ligne(s) | Explication |
|---|---|
| 1, 25 | Commentaires (`#`), ignorés par GitLab. |
| 2 | `image: node:22-alpine` : chaque job démarre dans un conteneur Docker basé sur l'image officielle **Node.js 22** (Alpine = Linux très léger, quelques Mo). Node.js et npm sont déjà installés dedans. Comme le projet n'a **aucune dépendance**, il n'y a pas de `npm install` à faire. |
| 4–7 | `stages` : la liste des **étapes, dans l'ordre**. Tous les jobs d'une étape doivent réussir avant de passer à l'étape suivante. |
| 9 | Début du job nommé `tests` (le nom est libre et s'affiche dans GitLab). |
| 10 | Ce job appartient à l'étape `test`, la première. |
| 11–13 | `script` : les commandes exécutées, l'une après l'autre, dans le conteneur. `node --version` affiche la version de Node dans le journal (utile pour déboguer). `npm test` lance les tests (B5). Si une commande renvoie un **code d'erreur** (différent de 0), le job échoue et devient **rouge**. |
| 15–18 | Job `build`, étape `build` : lance `npm run build`, qui exécute `tools/build.js` (B6) et crée le dossier `public/`. |
| 19 | `artifacts` : les fichiers produits par le job à **garder**. Sans ça, tout ce que le job a créé disparaît avec le conteneur. |
| 20 | Nom de l'archive téléchargeable dans GitLab (`screen-timer-portable.zip`). |
| 21–22 | Ce qu'on garde : le dossier `public/` (le site + la version portable `screen-timer.html`). |
| 23 | L'archive est supprimée automatiquement après 1 mois (pour ne pas encombrer le stockage). |
| 26 | Job `pages`. **Ce nom est spécial** : GitLab sait que le job nommé `pages` sert à publier un site sur **GitLab Pages**. |
| 27 | Étape `deploy`, la dernière. |
| 28 | `needs: [build]` : ce job a besoin du job `build`. Il démarre dès que `build` a réussi, et GitLab lui **fournit les artifacts** de `build`, donc le dossier `public/` déjà construit. |
| 29–30 | Il n'y a plus rien à construire, donc la commande se contente d'afficher un message. Le travail utile est fait par GitLab après le job. |
| 31–33 | Le job `pages` déclare `public/` comme artifact. **C'est ce qui déclenche la publication** : GitLab prend ce dossier et le met sur son serveur web. Ce dossier doit obligatoirement s'appeler `public`. |
| 34–35 | `rules` : ce job ne s'exécute **que si** la branche du commit (`$CI_COMMIT_BRANCH`) est la branche par défaut du projet (`$CI_DEFAULT_BRANCH`, normalement `main`). Un push sur une autre branche lance les tests et le build, mais **ne publie pas**. |

Les variables commençant par `$CI_` sont **fournies automatiquement par GitLab** à chaque job :

| Variable | Valeur | Utilisée où |
|---|---|---|
| `CI_COMMIT_BRANCH` | branche du commit, ex. `main` ou `feature/faq` | ligne 35 |
| `CI_DEFAULT_BRANCH` | branche par défaut du projet, ex. `main` | ligne 35 |
| `CI_COMMIT_SHA` | identifiant du commit, ex. `a1b2c3d…` | `tools/build.js` l'écrit dans `version.json` |

## B4. `package.json` : les commandes utilisées

```json
"scripts": {
  "test": "node --test",
  "build": "node tools/build.js",
  "start": "npx --yes http-server src -p 8080 -c-1"
}
```

| Commande | Ce qu'elle exécute réellement |
|---|---|
| `npm test` | `node --test` : le lanceur de tests **intégré à Node.js** (module `node:test`, rien à installer). Il cherche tous les fichiers `*.test.js` du projet et les exécute. |
| `npm run build` | `node tools/build.js` : le script de construction (B6). |
| `npm start` | Lance un petit serveur web local sur `http://localhost:8080` (uniquement pour tester sur son PC, pas utilisé par le pipeline). |

`"engines": { "node": ">=20" }` indique que Node.js 20 ou plus récent est nécessaire. Le pipeline utilise Node 22.

## B5. Le job `tests` : ce qui est vérifié

Trois fichiers, **33 tests** au total. Chaque test appelle une fonction du code avec des valeurs connues et vérifie
le résultat avec `assert`. Exemple réel (`tests/time.test.js`) :

```js
test('états : avant, en cours, sortie autorisée, terminé', () => {
  const s = T.computeSchedule({ start: '08:30', end: '10:30', leave: '+30' }, at(8, 0), at(8, 0));
  assert.strictEqual(T.getState(s, at(8, 0)).phase, 'before');
  const running = T.getState(s, at(8, 45));
  assert.strictEqual(running.phase, 'running');
  assert.strictEqual(running.canLeave, false);
  assert.strictEqual(T.getState(s, at(9, 0)).canLeave, true, '"Vous êtes libre de partir" 30 min après le début');
  assert.strictEqual(T.getState(s, at(10, 30)).phase, 'finished');
  assert.strictEqual(T.getState(s, at(9, 30)).progress, 0.5);
});
```

Ce test fixe un examen de 08:30 à 10:30 avec sortie à +30 min, puis vérifie :
à 08:00, pas encore commencé ; à 08:45, en cours mais **pas encore** le droit de partir ; à 09:00, le droit de partir ;
à 09:30, la moitié du temps est écoulée (progression 50 %) ; à 10:30, terminé.
Si quelqu'un casse le calcul de l'heure de sortie, ce test échoue.

| Fichier | Ce qui est testé |
|---|---|
| `tests/time.test.js` | Lecture des heures (`8h30`, `08:30`, `0830`…), calcul début / fin / sortie, examen qui passe minuit, états (avant / pendant / fini), message de sortie à +30 min, arrondi du temps restant. |
| `tests/markdown.test.js` | Gras, italique, souligné, couleurs, **tailles comme Word** (`{16\|texte}`), titres, listes, encadrés, découpage de la FAQ, et **sécurité** (aucune injection de `<script>` possible). |
| `tests/config.test.js` | Lecture des paramètres d'URL (et anciens noms ExamHours), ordre de priorité des sources, mode pause, **JSON** (consignes en lignes, FAQ en objets, JSON tolérant, message d'erreur avec numéro de ligne, aller-retour), conversion des liens Dropbox / GitHub / Framapad, lien partagé le plus court possible, sauvegarde locale séparée par lien. |

Les tests peuvent tourner dans Node.js (sans navigateur) parce que `time.js`, `markdown.js` et `config.js` ne touchent
pas à la page : ils reçoivent des valeurs et renvoient des valeurs. Chacun se termine par :

```js
if (typeof module !== 'undefined' && module.exports) module.exports = api;  // dans Node (tests)
else root.TimerConfig = api;                                                // dans le navigateur
```

Le **même code** sert donc dans la page et dans les tests.

Ce qu'on lit dans le journal du job :

```
ok 22 - tailles comme dans Word : {16|texte}, 12 = normal
ok 23 - parseHM accepte plusieurs écritures
...
# tests 33
# pass 33
# fail 0
```

Si un test échoue, `node --test` affiche `not ok`, la valeur attendue et la valeur obtenue, puis se termine avec un code
d'erreur. Le job `tests` devient **rouge**, et `build` et `pages` ne sont **pas lancés**.

## B6. Le job `build` : `tools/build.js` étape par étape

### Étape 1 — Repartir d'un `public/` vide et y copier `src/`

```js
const ROOT = path.join(__dirname, '..');   // dossier du projet
const SRC = path.join(ROOT, 'src');        // le code source (ce qu'on modifie)
const OUT = path.join(ROOT, 'public');     // ce qui sera publié

fs.rmSync(OUT, { recursive: true, force: true });  // supprime l'ancien public/
fs.cpSync(SRC, OUT, { recursive: true });          // copie src/ -> public/
```

`public/` contient alors le site : `index.html`, `css/`, `js/`, `assets/`.
C'est pour ça qu'on ne modifie **jamais** `public/` à la main : il est effacé à chaque build.

### Étape 2 — Fabriquer la version portable en un seul fichier

```js
let html = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8');

// <link rel="stylesheet" href="css/style.css">  ->  <style> …contenu de style.css… </style>
html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, href) => {
  const css = fs.readFileSync(path.join(SRC, href), 'utf8');
  return '<style>\n' + css + '\n</style>';
});

// <script src="js/app.js"></script>  ->  <script> …contenu de app.js… </script>
html = html.replace(/<script src="([^"]+)"><\/script>/g, (_, src) => {
  const js = fs.readFileSync(path.join(SRC, src), 'utf8').replace(/<\/script/gi, '<\\/script');
  return '<script>\n' + js + '\n</script>';
});
```

- Une **expression régulière** trouve chaque `<link>` et chaque `<script src>` dans `index.html`.
- Pour chacun, le fichier correspondant est lu et son contenu est **collé directement** dans le HTML.
- `.replace(/<\/script/gi, '<\\/script')` : si un fichier JavaScript contenait le texte `</script>`, le navigateur
  croirait que la balise se termine. On l'écrit donc `<\/script>`, ce qui revient au même en JavaScript.

```js
const logo = fs.readFileSync(path.join(SRC, 'assets', 'logo-esi.png')).toString('base64');
const assets = '<script>window.ST_ASSETS = { esiLogo: "data:image/png;base64,' + logo + '" };</script>\n';
html = html.replace('<script>', assets + '<script>');
fs.writeFileSync(path.join(OUT, 'screen-timer.html'), html);
```

- Le logo PNG est converti en texte **base64** et intégré comme « data URI » (`data:image/png;base64,…`).
  L'image fait alors partie du fichier HTML : elle s'affiche même sans Internet.
- `window.ST_ASSETS` est lu par `app.js` : dans la version portable, le logo vient de là au lieu de `assets/logo-esi.png`.
- Résultat : `public/screen-timer.html` (environ 130 Ko), qui contient tout.

### Étape 3 — Fichier de version

```js
const version = {
  version: require(path.join(ROOT, 'package.json')).version,             // "1.0.0"
  commit: process.env.GITHUB_SHA || process.env.CI_COMMIT_SHA || 'local',
  date: new Date().toISOString()
};
fs.writeFileSync(path.join(OUT, 'version.json'), JSON.stringify(version, null, 2));
```

`process.env` contient les variables d'environnement. Dans GitLab, `CI_COMMIT_SHA` donne l'identifiant du commit.
En ouvrant `https://…gitlab.io/…/version.json`, on sait donc **exactement quelle version** est en ligne.

### Étape 4 — Vérifications : faire échouer le pipeline si le build est incomplet

```js
const problems = [];
if (/<script src=/.test(standalone)) problems.push('un <script src> n\'a pas été intégré');
if (/<link rel="stylesheet"/.test(standalone)) problems.push('une feuille de style n\'a pas été intégrée');
['TimerTime', 'TimerMarkdown', 'TimerConfig', 'TimerEditor', 'ScreenTimer'].forEach((name) => {
  if (!standalone.includes(name)) problems.push(name + ' absent');
});
if (problems.length) {
  console.error('Build ÉCHOUÉ :\n - ' + problems.join('\n - '));
  process.exit(1);
}
```

Le script relit la version portable et vérifie qu'il ne reste aucun lien vers un fichier externe, et que les 5 modules
JavaScript sont bien présents. Sinon, `process.exit(1)` termine avec un **code d'erreur 1** : GitLab marque le job
`build` en **rouge**, et le site n'est pas publié.

Journal du job quand tout va bien :

```
> node tools/build.js
Build OK
  public/index.html        14.2 Ko
  public/screen-timer.html 132.6 Ko  (version portable, un seul fichier)
```

## B7. Le job `pages` : la publication

1. GitLab lance le job `pages` après `build` (`needs: [build]`) et y dépose les artifacts de `build`, donc `public/`.
2. Le job déclare `public/` comme artifact.
3. GitLab voit qu'un job nommé `pages` a fourni un dossier `public/`. Il lance alors un job interne
   **`pages:deploy`** (visible dans le pipeline) qui copie ce dossier sur le serveur web de GitLab Pages.
4. Le site est en ligne. `public/index.html` devient la page d'accueil, et la version portable est disponible à
   `…/screen-timer.html`.

**L'adresse du site ne change jamais** d'un push à l'autre : seul le contenu est remplacé. Le lien envoyé aux
enseignants reste donc valable.

## B8. Ce qu'on voit dans GitLab

| Où | Quoi |
|---|---|
| **Build → Pipelines** | La liste des pipelines (un par push), avec leur état : en cours, réussi (vert ✓), échoué (rouge ✗). |
| Clic sur un pipeline | Les 3 étapes et leurs jobs (`tests` → `build` → `pages` → `pages:deploy`). |
| Clic sur un job | Le **journal** complet : chaque commande et sa sortie, comme dans un terminal. C'est là qu'on lit l'erreur si un job est rouge. |
| Job `build` → **Browse / Download** (à droite) | Télécharger l'archive `screen-timer-portable` (dossier `public/`, version portable comprise). |
| **Deploy → Pages** | **L'adresse du site**, et les réglages de GitLab Pages. |

Scénarios :

| Situation | Résultat |
|---|---|
| Push sur `main`, tout est bon | tests ✓ → build ✓ → pages ✓ → site mis à jour (1 à 2 minutes). |
| Push sur une autre branche | tests ✓ → build ✓. Pas de `pages` (règle ligne 35) : le site ne change pas. Utile pour tester une modification avant de la fusionner dans `main`. |
| Un test échoue | tests ✗ → build et pages **non lancés**. Le site reste sur l'ancienne version. On lit l'erreur dans le journal de `tests`. |
| Le build échoue | tests ✓ → build ✗ → pages non lancé. Le site reste sur l'ancienne version. |

## B9. La copie synchronisée sur GitHub

Le prof demande des dépôts **synchronisés GitHub / GitLab**, pour ne pas dépendre d'un seul service.

1. **La recopie** : le dernier job du pipeline GitLab, `github-mirror`, fait un `git push` vers le dépôt GitHub
   (avec un jeton GitHub stocké dans la variable masquée `GITHUB_TOKEN`). À chaque push sur GitLab, les mêmes commits
   arrivent sur GitHub, seulement si les tests passent. Détail ligne par ligne : `docs/administrateur.md`, section 3.

2. **Le pipeline GitHub** : GitHub reçoit `.github/workflows/ci.yml` avec le reste du code et l'exécute
   (**GitHub Actions**). Il fait le même travail que GitLab :

| Lignes de `ci.yml` | Explication |
|---|---|
| `on: push`, `pull_request`, `workflow_dispatch` | Déclencheurs : chaque push, chaque pull request, ou un lancement manuel (bouton dans l'onglet Actions). |
| `permissions: pages: write, id-token: write` | Autorise le workflow à publier sur GitHub Pages. |
| `concurrency` + `cancel-in-progress: true` | Si on pousse deux fois très vite, l'ancien pipeline est annulé au profit du nouveau. |
| Job `test-build`, `runs-on: ubuntu-latest` | Tourne sur une machine Ubuntu fournie par GitHub (l'équivalent du runner GitLab). |
| `actions/checkout@v4` | Télécharge le code du dépôt dans la machine. |
| `actions/setup-node@v4` avec `node-version: 22` | Installe Node.js 22 (l'équivalent de `image: node:22-alpine`). |
| `npm test` puis `npm run build` | Exactement les mêmes commandes que dans GitLab. |
| `actions/upload-artifact@v4` | Garde `screen-timer.html`, téléchargeable dans l'onglet Actions. |
| `actions/upload-pages-artifact@v3` (si branche `main`) | Prépare le dossier `public/` pour GitHub Pages. |
| Job `deploy`, `needs: test-build`, `actions/deploy-pages@v4` | Publie le site sur GitHub Pages, seulement si `test-build` a réussi et seulement sur `main`. |

`.github/workflows/mirror-gitlab.yml` sert uniquement dans le cas inverse (GitHub comme dépôt principal). Avec GitLab
comme dépôt principal, il ne fait rien et peut être supprimé.

## B10. Lancer la même chose sur son PC

Avant de pousser, on peut vérifier en local (il faut seulement Node.js) :

```powershell
npm test         # les 33 tests, comme le job "tests"
npm run build    # crée public/ et public/screen-timer.html, comme le job "build"
```

Si ces deux commandes réussissent sur votre PC, elles réussiront aussi dans le pipeline.

## B11. Démonstration conseillée pour la présentation

1. Ouvrir le site en ligne (`https://….gitlab.io/…`).
2. Modifier un texte dans `src/` (par exemple le message par défaut dans `src/js/config.js`).
3. `git add .`, `git commit -m "Démo"`, puis `git push`.
4. Montrer **Build → Pipelines** : les étapes passent au vert une par une. Ouvrir le journal de `tests` (33 tests OK).
5. Rafraîchir le site : la modification est en ligne, sans aucune manipulation manuelle.
6. Bonus : casser volontairement un test, pousser, montrer que le pipeline devient rouge et que le site **n'a pas changé**.
