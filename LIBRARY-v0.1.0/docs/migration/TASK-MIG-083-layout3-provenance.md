# MIG-083 — provenance des variantes `layout3`

## Correspondance

- Inventaire source : `TEMPLATE/gull/html/src/layout3/`, 82 pages HTML avec shell horizontal.
- La variante de shell horizontal partagée est migrée en MIG-082 dans `AppShell`.
- 59 sources ont une correspondance unique par référence racine. 21 autres ont été comparées par contenu et rattachées à une route existante. `board.html` et `jsTree.html` reçoivent chacune une route dédiée en MIG-084 et MIG-085.
- Résultat : les 82 fichiers ont maintenant une référence unique dans la matrice; les deux routes ajoutées conservent des écrans distincts.

## Résultat et limites

- Le contenu n’est pas dupliqué en nouvelles routes; la cible conserve un écran par fonction, avec un shell sélectionnable.
- Chaque référence ajoutée est qualifiée « horizontal shell » et pointe vers un fichier existant dans `TEMPLATE/`.
- Ce rapprochement établit la provenance, mais ne vaut pas validation visuelle de toutes les pages sous le shell horizontal.

## Validation

- Tests de traçabilité/layout/pages (`node --test apps/web/html-reference-traceability.test.mjs apps/web/layout-migration.test.mjs apps/web/layout3-special-pages.test.mjs`) : PASS, 10/10.
- Tests web complets (`npm.cmd test`) : PASS, 171/171; lint : PASS; build : PASS, 115 routes générées; `git diff --check` : PASS.
- Revue visuelle responsive de la navigation horizontale : en attente.

## Statut

PARTIAL jusqu’aux contrôles globaux et à la revue visuelle; les deux sources restantes attendent une migration distincte.
