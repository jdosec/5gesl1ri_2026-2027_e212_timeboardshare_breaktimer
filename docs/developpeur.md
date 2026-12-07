# Guide développeur

Objectif : que **chaque membre de l'équipe** puisse expliquer n'importe quelle partie du code.
Le projet n'utilise **que** HTML, CSS et JavaScript « classique » (pas de framework, pas de `import`, pas de build obligatoire).

## 1. Installer et lancer

- Pour **voir** le résultat : double-clic sur `src/index.html`. C'est tout.
- Pour les **tests** et le **build** : installer [Node.js](https://nodejs.org) (≥ 20), puis :
  ```bash
  npm test          # lance tests/*.test.js
  npm run build     # crée public/ et public/screen-timer.html
  ```
  Aucun `npm install` n'est nécessaire : zéro dépendance.

## 2. Architecture

```mermaid
flowchart LR
  URL["?title=…&end=…<br>(lien partagé)"] --> CFG
  PAD["Etherpad / JSON<br>(config=…)"] -->|fetch toutes les sync s| CFG
  LOCAL["localStorage<br>(modifs du surveillant)"] --> CFG
  CFG["config.js<br>merge() des couches"] --> APP
  APP["app.js<br>recompute()"] --> STATIC["applyStatic()<br>titre, logo, consignes, FAQ"]
  APP --> TICK["tick() toutes les 250 ms<br>heures + compte à rebours"]
  TICK --> TIME["time.js<br>computeSchedule() / getState()"]
  STATIC --> MD["markdown.js<br>render()"]
  APP --> FIT["fitAll()<br>taille auto du texte"]
  FORM["Panneau de config<br>(formulaire)"] -->|setLocal()| LOCAL
```

Le principe : **une seule source de vérité** (`state.cfg`). Toute modification passe par `setLocal()` ou par un
changement de couche, puis `recompute()` redessine tout. On ne modifie jamais l'affichage « à la main » ailleurs.

## 3. Les fichiers un par un

| Fichier | Rôle | Touche au DOM ? | Testé |
|---|---|---|---|
| `src/index.html` | Squelette : bannière, compte à rebours, consignes, FAQ, boutons, panneau, aide | — | |
| `src/css/style.css` | Mise en page responsive, thèmes, états (orange/rouge) | — | visuel |
| `src/js/time.js` | Lire/écrire des heures, calculer début/fin/sortie, état (avant/pendant/fini) | Non | ✅ |
| `src/js/markdown.js` | Transformer le texte mis en forme en HTML **sécurisé** ; découper la FAQ | Non | ✅ |
| `src/js/config.js` | Valeurs par défaut, lecture URL, lecture pad/JSON, fusion des couches, lien partageable | Non | ✅ |
| `src/js/editor.js` | Barre d'outils (gras, couleurs…) au-dessus des `<textarea>` | Oui | |
| `src/js/app.js` | Chef d'orchestre : état, affichage, ajustement du texte, FAQ, synchro, formulaire, clavier | Oui | visuel |
| `tools/build.js` | Copie `src/` → `public/` et fabrique la version en un seul fichier | — | CI |

Les trois fichiers « sans DOM » se terminent par :

```js
if (typeof module !== 'undefined' && module.exports) module.exports = api; // Node (tests)
else root.TimerTime = api;                                                  // navigateur
```

C'est ce qui permet d'utiliser **le même code** dans la page et dans les tests Node.
On n'utilise pas les modules ES (`import`) car Chrome les bloque quand la page est ouverte en `file://` (double-clic).

## 4. Points clés à savoir expliquer

### 4.1 Pourquoi l'affichage ne « casse » plus avec beaucoup de texte

- ExamHours réduisait **tout le tableau** (`transform: scale`) pour qu'il tienne dans la fenêtre.
- Ici, `.screen` est une **grille CSS** de 3 lignes : `auto auto minmax(0, 1fr)`.
  Bannière et compte à rebours prennent leur taille, la zone de texte prend **le reste**.
- Toutes les tailles sont exprimées avec `--u` = `min(1cqw, 1.9cqh)` : ≈ 1 % de la largeur de l'écran
  (limité par la hauteur). `cqw`/`cqh` = % de la taille du conteneur `.screen` (`container-type: size`).
  Quand le panneau de configuration s'ouvre, `.screen` rétrécit et **tout** suit.
- `fitOne()` (app.js) cherche **par dichotomie** la plus grande police telle que `scrollHeight <= clientHeight`
  (le texte tient dans sa boîte). 14 essais suffisent.
- Si la police obtenue est trop petite (< 1,6 `--u`), on ajoute la classe `.compact` : bannière et chrono
  rétrécissent, la colonne des consignes s'élargit, et on recalcule.
- Un `ResizeObserver` relance le calcul à chaque changement de taille (fenêtre, plein écran, panneau).

### 4.2 Les couches de configuration (`config.js`)

```
DEFAULTS < MODE_DEFAULTS[mode] < distante (config=) < URL < local
```

`merge(layers)` applique les couches dans l'ordre. `setLocal(key, value)` enregistre une valeur locale ;
si elle est égale à la valeur partagée, l'override est **supprimé** (pas de « fausse » modification).

La clé `localStorage` dépend du **lien** (`storageKey(pathname, urlLayer)` = empreinte du lien) :
deux examens différents ne partagent pas leurs réglages locaux.

### 4.3 Sécurité

Le texte arrive par l'URL : **n'importe qui** peut fabriquer un lien. `markdown.js` échappe d'abord tout le HTML
(`<` → `&lt;`…) puis n'ajoute que ses propres balises. Les liens n'acceptent que `http(s)://` et `mailto:`,
les couleurs uniquement un nom connu ou `#hex`. Les tests `SÉCURITÉ` le vérifient.
Dans `app.js`, les textes simples (titre, mnémonique…) sont mis avec `textContent`, jamais `innerHTML`.

### 4.4 Calcul du temps (`time.js`)

- `parseHM("8h30")` → `510` minutes depuis minuit.
- `computeSchedule(cfg, now, loadTime)` → `{start, end, leave}` (objets `Date`) ; gère fin avant début (minuit),
  `leave="+30"`, sortie après la fin (ignorée).
- `getState(schedule, now)` → `phase` (`before`/`running`/`finished`), temps restant, progression, `canLeave`.
- `formatDuration()` arrondit à la minute **supérieure** : il reste 40 s → on affiche `0:01`, pas `0:00`.

### 4.5 Synchronisation (`app.js`, section 8)

`setupRemote()` démarre un `setInterval(fetchRemote, sync * 1000)`. Si le texte reçu a changé,
la couche distante est remplacée et `recompute()` est appelé. La dernière version est mise en cache dans `localStorage`.

### 4.6 Fichier partagé générique et pad (`config.js` → `REMOTE_RULES`, `app.js` section 8)

Deux sources partagées : `config` (n'importe quel lien de fichier) et `pad` (Framapad/Etherpad), le pad gagnant
en cas de conflit. `remoteSource(url)` parcourt la liste `REMOTE_RULES` : chaque règle reconnaît un service
(Dropbox, Google Drive, OneDrive, GitHub…) avec une expression régulière et transforme le lien de partage
en lien de **téléchargement brut** (ex. `www.dropbox.com/…?dl=0` → `dl.dropboxusercontent.com/…`).
Aucune règle ne correspond → le lien est lu tel quel. Ajouter un service = ajouter une règle.

### 4.7 Format JSON tolérant (`config.js` → `parseJson`, `repairJson`, `toJsonText`)

`parseJson` essaie `JSON.parse` ; en cas d'échec, `repairJson` parcourt le texte caractère par caractère
(en sachant si on est dans un texte ou non) pour corriger les erreurs fréquentes d'un JSON écrit à la main :
guillemets “ ”, retour à la ligne dans un texte, virgule en trop, commentaires `//`. Si ça échoue encore,
l'erreur indique la ligne. `consignes` peut être une liste de lignes, `faq` une liste `{question, reponse}`
(`faqFromJson` / `faqToJson` convertissent vers/depuis le format interne `? question\nréponse`).

### 4.8 Pages, colonnes et défilement (`app.js` → `paginate`, `step`, `setupRotation`)

- **Consignes : texte en colonnes continues** (`paginateFlow()`). La boîte des consignes a une hauteur fixe et
  `column-fill: auto` : la colonne 1 se remplit jusqu'en bas, puis la colonne 2, puis le texte continue dans des
  colonnes « hors écran » à droite. Une page = 2 colonnes (ou 1) ; changer de page = `translateX(-page × (largeur + écart))`.
  Un paragraphe peut continuer d'une colonne ou d'une page à l'autre (aucune place perdue) ; un titre n'est jamais
  laissé seul en bas d'une colonne (`break-after: avoid`). Si tout tient à une taille ≥ `readablePx`, une seule page
  avec le texte le plus grand possible ; sinon taille lisible et autant de pages que nécessaire.
- **FAQ : pages question par question** (`paginate('faq', …)`) : on ajoute les questions une à une ; quand ça déborde,
  nouvelle page. Les colonnes se remplissent aussi de haut en bas, mais une question n'est jamais coupée en deux.
- **2 colonnes** : classe `cols-2` sur la carte quand `cols=2` et que la carte prend toute la largeur.
- **Défilement** : `state.section` (carte visible en mode alterner) et `state.page[...]`. `step(±1)` passe à la page
  suivante / précédente ; en fin de carte, on passe à l'autre carte. `setupRotation()` relance les minuteurs
  (`consignesTime` / `faqTime` secondes **par page**) sans changer la page affichée.
- **Pause** : `state.paused` (gardé pour l'onglet dans `sessionStorage`) — aucun minuteur n'est lancé.

### 4.8 bis Synchronisation forcée (`app.js` → `fetchRemote`)

À chaque relecture du pad, les clés dont la valeur **a changé dans le pad** (comparaison `C.sameValue`, qui ignore
les différences invisibles : lignes vides, espaces) suppriment la modification locale correspondante, sauf si sa
partie est sur OFF (`isPinned`). Au tout premier branchement du pad, rien n'est forcé : `pruneLocal()` retire seulement
les valeurs locales identiques au pad.

### 4.9 Tailles « comme dans Word » (`markdown.js`, `editor.js`)

`{16|texte}` → `<span style="font-size:1.333em">` (16 / 12). La taille est **relative** à 12 parce que la taille
réelle du texte est choisie automatiquement par `fitOne()`. L'éditeur propose une liste 8 → 72.

## 5. Ajouter un paramètre (exemple : `footer`)

1. `config.js` : ajouter `footer: ''` dans `DEFAULTS` (+ `NUMBER_KEYS`/`BOOL_KEYS` si ce n'est pas du texte).
2. `index.html` : ajouter l'élément affiché et un champ `<label class="field" data-key="footer">…<input name="footer">`.
   Le formulaire est relié automatiquement grâce à `name="footer"`.
3. `app.js` : l'afficher dans `applyStatic()`.
4. `docs/parametres-url.md` : documenter.
5. `tests/config.test.js` : ajouter un test.

## 6. Tests

`node --test` exécute tous les fichiers `*.test.js` (module `node:test` intégré à Node, rien à installer).

```bash
npm test
```

Les tests couvrent : formats d'heure, calcul de l'horaire (y compris minuit), états et message de sortie à +30 min,
mise en forme et **sécurité** du markdown, lecture URL/pad/JSON, fusion des couches, lien partageable.

Tests manuels avant une mise en production :
- [ ] 1920×1080 plein écran, avec et sans beaucoup de consignes
- [ ] 1366×768 (portable) et 1024×768 (vieux projecteur 4:3)
- [ ] GSM (portrait)
- [ ] Modifier une valeur localement, rafraîchir (F5) : la valeur reste ; ouvrir le lien sur un autre PC : valeur d'origine
- [ ] Pad Framapad : modifier une consigne, l'écran se met à jour en moins de `sync` secondes
- [ ] Version portable `screen-timer.html` ouverte sans Internet

## 7. CI/CD

| Fichier | Déclencheur | Étapes |
|---|---|---|
| `.github/workflows/ci.yml` | push, pull request | tests → build → artefact portable → (main) GitHub Pages |
| `.github/workflows/mirror-gitlab.yml` | push | recopie la branche et les tags vers GitLab |
| `.gitlab-ci.yml` | push (reçu du miroir) | tests → build → (branche par défaut) GitLab Pages |

## 8. Conventions d'équipe

- Une fonctionnalité = une branche (`feature/faq-images`) = une *pull request* relue par un autre membre.
- La CI doit être verte avant de fusionner.
- Code et commentaires en **français**, noms de variables en anglais court (`cfg`, `start`, `end`).
- Indentation 2 espaces, `'use strict'`, pas de dépendance externe sans en discuter.
- Messages de commit : `Ajout : …`, `Correction : …`, `Doc : …`.
