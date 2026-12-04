# Guide utilisateur

Ce guide est pour les **enseignants** (qui préparent l'affichage) et les **surveillants** (qui l'affichent dans un local).

## 1. Ouvrir Screen Timer

- **En ligne** : ouvrez le lien reçu (GitHub Pages ou GitLab Pages).
- **Sans Internet** : double-cliquez sur `screen-timer.html` (par exemple depuis une clé USB).

Mettez ensuite en **plein écran** : touche **F**, double-clic sur l'écran, ou bouton ⛶.

Les boutons apparaissent en bas à droite **quand vous bougez la souris**, puis disparaissent (le curseur aussi) pour que l'écran reste propre pendant l'examen.

## 2. Ce qui est affiché

```
┌────────────────────────────────────────────────────────────────────────────┐
│ LOGO  RES5          TEMPS RESTANT   │ HEURE │ DÉBUT │  FIN  │ SORTIE DÈS │  ← bannière
│       Examen            0:48        │ 10:42 │ 08:30 │ 11:30 │   09:00    │
├────────────────────────────────────────────────────────────────────────────┤
│                    Vous êtes libre de partir !                             │  ← bande verte (après l'heure de sortie)
├────────────────────────────────────────────────────────────────────────────┤
│ CONSIGNES  (puis FAQ, à tour de rôle)                                      │  ← texte : tout le reste de l'écran
│ - Éteignez vos GSM…                                                        │
└────────────────────────────────────────────────────────────────────────────┘
```

- **Avant le début** : « L'épreuve commence dans … ».
- **Pendant** : temps restant. Orange à 15 min de la fin, rouge à 5 min (réglable).
- **30 min après le début** (réglable) : une bande verte « **Vous êtes libre de partir !** » apparaît sous la bannière.
- **À la fin** : « Épreuve terminée ! » (texte réglable).

Le texte des consignes et de la FAQ **s'adapte tout seul** à la place disponible : même avec beaucoup de texte, tout reste visible

**Texte long : des pages.** Si les consignes ou la FAQ ne tiennent pas à une taille bien lisible, elles sont
découpées en **pages** (indiquées « page 1/3 » et par des points en bas de la carte). En plein écran, le texte est
sur **2 colonnes**. Ordre en mode *Alterner* : consignes page 1, 2, 3…, puis FAQ page 1, 2…, puis on recommence.
Chaque page reste affichée le nombre de **secondes** choisi (⚙ → *Affichage Consignes / FAQ*).
Le bouton **⏸ Pause** (ou **P** / **espace**) arrête le défilement : pratique quand on explique une consigne.
Changer un réglage ne ramène plus au début : l'écran reste sur la page affichée.
Une question ajoutée à la FAQ s'affiche tout de suite (sauf en pause : un bandeau rouge « Nouvelle question » apparaît).
et les heures gardent leur taille. Le compte à rebours est dans la bannière, au milieu : toute la place en dessous est pour le texte. S'il y a vraiment beaucoup de texte, la bannière se réduit un peu.

## 3. Raccourcis clavier

| Touche | Action |
|---|---|
| **F** ou double-clic | Plein écran |
| **C** | Ouvrir / fermer la configuration |
| **+** / **−** / **0** | Agrandir / réduire / réinitialiser le texte |
| **P** ou **espace** (ou bouton ⏸ Pause) | Arrêter / relancer le défilement des pages (consignes et FAQ) : l'écran reste sur la page affichée |
| **→** ou **N** (ou clic sur une carte) | Page suivante |
| **←** | Page précédente |
| **H** | Aide |
| **Échap** | Fermer |

## 4. Configurer (touche C ou bouton ⚙)

Le panneau s'ouvre à droite ; l'écran à gauche montre le résultat **en direct**.

| Section | Contenu |
|---|---|
| Horaire | Mode (examen / pause), début, fin, durée, sortie autorisée (`+30` = 30 min après le début, ou une heure `09:00`, ou vide = pas de message), secondes. Boutons **Commencer maintenant**, **Fin +5 min**, **Fin −5 min** |
| Bannière | Mnémonique, titre, **logo** (logo ESI, aucun, lien d'une image, ou fichier PNG/JPG glissé ou importé), éléments à afficher ou cacher |
| Affichage Consignes / FAQ | **Alterner en plein écran** ou **côte à côte** ; **1 ou 2 colonnes** ; **secondes par page** pour les consignes et pour la FAQ (20 s par défaut) ; boutons ‹ ⏸ › |
| Consignes | Le texte, avec la barre de mise en forme |
| FAQ rotative | Questions/réponses, durée de l'étiquette « NOUVEAU » (en secondes) |
| Messages | Texte « libre de partir », texte de fin, seuils orange/rouge |
| Affichage | Thème clair/sombre, couleur, zoom général, zoom du texte |
| Configuration partagée | Lien d'un fichier JSON (Dropbox, Drive…) et/ou d'un pad (voir § 7) |
| Partager | Lien à envoyer aux surveillants |


## 5. Mettre le texte en forme

Sélectionnez du texte puis cliquez sur un bouton (ou tapez les symboles vous-même) :

| Bouton | Résultat | Ce qui est écrit |
|---|---|---|
| **G** (Ctrl+B) | **gras** | `**gras**` |
| *I* (Ctrl+I) | *italique* | `*italique*` |
| S (Ctrl+U) | souligné | `__souligné__` |
| B | ~~barré~~ | `~~barré~~` |
| Sur | surligné | `==surligné==` |
| ● couleurs | texte en couleur | `{rouge\|texte}` (rouge, orange, vert, bleu, violet, gris) |
| 🎨 | n'importe quelle couleur | `{#0a7f3f\|texte}` |
| Taille ▾ | taille comme dans Word : 8, 10, 12, 14, 16… | `{16\|texte}` |
| T | titre | `# Titre` |
| • / 1. | listes | `- élément` / `1. élément` |
| ❝ | encadré important | `> texte` |
| ⌫ | enlève la mise en forme de la sélection | |

Recliquer sur un bouton quand la sélection est déjà mise en forme **retire** la mise en forme.
Les styles se combinent : `{20|{rouge|**Calculatrices interdites**}}`.

**Taille** : 12 = taille normale du texte. Comme le texte s'adapte automatiquement à l'écran (projecteur, portable…),
la taille est **relative** : 24 = deux fois plus grand que le reste, 9 = un peu plus petit. Choisir 12 sur un texte
déjà agrandi lui rend sa taille normale.

**FAQ** : une question par ligne commençant par `?`, la réponse en dessous :

```
? Puis-je aller aux toilettes ?
Oui, une personne à la fois.
? J'ai terminé, que faire ?
Remettez votre copie au surveillant.
```

## 6. Le déroulement complet d'un examen (2 liens, 2 rôles)

Il y a **deux liens différents**, qui ne vont pas aux mêmes personnes :

| Lien | Exemple | Qui l'a ? | Pour quoi faire |
|---|---|---|---|
| **Lien du timer** | `https://<groupe>.gitlab.io/screen-timer/?config=https%3A%2F%2Fhebdo.framapad.org%2Fp%2Fexam-res5` | **Tous les surveillants** | L'ouvrir sur le PC du local branché au projecteur |
| **Lien du pad** | `https://hebdo.framapad.org/p/exam-res5` | **L'enseignant** (et ceux qui ont le droit de modifier) | Écrire / corriger les consignes et la FAQ |

Le lien du timer **contient** l'adresse du pad (après `config=`). Les surveillants n'ont donc besoin que d'un seul lien.

> ⚠ Le lien du timer doit être la version **en ligne** (GitLab Pages). Un lien qui commence par `file:///C:/Users/…`
> désigne un fichier sur **votre** disque dur : il ne marche sur aucun autre ordinateur.

**Avant l'examen — l'enseignant (une seule fois, ~5 minutes)**

1. Crée un pad sur <https://framapad.org> et y écrit les réglages, les consignes et la FAQ (format au § 7).
2. Ouvre le timer **en ligne**, touche **C** → section *Configuration partagée* → colle l'adresse du pad.
   Le point passe au vert et l'écran affiche le contenu du pad.
3. Section *Partager* → **Copier le lien** → l'envoie aux surveillants (mail, Teams…).

**Au début de l'examen — chaque surveillant**

1. Ouvre le lien reçu sur le PC du local, touche **F** (plein écran). C'est tout.
2. Si son local commence en retard : touche **C** → *Début* (ou **Commencer maintenant**). Ne change que chez lui (§ 8).

**Pendant l'examen — l'enseignant passe dans les locaux**

1. Un étudiant pose une question utile à tous → l'enseignant ouvre **le pad** (sur son GSM ou son portable)
   et ajoute la question et la réponse dans la partie `=== faq`.
2. Etherpad enregistre tout seul. En moins de `sync` secondes (60 par défaut), **tous les écrans** affichent la nouvelle question.
   Personne n'a rien à faire dans les locaux.
3. Plusieurs enseignants peuvent modifier le pad en même temps (c'est le principe d'Etherpad). Il suffit de leur
   donner l'adresse du pad (elle est aussi visible dans le panneau, section *Configuration partagée*).

Sans pad, ça marche aussi : l'enseignant règle tout dans le panneau et partage le lien. Les consignes sont alors
**dans** le lien (lien très long) et ne peuvent plus changer pendant l'examen.

## 7. Format du pad / du fichier partagé : JSON

Le contenu du pad (ou du fichier Dropbox, Drive…) s'écrit en **JSON**. Le plus simple : réglez tout dans le panneau,
puis **Partager → Copier au format JSON**, et collez le résultat dans le pad. Exemple :

```json
{
  "title": "Examen de réseaux",
  "mnemo": "RES5",
  "start": "08:30",
  "end": "11:30",
  "consignes": [
    "- **Éteignez** vos GSM",
    "- Calculatrices {rouge|interdites}"
  ],
  "faq": [
    { "question": "Puis-je aller aux toilettes ?", "reponse": "Oui, accompagné d'un surveillant." },
    { "question": "Question 3 : erreur dans l'énoncé ?", "reponse": "Oui, lire 192.168.1.0/24 au lieu de /25." }
  ]
}
```

Règles du JSON :
- tout est entre `{ }` ; chaque ligne est `"clé": valeur`, séparée de la suivante par une **virgule** ;
- les textes sont entre guillemets droits `"…"` ;
- `consignes` : une liste de lignes `[ "…", "…" ]` (même mise en forme que dans le panneau) ;
- `faq` : une liste de `{ "question": "…", "reponse": "…" }`.

On peut ne mettre que ce qu'on veut changer : `{ "faq": [ … ] }` seul ne modifie que la FAQ.

La page est tolérante : une virgule en trop, des guillemets “ ” ou une ligne `// commentaire` sont acceptés.
Si le JSON est vraiment faux, le panneau affiche **« JSON invalide (ligne 5) »** et l'écran garde la dernière version correcte.
(L'ancien format texte `title: …` / `=== consignes` est encore lu, pour compatibilité.)

L'adresse du pad peut être copiée telle quelle depuis la barre du navigateur (même avec `?lang=fr` à la fin).
Pour un fichier, voir § 7 bis.

### 7 bis. Fichier partagé (Dropbox, Google Drive, OneDrive, GitHub…)

Dans **Configuration partagée → Fichier partagé**, collez le **lien de partage** d'un fichier `.json`
(partagé en « toute personne disposant du lien »). La page reconnaît le service et convertit le lien pour lire
le contenu brut : Dropbox, Google Drive, Google Docs, OneDrive/SharePoint, GitHub, Gist, GitLab, Nextcloud, Pastebin,
ou n'importe quel lien direct. Le service reconnu et l'adresse réellement lue sont affichés sous le champ.
Si un fichier **et** un pad sont donnés, le pad l'emporte pour les paramètres présents dans les deux.

**À savoir** : Framapad limite le nombre de lectures par adresse IP (environ 10 par minute et demie). Si beaucoup de
locaux de la même école lisent le même pad, certains écrans peuvent se mettre à jour avec un peu de retard
(la dernière version reste affichée en attendant). Avec plus de 5 ou 6 locaux, mettez `sync` à 120.

## 8. Surveillant : ajuster sans déranger les autres

L'examen a commencé 10 minutes en retard dans votre local ? Touche **C** → changez **Début** (ou **Commencer maintenant**).

- La modification est gardée **uniquement sur votre ordinateur** (même après un rafraîchissement).
- Le lien partagé n'est **pas** modifié : les autres locaux ne sont pas touchés.
- Un point orange ● indique chaque valeur modifiée localement ; le bouton ↺ à côté la remet comme dans le lien.
- **Annuler toutes mes modifications locales** remet tout comme dans le lien.
- Si l'enseignant modifie le pad, vos modifications locales restent prioritaires sur les champs que vous avez changés.

Ordre de priorité (le dernier gagne) : valeurs par défaut → pad/JSON → lien → **vos modifications locales**.
- ⚠ Si vous modifiez **localement** un champ qui vient du pad (par ex. les consignes), les changements du pad
  pour ce champ ne s'affichent plus sur **votre** écran. Un avertissement orange en haut du panneau le signale ;
  cliquez sur ↺ à côté du champ pour suivre à nouveau le pad.
  Le bouton **↺ Suivre le pad partout** (dans cet avertissement) le fait pour tous les champs d'un coup.
- **Figer une partie** : dans *Configuration partagée*, décochez **Horaire** (ou Bannière, Consignes, FAQ, Affichage) :
  cet ordinateur garde ses valeurs pour cette partie, même si quelqu'un la modifie dans le pad. Recochez pour suivre le pad.
- Une modification locale identique au contenu du pad est retirée automatiquement : après « Copier au format JSON »
  et collage dans le pad, c'est le pad qui commande.

## 9. Mode pause

`…/index.html?mode=pause` : titre « Pause », durée 15 min, secondes affichées, message « Fin de la pause, on reprend ! ».
Cliquez **▶ Commencer maintenant** au début de la pause. Sans consignes ni FAQ, le compte à rebours occupe tout l'écran.

## 10. Problèmes fréquents

| Problème | Solution |
|---|---|
| Le texte est trop petit | Raccourcissez les consignes, cachez la FAQ, ou mettez le zoom du texte au-dessus de 1 (une barre de défilement apparaît alors) |
| L'heure affichée est fausse | L'écran affiche l'heure de l'ordinateur : corrigez l'heure de Windows (synchronisation automatique) |
| Point rouge à côté des boutons | La configuration distante n'a pas pu être lue : vérifiez que le pad existe et que son contenu suit le format (`title: …`, `=== consignes`). L'adresse peut être copiée telle quelle depuis la barre du navigateur (même avec `?lang=fr`). La dernière version reçue reste affichée |
| Mes réglages ont « disparu » | Les modifications locales sont liées au lien exact : un lien différent = réglages différents. En navigation privée, rien n'est gardé |
| Le lien partagé ne marche pas chez les autres | Il commence par `file://` : utilisez la version en ligne |

## Écrire le JSON du pad sans connaître le JSON

Voir [format-json.md](format-json.md), ou dans l'application : ⚙ → *Configuration partagée* → **📘 Comment écrire le JSON ?**
(règles, toutes les clés, modèle à copier, bouton **Vérifier mon JSON**).

Quand l'enseignant **modifie** une valeur dans le pad, elle s'applique sur tous les écrans, **même** si un surveillant
avait changé cette valeur sur son PC (elle « force » la modification). Seule exception : les parties mises sur **OFF**
dans *Configuration partagée* (ex. Horaire décoché parce que le local a commencé en retard) gardent leur valeur locale.
