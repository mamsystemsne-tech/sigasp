# MIG-075 — résultats de recherche

## Correspondance

- Source : `TEMPLATE/gull/html/src/search-result.html`.
- Cible : `/search`, page protégée `apps/web/app/(protected)/search/page.js` et composant `apps/web/components/search/SearchResultsPage.jsx`.
- La source présente des résultats Vue.js répétés avec un nombre et un temps de réponse fictifs ; aucun script ni index de recherche n’est fourni.

## Adaptation et comportement

- La recherche filtre un catalogue statique de destinations LIBRARY existantes par titre, chemin et courte description, sans accès aux données métier.
- Normalisation Unicode pour que la recherche fonctionne avec ou sans accents ; nombre de résultats dérivé du filtrage réel.
- Chaque résultat est un lien interne. Les états avant saisie et aucun résultat sont annoncés/accessibles.
- Le périmètre d’indexation est visible dans l’écran ; aucun service externe ni résultat Vue.js n’est prétendu.

## Validation

- Tests ciblés (`node --test search-results-migration.test.mjs legacy-route-aliases.test.mjs`) : PASS, 7/7.
- Suite web (`npm.cmd test`) : PASS, 163/163.
- Lint (`npm.cmd run lint`) : PASS.
- Build (`npm.cmd run build`) : PASS, 110 routes générées.
- `git diff --check` : PASS; avertissements Git de conversion LF→CRLF sur des modifications préexistantes.
- Revue visuelle aux largeurs cibles : non effectuée.

## Statut

PARTIAL : filtrage des destinations et traçabilité testés automatiquement ; revue responsive/navigation en navigateur à effectuer.
