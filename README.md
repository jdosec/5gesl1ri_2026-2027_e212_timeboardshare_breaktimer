# Screen Timer

Minuteur plein écran pour les **examens** et les **pauses** : heure actuelle, début, fin, heure de sortie,
compte à rebours, consignes mises en forme et FAQ rotative. Fork amélioré de
[ExamHours](https://horaires.esi-bru.be/ExamHours/) (F. Pluquet), réalisé dans le cadre du cours GES5.

- 100 % **HTML, CSS et JavaScript** : pas de framework, pas de serveur, pas d'installation.
- **Portable** : un seul fichier `screen-timer.html` qu'on ouvre d'un double-clic (clé USB, sans Internet).
- **Hébergé** automatiquement sur GitLab Pages **et** GitHub Pages (GitLab = dépôt principal, GitHub = copie synchronisée).

## Démarrage rapide

| Je veux… | Je fais… |
|---|---|
| L'essayer tout de suite | Double-clic sur `src/index.html` |
| Le mettre sur une clé USB | `npm run build`, puis copier `public/screen-timer.html` |
| Préparer un examen pour plusieurs locaux | Ouvrir la page → touche **C** → remplir → **Copier le lien** → l'envoyer aux surveillants |
| Lancer une pause de 15 min | `…/index.html?mode=pause` puis **▶ Commencer maintenant** |

Exemple de lien partagé :

```
https://<groupe>.gitlab.io/screen-timer/?mnemo=RES5&title=Examen%20de%20r%C3%A9seaux&start=08:30&end=11:30
```

Chaque surveillant peut ensuite ajuster **localement** (heure de début, zoom, etc.) sans modifier le lien des autres.

## Ce qui change par rapport à ExamHours

| Problème d'ExamHours | Solution dans Screen Timer |
|---|---|
| Beaucoup de texte = toute la page rétrécit, les heures deviennent illisibles | Les heures **et le compte à rebours** sont dans une **bannière en haut** qui garde toujours sa taille ; le texte est **en bas** et sa taille s'ajuste automatiquement à la place disponible |
| Grand espace vide inutilisé | Compte à rebours **dans la bannière** (au milieu) : tout le reste de l'écran est pour les consignes et la FAQ |
| Pas adapté aux autres tailles d'écran | **Responsive** : projecteur 16:9, 4:3, ultra-large, portable, GSM |
| Pas de mise en forme | Barre d'outils : **gras**, *italique*, souligné, barré, surligné, couleurs, tailles, titres, listes, encadrés |
| Réglages stockés seulement dans le navigateur | **Tous les paramètres dans l'URL** + configuration partagée (Etherpad) + modifications locales séparées |
| Pas de pause, pas de « libre de partir » automatique | Mode **pause**, message **« Vous êtes libre de partir ! » 30 min après le début** |

## Couverture du cahier des charges

| Demande (voir `docs/consignes-prof/timer.png`) | Où |
|---|---|
| Fork ExamHours | Même principe, noms de paramètres d'ExamHours acceptés (`endTime`, `leaveTime`, `manualScale`) |
| FAQ rotative | Consignes **et** FAQ découpées en **pages**, sur **2 colonnes** en plein écran ; secondes par page réglables (`consignesTime`, `faqTime`) ; bouton **⏸ Pause / ▶ Lecture** + ‹ › ; nouvelle question en **rouge « NOUVEAU »** (`faqNew`, en secondes) |
| Full size / scaling | Plein écran (**F** / double-clic), zoom général, zoom du texte (**+** / **−**), ajustement auto |
| Instruction partagée : local override + synchronisation | `config=` / `pad=` relus toutes les `sync` s ; modifs locales par lien dans le navigateur ; mises à jour **ON/OFF par partie** (ex. figer l'horaire de son local) |
| « Vous êtes libre de partir ! » 30 min après le début | `leave=+30` (valeur par défaut) |
| Bannière personnalisable (logo, mnémonique, heure, début, fin, sortie) | Section *Bannière* (chaque élément peut être caché) + `hide=` ; logo ESI par défaut, ou lien d'image / fichier PNG-JPG (autre département) |
| Consignes, FAQ, markdown « riche » | Éditeur avec barre d'outils : gras, couleurs, **taille en chiffres comme Word** (`{16\|texte}`) (`src/js/editor.js`, `src/js/markdown.js`) |
| Tous les paramètres en GET, lien partageable | `src/js/config.js`, bouton 🔗 |
| JSON via URL dans l'URL (Etherpad, Google Docs…) | `config=` : lien **générique** (Dropbox, Drive, OneDrive, GitHub…, converti automatiquement) ; `pad=` : Framapad. Contenu en JSON ; une modification du pad **s'impose** aux écrans ; **guide JSON** pour débutants ([docs/format-json.md](docs/format-json.md)) + vérificateur dans le panneau |
| Dépôts synchronisés GitHub/GitLab | Job `github-mirror` dans `.gitlab-ci.yml` : chaque push sur GitLab est recopié sur GitHub (voir `docs/administrateur.md` § 3) |
| Pipelines CI/CD | `.github/workflows/ci.yml`, `.gitlab-ci.yml` |
| Page autonome portable | `public/screen-timer.html` (généré par `npm run build`) |
| Hébergement GitHub Pages / GitLab Pages | Jobs `deploy` (GitHub) et `pages` (GitLab) |
| Documentation utilisateur, admin, développeur | `docs/` |

## Documentation

- [Écrire le JSON (pad / fichier partagé)](docs/format-json.md) — guide pas à pas, toutes les clés, erreurs fréquentes
- [Fonctionnalités et pipeline CI/CD](docs/fonctionnalites-et-pipeline.md) — chaque fonctionnalité + le pipeline expliqué ligne par ligne
- [Guide utilisateur](docs/utilisateur.md) — enseignants et surveillants
- [Liste des paramètres d'URL](docs/parametres-url.md)
- [Guide administrateur](docs/administrateur.md) — hébergement, GitHub/GitLab, Etherpad
- [Guide développeur](docs/developpeur.md) — architecture, code, tests

## Arborescence

```
src/                 le site (ce qui est publié)
  index.html         structure de la page
  css/style.css      mise en page responsive
  js/time.js         calculs d'heures (sans DOM, testé)
  js/markdown.js     mise en forme du texte (sans DOM, testé)
  js/config.js       paramètres : défauts, URL, config distante, fusion (sans DOM, testé)
  js/editor.js       barre d'outils de mise en forme
  js/app.js          relie tout à la page
  assets/            logo par défaut
tests/               tests unitaires (node --test)
tools/build.js       génère public/ et la version portable
examples/            exemples de configuration (pad, JSON)
docs/                documentation
.github/workflows/   CI/CD GitHub + miroir vers GitLab
.gitlab-ci.yml       CI/CD GitLab
```

## Commandes

Il faut seulement [Node.js](https://nodejs.org) 20 ou plus récent (aucune dépendance à installer).

```bash
npm test         # tests unitaires
npm run build    # crée public/ (site + screen-timer.html portable)
```
