# TASK-MIG-014 — Formulaires de base Gull vers LIBRARY

## Correspondance

| Référence Gull | Route LIBRARY | Résultat |
|---|---|---|
| `TEMPLATE/gull/Gull-layout-sidebar-large/src/app/views/forms/basic-form/basic-form.component.html` et `.ts` | `/forms/basic` | Source Angular principale large |
| `TEMPLATE/gull/Gull-layout-sidebar-compact/src/app/views/forms/basic-form/basic-form.component.html` et `.ts` | `/forms/basic` | Paire compacte ; HTML/TS identiques aux sources larges |
| `TEMPLATE/gull/html/src/form.basic.html` | `/forms/basic` | Référence HTML historique complémentaire |

## Structure et écarts

- La page reprend les deux panneaux de champs, les switches, les variantes de cases à cocher et les groupes radio.
- Les libellés sont associés à leurs contrôles ; les groupes de choix utilisent des légendes et les switches exposent le rôle natif `switch`.
- La validation est locale au navigateur. Les boutons ne soumettent pas de requête et l’action d’effacement reste locale.
- Le champ de carte bancaire est omis afin que cette page de démonstration ne sollicite pas de donnée financière.
- Aucune persistance métier n’est définie par la référence ; aucun message ne prétend qu’une donnée a été enregistrée.
- Le contrôleur Gull déclenche un succès toastr statique après temporisation, sans enregistrement réel ; LIBRARY ne reprend pas ce succès trompeur et ne soumet pas de données.
- Les variantes Angular large/compact ont été comparées directement, en plus de l’export HTML historique.
- L’accès utilise le layout protégé partagé. Aucun code runtime n’est importé de `TEMPLATE/`.
- Les titres des panneaux et options de couleur sont localisés en français ; les classes et variantes visuelles restent alignées sur les références Gull large et compacte et l’export `form.basic.html`.

## Validation

- `npm test` : **PASS**, 53 tests, dont tests de structure, référence Gull, route, menu, layout protégé et omission de la carte bancaire.
- `npm run lint` : **PASS**.
- `npm run build` : **PASS** ; `/forms/basic` est rendue dynamiquement derrière le layout protégé.
- Accès anonyme : **PASS**, redirection vers `/login?reason=unauthenticated`.
- Parcours navigateur authentifié : **PASS**, validation locale, effacement des champs, 7 switches, 14 cases et 14 radios visibles ; aucune requête de mutation déclenchée.
- Responsive navigateur authentifié après localisation : **PASS**, aucun débordement horizontal à 360, 390, 768, 1024, 1440 et 1920 px.
- Le compte temporaire de vérification a été supprimé après le parcours ; serveur local arrêté.
- La structure a été inspectée à 1440 px ; la parité pixel-perfect n’est pas revendiquée.

## Statut

`MIGRATED — structure, contrôles locaux, protection, tests et responsive authentifié validés ; aucune soumission métier n’est revendiquée.`
