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

La correspondance demande → réalisation est dans le [README](../../README.md#couverture-du-cahier-des-charges).
