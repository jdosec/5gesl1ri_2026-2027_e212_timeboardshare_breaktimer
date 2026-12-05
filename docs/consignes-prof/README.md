# Consignes du projet (enseignant)

Capture d'origine : [`timer.png`](timer.png).

**Screen timer** (pauses, attente du début, affichage d'examen…)

- **Entrées** (avec valeurs par défaut) : voir fonctionnalités
- **Livrables**
  - Dépôts (GitHub/GitLab synchronisés, pour l'indépendance vis-à-vis d'un service) avec le code
  - Pipelines CI/CD
  - Page web autonome (portable)
  - Hébergement GitLab Pages, GitHub Pages
  - Documentation utilisateur, administrateur et développeur
- **Fonctionnalités**
  - Fork d'ExamHours — <https://horaires.esi-bru.be/ExamHours/>
  - FAQ rotative
  - Plein écran / mise à l'échelle
  - Instruction partagée : surcharge locale, synchronisation
  - Message « Vous êtes libre de partir ! » 30 min après le début du timer
  - Entièrement personnalisable : bannière (logo, mnémonique, heure actuelle, début, fin, sortie), consignes, FAQ
  - Édition markdown « riche »
  - Tous les paramètres dans l'URL (GET) : lien partageable (l'enseignant prépare le lien et le partage à tous les
    surveillants pour un affichage uniforme dans les différents locaux, modulo l'heure de début, de fin, etc.
    qu'on peut ajuster localement comme les autres paramètres). Ex. `url-config=` : config JSON chargée via une URL
    dans l'URL (Google Docs ? Etherpad : `https://hebdo.framapad.org/p/timer/export/txt`)
- **Cas d'usage initiaux**
  - Timer d'examen : page ouverte localement ou hébergée ; valeurs par défaut, lien partagé entre enseignants, ou surcharge locale
  - Timer de pause en cours

## Demandes complémentaires de l'équipe

1. Plein écran avec beaucoup de texte : plus rien n'a de sens, les infos disparaissent → heures de début/fin dans le
   header, texte en bas, utiliser tout l'espace, responsive, zoom du texte. (Aussi hors plein écran.)
2. Mise en forme du texte (gras, souligné, couleur…) pendant ou après la saisie, simple et efficace.
3. Uniquement HTML, CSS et JavaScript.
4. L'enseignant génère un lien (URL longue ou JSON externe type Etherpad), le partage ; chaque surveillant ajuste
   localement (début/fin) sans écraser le lien des autres.

## Demandes du professeur (04/12/2026)

1. Consignes aussi en **bi-colonne et multi-pages** (comme la FAQ) → consignes et FAQ découpées en pages, 2 colonnes
   en pleine largeur (`cols`).
2. **Secondes** configurables pour la FAQ et les consignes ; plus d'affichage forcé des consignes au début ;
   **bouton pause / lecture** → `consignesTime` / `faqTime` = secondes par page, « NOUVEAU » en secondes (`faqNew`),
   bouton ⏸ Pause / ▶ Lecture (P, espace) et ‹ ›.
3. **Forcer les modifications** : après avoir importé la configuration dans un Framapad, modifier le pad donnait une
   erreur → une modification du pad s'impose aux écrans ; comparaison qui ignore lignes vides / espaces ; virgule
   oubliée corrigée.
4. Expliquer **comment écrire le JSON** et ses clés pour quelqu'un qui ne connaît pas le JSON → guide dans le panneau
   (avec vérificateur) et `docs/format-json.md`.
5. Un **YAML** pour que chaque mise à jour de GitLab mette aussi GitHub à jour → job `github-mirror` dans
   `.gitlab-ci.yml` (voir `docs/administrateur.md` § 3).

La correspondance demande → réalisation est dans le [README](../../README.md#couverture-du-cahier-des-charges).
