# Écrire le JSON du pad (ou du fichier partagé)

Ce guide est pour quelqu'un qui n'a **jamais écrit de JSON**. Le même guide existe dans l'application :
⚙ → *Configuration partagée* → **📘 Comment écrire le JSON ?**, avec un bouton **Vérifier mon JSON**.

> Le plus simple : réglez tout dans le panneau de l'application, puis **Partager → Copier au format JSON**,
> et collez le résultat dans le pad. Vous n'aurez ensuite qu'à modifier les textes.

## 1. Les six règles

1. Tout est entre `{` au début et `}` à la fin.
2. Une ligne = un réglage : `"clé": valeur`. Le nom de la clé est **toujours entre guillemets droits** `"`.
3. Les **textes et les heures** sont entre guillemets : `"end": "12:30"`.
   Les **nombres** et `true` / `false` s'écrivent **sans** guillemets : `"faqTime": 20`, `"sec": true`.
4. Une **virgule à la fin de chaque ligne**, sauf la dernière avant `}` ou `]`.
5. Les **listes** (consignes, FAQ) sont entre crochets `[ ]`, avec une virgule entre les éléments.
   Pour la FAQ, chaque question est un petit bloc `{"question": "…", "reponse": "…"}`.
6. Dans les textes, la mise en forme fonctionne : `**gras**`, `{rouge|texte}`, `- puce`, `{16|grand}`…
   Pour écrire un guillemet `"` dans un texte : `\"`.

On peut ne mettre **que quelques clés** : les autres gardent leur valeur par défaut.
`{ "end": "12:30" }` tout seul ne change que l'heure de fin.

## 2. Exemple complet (à copier)

```json
{
  "title": "Examen de réseaux",
  "mnemo": "RES5",
  "start": "08:00",
  "end": "12:30",
  "leave": "+30",
  "consignes": [
    "- **Éteignez** vos GSM et rangez-les dans votre sac.",
    "- Seuls un stylo et votre carte étudiant sont autorisés.",
    "- Aucune sortie pendant les {rouge|30 premières minutes}."
  ],
  "faq": [
    {
      "question": "Puis-je aller aux toilettes ?",
      "reponse": "Oui, **une personne à la fois**, accompagnée d'un surveillant."
    },
    {
      "question": "J'ai terminé, que dois-je faire ?",
      "reponse": "Remettez votre copie au surveillant avant de quitter le local."
    }
  ],
  "consignesTime": 20,
  "faqTime": 20
}
```

## 3. Toutes les clés

| Clé | À quoi ça sert | Exemple à recopier |
|---|---|---|
| `title` | Titre affiché dans la bannière | `"title": "Examen de réseaux"` |
| `mnemo` | Mnémonique du cours (au-dessus du titre) | `"mnemo": "RES5"` |
| `start` | Heure de début (HH:MM). Vide = heure d'ouverture de la page | `"start": "08:00"` |
| `end` | Heure de fin (HH:MM) | `"end": "12:30"` |
| `dur` | Durée en minutes, utilisée seulement s'il n'y a pas de fin | `"dur": 120` |
| `leave` | Sortie autorisée : "+30" (30 min après le début), une heure "09:00", ou "" (jamais) | `"leave": "+30"` |
| `consignes` | Consignes : une ligne de texte par élément entre [ ] | `"consignes": ["- GSM éteints", "- Pas de calculatrice"]` |
| `faq` | FAQ : une question et sa réponse par élément entre [ ] | `"faq": [{"question": "Toilettes ?", "reponse": "Oui, une personne à la fois."}]` |
| `consignesTime` | Secondes d'affichage de chaque page de consignes | `"consignesTime": 20` |
| `faqTime` | Secondes d'affichage de chaque page de FAQ | `"faqTime": 20` |
| `faqNew` | Secondes pendant lesquelles une question ajoutée reste en rouge « NOUVEAU » (0 = jamais) | `"faqNew": 60` |
| `layout` | "alternate" (consignes puis FAQ en plein écran) ou "split" (côte à côte) | `"layout": "alternate"` |
| `cols` | Nombre de colonnes (1 ou 2) quand une carte prend toute la largeur | `"cols": 2` |
| `mode` | "exam" (examen) ou "break" (pause) | `"mode": "exam"` |
| `sec` | Afficher les secondes : true (oui) ou false (non), sans guillemets | `"sec": true` |
| `warn` | Minutes restantes avant que le chrono devienne orange | `"warn": 15` |
| `alert` | Minutes restantes avant que le chrono devienne rouge | `"alert": 5` |
| `leaveMsg` | Message affiché quand les étudiants peuvent partir | `"leaveMsg": "Vous êtes libre de partir !"` |
| `endMsg` | Message affiché à la fin | `"endMsg": "Épreuve terminée !"` |
| `accent` | Couleur principale, en code hexadécimal | `"accent": "#1f8fb0"` |
| `theme` | "light" (clair), "dark" (sombre) ou "auto" | `"theme": "light"` |
| `logo` | "esi" (logo de l'école), "none" (aucun) ou le lien d'une image | `"logo": "esi"` |
| `hide` | Éléments à cacher, séparés par des virgules : logo, mnemo, title, clock, start, end, leave, consignes, faq | `"hide": "clock,leave"` |
| `zoom` | Zoom général (0.5 à 2) | `"zoom": 1` |
| `tz` | Zoom du texte des consignes et de la FAQ (0.5 à 2) | `"tz": 1` |

Les noms ne tiennent pas compte des majuscules (`Title` = `title`). Quelques noms français sont acceptés :
`titre`, `debut`, `fin`, `duree`, `sortie`, `colonnes`.

## 4. Erreurs fréquentes

| Erreur | Exemple faux | Correct | Que fait l'application ? |
|---|---|---|---|
| Guillemets « courbes » (copiés depuis Word) | `“title”: “Examen”` | `"title": "Examen"` | Corrigé automatiquement |
| Virgule oubliée en fin de ligne | `"title": "A"` puis `"end": "12:30"` | `"title": "A",` | Corrigé automatiquement |
| Virgule en trop après le dernier élément | `"end": "12:30",` puis `}` | `"end": "12:30"` puis `}` | Corrigé automatiquement |
| Heure sans guillemets | `"end": 12:30` | `"end": "12:30"` | Erreur, avec le numéro et le contenu de la ligne |
| Clé mal écrite | `"debutt": "08:00"` | `"start": "08:00"` | Ignorée ; le vérificateur la signale |
| Accolade ou crochet oublié | `"faq": [ {…}` sans `]` | `"faq": [ {…} ]` | Erreur, avec le numéro de ligne |

Si le pad contient une erreur, les écrans **gardent la dernière version correcte** et le panneau affiche
l'erreur (point rouge à côté des boutons). Corrigez le pad : les écrans se mettent à jour à la relecture suivante.

## 5. Quand je modifie le pad, que se passe-t-il ?

À chaque relecture (toutes les `sync` secondes, 60 par défaut), une valeur **modifiée dans le pad** s'applique
sur tous les écrans, même si un surveillant l'avait changée sur son PC. Seules les parties mises sur **OFF**
dans *Configuration partagée* (ex. *Horaire* décoché pour un local qui a commencé en retard) gardent leur valeur locale.
