# MIG-059 — variantes Gull de panneaux repliables

## Source et cible

- Source HTML : `TEMPLATE/gull/html/src/collapsible.html` (commandes à gauche/droite, disclosures indépendants et imbriqués, cartes).
- Cible existante : `/uikits/accordions`, étendue dans `apps/web/components/ui-kit/AccordionsPage.jsx`.
- Le contenu présente les motifs de disclosure de la même famille de composants ; il ne crée pas une route supplémentaire.

## Changements

- Ajout de disclosures natifs `<details>/<summary>` indépendants, imbriqués et présentés en cartes.
- Contrôles natifs clavier et références de provenance dans la matrice et le test HTML.

## Validation

- Tests ciblés `node --test apps/web/html-reference-traceability.test.mjs apps/web/ui-kit-migration.test.mjs` : PASS, 3/3.
- Suite web `npm.cmd test` : PASS, 154/154.
- `npm.cmd run lint` : PASS.
- `npm.cmd run build` : PASS ; 103 pages générées.
- `git diff --check` : PASS après actualisation (avertissements LF/CRLF uniquement).
- Revue visuelle responsive : ouverte.

## Écarts

- Les animations et commandes Bootstrap historiques ne sont pas reprises ; les interactions natives gardent leur sémantique accessible.
