# MIG-072 — galerie de listes de widgets

## Correspondance

- Source : `TEMPLATE/gull/html/src/widget-list.html` et son script `TEMPLATE/gull/html/src/assets/js/widget-list.js`.
- Cible : `/widgets/list`, page protégée `apps/web/app/(protected)/widgets/list/page.js` et composant `apps/web/components/widgets/WidgetListsPage.jsx`.
- La page reste distincte de `/widgets/app` et `/uikits/lists` : elle regroupe les listes/indicateurs du dashboard Gull (tâches, membres, stats, profits auteurs, mises à jour, ventes, journal et activités).

## Données et comportement

- Les valeurs d’exemple, profils, transactions, commandes, paiements et utilisateurs sont omis ; chaque groupe expose un état vide accessible jusqu’à connexion d’une véritable source LIBRARY.
- Le script Gull n’implémente que les formatteurs de séries du graphique. Les menus d’export/import/save/update et actions sans destination ne sont pas présentés comme opérations actives.
- La mise en page utilise une grille responsive et des titres/sections sémantiques.

## Validation

- Test ciblé (`node --test widget-lists-migration.test.mjs legacy-route-aliases.test.mjs`) : PASS, 7/7.
- Suite web (`npm.cmd test`) : PASS, 160/160.
- Lint (`npm.cmd run lint`) : PASS.
- Build (`npm.cmd run build`) : PASS, 106 routes générées.
- `git diff --check` : PASS; avertissements de conversion LF→CRLF sur des fichiers modifiés préexistants.
- Revue visuelle aux largeurs demandées : non effectuée.

## Statut

PARTIAL : structure et traçabilité vérifiées automatiquement ; contrôle visuel responsive et comparaison réelle navigateur restent nécessaires.
