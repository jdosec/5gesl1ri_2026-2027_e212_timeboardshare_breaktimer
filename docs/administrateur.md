# Guide administrateur

Ce guide explique comment **héberger** Screen Timer, **synchroniser** les dépôts GitHub et GitLab,
et mettre en place la **configuration partagée**.

Screen Timer est un site **statique** : trois types de fichiers (HTML, CSS, JS), aucun serveur applicatif,
aucune base de données. N'importe quel hébergement de fichiers convient.

## 1. Vue d'ensemble

GitLab est le dépôt **principal** (c'est là que l'équipe pousse son code). GitHub reçoit une **copie automatique**.

```
            push                     job github-mirror (.gitlab-ci.yml)
Équipe ────────► GitLab (dépôt principal) ─────────────────────────► GitHub (copie)
                     │                                                    │
                     │ GitLab CI (.gitlab-ci.yml)                          │ GitHub Actions (.github/workflows/ci.yml)
                     │ tests → build → pages → github-mirror               │ tests → build → deploy
                     ▼                                                    ▼
       https://<groupe>.gitlab.io/<projet>/               https://<compte>.github.io/<dépôt>/
```

Si GitLab tombe, la copie GitHub est à jour et publiée (et inversement) : c'est l'« indépendance vis-à-vis
du service » demandée. On ne pousse **jamais** directement sur GitHub, sinon les deux dépôts divergent.

## 2. Mise en place GitLab (dépôt principal)

1. Créer un projet vide sur GitLab (gitlab.com ou le GitLab de l'école), puis depuis le dossier du projet :
   ```bash
   git init
   git add .
   git commit -m "Screen Timer : première version"
   git branch -M main
   git remote add origin https://gitlab.com/<groupe>/screen-timer.git
   git push -u origin main
   ```
2. Chaque push lance `.gitlab-ci.yml` :
   - `tests` : `npm test` — si un test échoue, rien n'est publié ;
   - `build` : `npm run build` → dossier `public/` (téléchargeable dans **Build → Pipelines → Artifacts**) ;
   - `pages` (branche `main` uniquement) : publication sur GitLab Pages.
3. L'adresse du site apparaît dans **Deploy → Pages**. Pour que tout le monde puisse l'ouvrir sans compte GitLab :
   **Settings → General → Visibility → Pages : Everyone**.
4. La version portable est en ligne à `…/screen-timer.html`.

> Rien à configurer pour la CI : GitLab détecte `.gitlab-ci.yml` tout seul. Il faut juste des *runners*
> (fournis par gitlab.com ; sur le GitLab de l'école, vérifier qu'ils sont activés dans **Settings → CI/CD → Runners**).

## 3. Copie synchronisée sur GitHub (job `github-mirror`)

Le dernier job du pipeline GitLab, `github-mirror` (dans `.gitlab-ci.yml`), recopie **automatiquement** sur GitHub
chaque push fait sur GitLab : même branche, mêmes commits, mêmes tags. Dépôt GitHub visé : variable `GITHUB_REPO`
en haut de `.gitlab-ci.yml` (`github.com/jdosec/5gesl1ri_2026-2027_e212_timeboardshare_breaktimer`).

**Configuration (une seule fois)**

1. Sur GitHub, avec un compte qui a le droit d'écrire dans le dépôt : **Settings → Developer settings →
   Personal access tokens → Tokens (classic) → Generate new token**, case **`repo`** cochée
   (et **`workflow`**, car on recopie aussi les fichiers `.github/workflows/`). Copier le jeton (il ne s'affiche qu'une fois).
2. Sur GitLab, dans le projet : **Settings → CI/CD → Variables → Add variable** :
   - *Key* : `GITHUB_TOKEN`
   - *Value* : le jeton GitHub
   - *Visibility* : **Masked** (le jeton n'apparaît jamais dans les logs)
   - *Protect variable* : coché (la branche `main` est protégée par défaut ; pour recopier aussi les tags,
     protéger les tags dans **Settings → Repository → Protected tags**, ou décocher cette case).
3. Pousser sur GitLab : le job `github-mirror` apparaît en fin de pipeline. Vert = GitHub est à jour.

**Comment il fonctionne**

| Ligne | Rôle |
|---|---|
| `needs: [tests]` | On ne recopie que du code dont les tests passent. |
| `GIT_DEPTH: 0` | Le runner clone **tout** l'historique (sinon GitHub refuse un historique incomplet). |
| `apk add git` | L'image `alpine` est minuscule : on y installe juste `git`. |
| `git remote add github https://git:$GITHUB_TOKEN@…` | Adresse de GitHub avec le jeton comme mot de passe. |
| `git push github HEAD:refs/heads/<branche>` | Envoie le commit testé sur la même branche de GitHub (ou le tag). |
| `allow_failure: true` | Si GitHub est en panne, le pipeline GitLab reste vert et le site GitLab est publié : un service ne bloque pas l'autre. |

On ne pousse **jamais** directement sur GitHub : sinon GitHub contient des commits absents de GitLab, et le job
refuse d'écraser ce travail (message dans le log). Solution : `git pull origin main` puis pousser sur GitLab.

Pour publier aussi sur GitHub Pages : sur GitHub, **Settings → Pages → Source : GitHub Actions** (à faire par le
propriétaire du dépôt). Le fichier `.github/workflows/ci.yml`, reçu avec la copie, fait tests → build → publication.

Le fichier `.github/workflows/mirror-gitlab.yml` sert uniquement dans le cas inverse (GitHub principal).
Sans les secrets `GITLAB_TOKEN`/`GITLAB_REPO` sur GitHub, il ne fait rien : ne pas les configurer en même temps que `github-mirror`.

## 4. Autres hébergements

- **Serveur web de l'école** (Apache, Nginx, IIS) : copier le contenu de `public/` dans un dossier servi.
- **Sans hébergement** : distribuer `screen-timer.html` (clé USB, Teams, mail). Limite : le lien partagé
  (`file://…`) ne marche que sur le PC où se trouve le fichier ; pour partager, il faut la version en ligne.

## 5. Configuration partagée (`config=`)

La page télécharge le fichier indiqué par `config=` **depuis le navigateur** (JavaScript `fetch`).
Le site qui héberge ce fichier doit donc l'autoriser (en-tête HTTP `Access-Control-Allow-Origin`, « CORS »).

| Source | Fonctionne ? | Adresse à utiliser |
|---|---|---|
| **Framapad / Etherpad** | ✅ (CORS autorisé) | L'adresse du pad `https://…/p/nom` suffit : la page ajoute `/export/txt` toute seule |
| **GitHub Gist** (raw) | ✅ | `https://gist.githubusercontent.com/<compte>/<id>/raw/config.json` |
| Fichier dans le même dépôt / site | ✅ | `config=configs/res5.json` (chemin relatif) |
| **GitLab** (fichier raw, projet public) | ✅ en général | `https://gitlab.com/<groupe>/<projet>/-/raw/main/config.json` |
| **Google Docs** | ⚠ souvent bloqué par Google (pas de CORS) | La page convertit le lien en `…/export?format=txt`, mais Google refuse en général. Préférer un pad |

Conseils :
- Sur Framapad, les pads « hebdo » sont supprimés après une semaine d'inactivité : choisissez une durée adaptée.
- Le contenu du pad est public pour qui connaît l'adresse : n'y mettez rien de confidentiel.
- Si le pad est inaccessible, la page garde la **dernière version reçue** (enregistrée dans le navigateur)
  et affiche un point rouge à côté des boutons.
- `sync=30` : relecture toutes les 30 s. `sync=0` : lecture unique au chargement.

## 6. Données enregistrées dans le navigateur

Aucune donnée n'est envoyée à un serveur. Le navigateur garde (via `localStorage`) :

| Clé | Contenu |
|---|---|
| `screen-timer:v1:<empreinte du lien>` | Modifications locales du surveillant, une entrée par lien |
| `screen-timer:remote:<url>` | Dernière configuration distante reçue (secours hors ligne) |
| `sessionStorage` `…:load` | Heure d'ouverture de la page (début par défaut), gardée pour l'onglet |

Pour tout effacer : bouton **Annuler toutes mes modifications locales**, ou vider les données du site dans le navigateur.

## 7. Compatibilité

Navigateurs récents : Chrome/Edge ≥ 105, Firefox ≥ 110, Safari ≥ 16 (unités de conteneur CSS `cqw`/`cqh`).
Le plein écran automatique et l'anti-veille (`Wake Lock`) dépendent du navigateur ; sinon, utiliser **F11** et désactiver la veille du PC.

## 8. Mettre à jour la version en ligne

Pousser sur `main` (sur GitLab) suffit. Le fichier `version.json` publié indique la version, le commit et la date du build.
Pour une version « officielle », créer un tag : `git tag v1.1.0 && git push --tags` (il est aussi recopié sur GitHub par le miroir).
