# Audit frais des sources Gull et de la matrice — 2026-11-16

## Références et méthode

- Références comparées : `TEMPLATE/docs/SOURCE-MANIFEST.json`, `ROUTE-MAP.json`, `IMPLEMENTATION-INVENTORY.json`, `ASSET-MANIFEST.json`, `API-CONTRACTS.md`; HTML sous `TEMPLATE/gull/html/src/`; routes et fichiers cibles du worktree.
- La matrice racine reste la source de suivi actuelle. Les manifestes historiques sous `TEMPLATE/docs/` ne sont pas traités comme preuves de l’état de `apps/`.
- Comptage frais : 467 fichiers HTML Gull; 104 routes dans `docs/migration/route-matrix.json`; 465 chemins source HTML uniques référencés; aucun chemin source référencé ni fichier cible de matrice manquant.
- `index.html` et `landing.html` sont les deux sources HTML non reliées à une route applicative, conformément à la décision MIG-081 d’exclure les pages marketing.

## État courant de la couverture

- 34 routes sont au statut `ui-structure-migrated-validation-pending`.
- 27 routes sont au statut `migrated-partial-*`; leurs ecarts sont enumeres par route.
- 58 validations conservent un marqueur `visual...pending`; les preuves visuelles restent a examiner route par route.
- `/cart` et `/checkout` sont des récapitulatifs de panier persistants owner-scoped (MIG-205). Ils restent partiels : prix/devise/livraison/paiement absents, E2E et revue visuelle en attente.
- Playwright 1.65.0 et son navigateur Chromium v1254 sont installés. Le parcours radar et panier a été exécuté sur ce moteur.

## Écarts de preuve et limites

- La migration `20261111180000_cart_items` est appliquée. PostgreSQL LIBRARY est sain sur `localhost:5433`; le port 5432 reste réservé à un autre conteneur et n’a pas été interrompu.
- MIG-205 : tests ciblés 6/6, suite web 231/231, ESLint et build 117 routes PASS; parcours Playwright panier assertions PASS sur six largeurs et aucune fixture E2E résiduelle. Comparaison visuelle Gull-vers-cible encore en attente; runner Windows resté actif après ses assertions.
- MIG-206 : les cinq editions HTML radar partagent trois panneaux. Captures source/cible inspectees a 360 et 1440 px; placer les tableaux sous les radars corrige la compression desktop. Playwright authentifie sur six largeurs : trois tables, aucun debordement, fixtures nettoyees; runner interrompu apres assertion (PARTIAL). Les shells complets layout1/2/3/4 attendent leur revue visuelle.
- MIG-207 : le catalogue et la fiche produit owner-scoped ont été testés avec un produit temporaire aux six largeurs; captures 360/1440 inspectées. Le prix, la devise, l’achat et la comparaison visuelle exhaustive des cinq sources restent sans preuve ou contrat.
- MIG-208 : les 36 routes statiques encore marquées validation UI pending renvoient HTTP 200 et passent le contrôle de débordement aux six largeurs. `/uikits/tree` a nécessité un correctif `min-w-0`; ses tests et le build sont verts. Les statuts globaux restent ouverts pour la comparaison visuelle et les interactions propres à chaque page.
- Les données Gull de démonstration ne sont pas une source de vérité commerciale. Aucun prix ou moyen de paiement n’a été inventé pour débloquer checkout.
- Les sources sous `TEMPLATE/` sont demeurées intactes.

- MIG-209 : /uikits/progress a ses valeurs et groupes corriges, 49 barres verifiees sur cinq editions Gull, controles a six largeurs, revue source/cible 360/1440; runner interrompu apres assertion (PARTIAL). Statut mis a jour dans la matrice; les shells complets restent une preuve separee.

- MIG-210 : les cinq editions typographiques partagent les cinq familles, deux citations et trois styles d'affichage. Source/cible de base comparees a 360/1440; test navigateur sur six largeurs et suite/lint/build PASS. Shells layout1/2/3/4 restent en revue; statut partiel.
