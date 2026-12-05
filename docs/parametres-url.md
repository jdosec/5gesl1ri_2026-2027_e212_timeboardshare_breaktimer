# Paramètres d'URL

**Tous** les réglages peuvent être mis dans l'adresse : `index.html?cle=valeur&cle2=valeur2`.
Les mêmes clés servent dans le JSON d'un pad ou d'un fichier partagé (`{"cle": "valeur"}`).
Le bouton **Copier le lien** fabrique l'URL pour vous : il n'y met que ce qui diffère des valeurs par défaut.

| Clé | Défaut | Description | Exemple |
|---|---|---|---|
| `mode` | `exam` | `exam` ou `pause` (`break`) — change certains défauts (voir plus bas) | `mode=pause` |
| `title` | `Examen` | Titre dans la bannière | `title=Examen%20de%20réseaux` |
| `mnemo` | *(vide)* | Mnémonique du cours | `mnemo=RES5` |
| `logo` | `esi` | `esi` = logo HE²B ESI, `none` = aucun, sinon lien d'une image (Dropbox, Drive… convertis automatiquement). Une image importée depuis un fichier reste sur l'ordinateur et n'est pas mise dans le lien | `logo=https://…/info.png` |
| `start` | *(vide)* | Heure de début `HH:MM`. Vide = heure d'ouverture de la page | `start=08:30` |
| `end` | *(vide)* | Heure de fin `HH:MM`. Vide = début + `dur` | `end=11:30` |
| `dur` | `120` | Durée en minutes, utilisée si `end` est vide | `dur=90` |
| `leave` | `+30` | Sortie autorisée : `+N` = N min après le début, `HH:MM`, ou vide = jamais | `leave=09:15` |
| `sec` | `0` | Afficher les secondes (`1`/`0`) | `sec=1` |
| `consignes` | *(exemple)* | Texte des consignes (mise en forme : voir guide utilisateur) | `consignes=-%20**GSM**%20éteint` |
| `faq` | *(exemple)* | FAQ : lignes `? question` suivies de la réponse | |
| `faqNew` | `60` | **Secondes** pendant lesquelles une question ajoutée reste en rouge avec « NOUVEAU » (0 = jamais). Ancien `faqNewTime` (minutes) accepté et converti | `faqNew=120` |
| `layout` | `alternate` | `alternate` = consignes (toutes leurs pages) puis FAQ (toutes ses pages), en plein écran ; `split` = côte à côte | `layout=split` |
| `consignesTime` | `20` | Secondes d'affichage de **chaque page** de consignes | `consignesTime=30` |
| `faqTime` | `20` | Secondes d'affichage de **chaque page** de FAQ. Ancien `faqDelay` accepté | `faqTime=15` |
| `cols` | `2` | Colonnes (`1` ou `2`) quand une carte prend toute la largeur (mode `alternate`, ou une seule carte) | `cols=1` |
| `leaveMsg` | `Vous êtes libre de partir !` | Message affiché à l'heure de sortie | |
| `endMsg` | `Épreuve terminée !` | Message affiché à la fin | |
| `warn` | `15` | Minutes restantes → orange | `warn=10` |
| `alert` | `5` | Minutes restantes → rouge | `alert=2` |
| `theme` | `light` | `light`, `dark` ou `auto` | `theme=dark` |
| `accent` | `#1f8fb0` | Couleur principale (`%23` = `#` dans une URL) | `accent=%23c0392b` |
| `hide` | *(vide)* | Éléments à cacher, séparés par des virgules : `logo, mnemo, title, clock, start, end, leave, consignes, faq` | `hide=clock,faq` |
| `zoom` | `1` | Zoom général (0.5 à 2) | `zoom=1.2` |
| `tz` | `1` | Zoom du texte des consignes/FAQ | `tz=0.9` |
| `config` | *(vide)* | Lien de partage d'un fichier JSON : Dropbox, Google Drive/Docs, OneDrive, GitHub, Gist, GitLab, Nextcloud, ou lien direct (converti automatiquement) | `config=https://www.dropbox.com/…/exam.json?dl=0` |
| `pad` | *(vide)* | Lien d'un Framapad / Etherpad (contenu en JSON). Prioritaire sur `config` | `pad=https://hebdo.framapad.org/p/exam-res5` |
| `sync` | `60` | Relecture de `config` toutes les N secondes (0 = jamais) | `sync=30` |

## Valeurs par défaut du mode pause

`title=Pause`, `dur=15`, `leave=` (pas de message de sortie), `sec=1`, `warn=2`, `alert=1`,
`endMsg=Fin de la pause, on reprend !`, pas de FAQ, consigne courte.

## Noms alternatifs acceptés

Pour rester compatible avec ExamHours et être tolérant :
`endTime`→`end`, `leaveTime`→`leave`, `manualScale`→`zoom`, `consigne`/`instructions`→`consignes`,
`mnemonique`/`course`→`mnemo`, `duration`/`duree`→`dur`, `debut`→`start`, `fin`→`end`, `sortie`→`leave`,
`titre`→`title`, `textZoom`→`tz`, `seconds`/`secondes`→`sec`, `url`/`url-config`→`config`, `framapad`/`etherpad`→`pad`.
Les noms ne tiennent pas compte des majuscules.

## Formats d'heure acceptés

`08:30`, `8:30`, `8h30`, `0830`, `14h`.

## Format JSON (pad ou fichier partagé)

```json
{
  "title": "Examen de réseaux",
  "end": "11:30",
  "consignes": ["- texte en **markdown**", "- {rouge|important}"],
  "faq": [{ "question": "Question ?", "reponse": "Réponse." }]
}
```

`consignes` peut aussi être un seul texte, `faq` un texte `? question` + réponse. Voir le guide utilisateur § 7.

## Priorité

```
défauts  <  défauts du mode  <  fichier (config=)  <  pad (pad=)  <  paramètres du lien  <  modifications locales
```

Exemple : le pad dit `end: 11:30`, le lien dit `end=11:45`, le surveillant a mis `11:50` dans son panneau → l'écran affiche **11:50**, uniquement chez ce surveillant.

## Écrire ces réglages en JSON (pad, fichier partagé)

Guide pas à pas pour quelqu'un qui n'a jamais écrit de JSON : [format-json.md](format-json.md).
Dans l'application : ⚙ → *Configuration partagée* → **📘 Comment écrire le JSON ?** (avec un bouton « Vérifier mon JSON »).
