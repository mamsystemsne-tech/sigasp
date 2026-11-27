# MIG-086 — provenance du shell vertical `layout4`

## Correspondance

- Source : `TEMPLATE/gull/html/src/layout4/`, 93 pages HTML.
- `blank.html` utilise `layout-sidebar-vertical sidebar-full`; les styles source ouvrent le panneau latéral de 240 px et réservent la largeur principale au contenu. La cible large de `AppShell` conserve cette structure avec un panneau de 260 px.
- Les 93 fichiers sont rattachés aux routes d’écran existantes dans `route-matrix.json`. Les noms de dashboard ont été rapprochés des variantes `dashboard.v1` à `dashboard.v4`; éditeur, assistant à étapes et tags pointent vers leurs routes dédiées.
- Il s’agit d’une correspondance de provenance et de shell, pas d’une validation visuelle des 93 écrans ni d’une migration fonctionnelle supplémentaire.

## Validation

- Test de provenance `layout4-provenance.test.mjs` : PASS; 93/93 sources référencées.
- Tests ciblés de traçabilité et de shells (`html-reference-traceability`, `layout-migration`, `layout3-special-pages`, `layout4-provenance`) : PASS, 11/11.
- Tests complets : PASS, 172/172; lint : PASS; build : PASS, 115 routes générées; `git diff --check` : PASS (avertissements LF/CRLF uniquement).
- Revue visuelle responsive des largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : toutes les pages layout4 ont une destination de provenance, mais aucune preuve visuelle page par page n’est revendiquée.
