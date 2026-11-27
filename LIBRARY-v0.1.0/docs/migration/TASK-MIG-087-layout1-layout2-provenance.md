# MIG-087 — provenance des éditions `layout1` et `layout2`

## Correspondance

- Sources inspectées : 93 pages HTML dans `layout1` et 93 dans `layout2`.
- `layout1/blank.html` déclare `layout-sidebar-large`; `layout2/blank.html` déclare `layout-sidebar-compact`. Elles réutilisent les shells large et compact déjà présents dans `AppShell`.
- Les 186 sources sont rattachées aux écrans existants dans la matrice. `dashboard1` à `dashboard4` pointent vers les dashboards v1 à v4; `jstree.html` rejoint l’écran distinct `/uikits/tree`.
- Cette opération établit la provenance des éditions, sans revendiquer la parité visuelle de chaque page.

## Validation

- Test `layout1-layout2-provenance.test.mjs` : PASS; 186/186 sources référencées.
- Tests ciblés de traçabilité et de provenance : PASS, 4/4; suite complète : PASS, 173/173; lint : PASS; build : PASS, 115 routes; `git diff --check` : PASS (avertissements LF/CRLF uniquement).
- Vérification visuelle responsive des nouvelles correspondances : en attente.

## Statut

PARTIAL : les 186 pages ont une correspondance de provenance vers les écrans déjà migrés; la parité visuelle reste à vérifier.
