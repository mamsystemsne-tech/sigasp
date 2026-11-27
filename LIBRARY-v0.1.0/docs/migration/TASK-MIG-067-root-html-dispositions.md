# MIG-067 — disposition des 19 HTML racine non référencés

Inventaire recalculé après MIG-066 : 83/102 fichiers HTML racine sont référencés exactement par la matrice. Les 19 fichiers restants sont examinés par famille ci-dessous. Ce tri évite de créer une route artificielle pour chaque fichier de démonstration.

| Fichier(s) | Constat et suite |
| --- | --- |
| `blank.html`, `blank-rtl.html`, `blank.horizontal-bar.html`, `blank.sidebar.compact.html` | `blank.html` et `blank.sidebar.compact.html` partagent le contenu « Blank Page » et sont rattachés à `/uikits/blank` en MIG-080. Le shell horizontal est implémenté dans `AppShell` et `blank.horizontal-bar.html` rattaché à cette route en MIG-082. `blank-rtl.html` reste différé, car il ajoute une direction globale et des styles RTL qui ne sont pas encore pris en charge. |
| `calendar-two.html` | Seconde page Gull « Calendar » avec création d’événement. Candidate à `/calendar`, mais ne pas l’attribuer avant comparaison comportementale et visuelle avec l’écran persistant actuel. |
| `editor.html` | Migré au lot MIG-078 vers `/editor` avec trois zones éditables locales. Pas de runtime Quill, d’enregistrement, d’intégration externe ni de faux contenu prérempli. |
| `icon.fontawesome.html` | Source rattachée à `/icons` au lot MIG-079 : 17 équivalents sémantiques Lucide documentés ; police et glyphes restants exclus, aucune parité exhaustive revendiquée. |
| `index.html`, `landing.html` | Deux variantes de la page marketing Gull : présentation du produit, captures/démos externes, documentation et liens d’achat. Elles ne sont pas des écrans de l’application LIBRARY et restent exclues du parcours protégé (classification précisée en MIG-081). |
| `search-result.html` | Migré au lot MIG-075 vers `/search` avec recherche réelle limitée aux destinations/libellés statiques de LIBRARY ; les exemples Vue.js et les résultats commerciaux fictifs sont retirés. |
| `tables.html` | Galerie de styles tabulaires contenant des commandes/produits fictifs. Ne pas copier ces lignes dans le runtime ; une migration future devra garder les variantes de style avec états vides ou une source réelle. |
| `task-manager-2.html`, `task-manager-list.html` | Migrés comme structures distinctes au lot MIG-073 vers `/tasks/board` et `/tasks/list`. Les cartes fictives sont omises ; CRUD, recherche et affectation restent inactifs en l’absence de contrat de données. |
| `toDo.html` | Migré au lot MIG-071 vers `/todo` après lecture de `todo.script.js`, qui confirme un outil personnel en `localStorage` (ajout, coche, suppression). La portée navigateur est conservée ; aucune synchronisation serveur n’est revendiquée. |
| `weather-card.html` | Migré au lot MIG-076 vers `/widgets/weather` : six variantes de cartes, données de démo retirées et état vide jusqu’à connexion d’un fournisseur météo. |
| `widget-app.html` | La comparaison avec `layout1/widget-app.html` confirme la même famille d’écran. Elle est migrée au lot MIG-068 vers `/widgets/app`; valeurs fictives remplacées par états vides. |
| `widget-card.html` | Migré au lot MIG-074 vers `/widgets/card`, route de galerie distincte de `/uikits/cards-widget`; profils, météo, chronologie et formulaire sont présentés comme états vides jusqu’à présence de sources fiables. |
| `widget-list.html` | Migré au lot MIG-072 vers `/widgets/list` comme galerie distincte en neuf familles et états vides ; les lignes de profits, paiements, transactions, commandes et rapports restent exclues faute de source métier. |
| `widgets-statistics.html` | Migré au lot MIG-077 vers `/widgets/statistics` comme galerie dédiée en quatre familles sémantiques avec états vides. Les chiffres et séries restent omis jusqu’à disponibilité de données réelles. |

## Résultat

- Les références différées faute de contrat restent telles quelles ; `widget-list.html` est désormais migré par MIG-072 en galerie vide.
- `calendar-two.html` est désormais référencé à `/calendar` (MIG-069). Les galeries `widget-card.html`, `widget-list.html` et `widgets-statistics.html` n’ont pas de correspondance sûre ou de contrat de données et restent différées.
- Les écrans nécessitant des contrats métier sont explicitement différés plutôt que remplis avec des données fictives.
