# TASK-MIG-030 — Modales Gull vers LIBRARY

## Correspondance

| Références Gull | Route cible |
|---|---|
| `TEMPLATE/gull/Gull-layout-sidebar-large/src/app/views/ui-kits/modals/modals.component.html` et `.ts` | `/uikits/modals` |
| `TEMPLATE/gull/Gull-layout-sidebar-compact/src/app/views/ui-kits/modals/modals.component.html` et `.ts` | `/uikits/modals` |
| `TEMPLATE/gull/html/src/modals.html` | `/uikits/modals` | Référence HTML historique |

Les deux éditions concordent : dialogue basique avec sélecteur de date, confirmation, grand contenu et petite fenêtre.

## Comportements migrés

- Quatre exemples de dialogue sont ouverts par des déclencheurs distincts ; les tailles compacte, standard et large s’adaptent à l’écran.
- Le sélecteur de date utilise le contrôle HTML natif, sans importer le runtime Angular/Bootstrap ; « Save » ferme la démonstration et précise qu’aucune donnée n’est enregistrée.
- L’exemple de confirmation est explicitement non destructif : il affiche un résultat local, sans suppression ni requête.
- Dialogues modaux exposant leurs libellés, la touche Échap, le clic extérieur, un piège de tabulation, le focus initial, la restauration du focus et le verrouillage temporaire du défilement de page.
- Le long contenu est neutre et défile à l’intérieur du dialogue ; aucune donnée utilisateur fictive ni persistance n’est ajoutée.
- Titres, déclencheurs, actions, commande de fermeture et retours locaux sont localisés en français ; les quatre états et leur comportement restent distincts.

## Validation

- Parité des références, des quatre déclencheurs, états de fermeture, accessibilité et absence de mutation : **PASS**, test ciblé (`node --test apps/web/ui-kit-badges-modals-rating.test.mjs`).
- Suite web complète : **PASS**, 115/115 (`npm test --workspace @library/web`).
- Lint et build de production : **PASS** (`npm run lint --workspace @library/web`, `npm run build --workspace @library/web`).
- Protection en production : **PASS**, accès anonyme redirigé en HTTP 307 vers la connexion.
- Reprise authentifiée : **PASS** — les quatre fenêtres s’ouvrent à 360 px sans sortir du viewport, Échap ferme chacune et restaure le focus ; à 1440 px, le grand dialogue garde le focus dans la fenêtre avec navigation Tab/Shift+Tab. Les six largeurs ne débordent pas.
- Aucun écart pixel-perfect n’est revendiqué.

## Statut

`PASS — quatre dialogues, focus, fermeture clavier et responsive vérifiés en navigateur authentifié ; aucun pixel-perfect n’est revendiqué.`
