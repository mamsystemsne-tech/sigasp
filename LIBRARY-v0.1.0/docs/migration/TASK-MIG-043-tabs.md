# MIG-043 — Onglets Gull HTML

| Source Gull | Route cible | Variantes préservées |
| --- | --- | --- |
| `TEMPLATE/gull/html/src/tabs.html` | `/uikits/tabs` | Classiques, menu, icônes et pilules |
| `TEMPLATE/gull/html/src/bootstrap-tab.html` | `/uikits/bootstrap-tabs` | Navigation Bootstrap et panneaux d’onglets |

Les deux pages restent distinctes, chacune sous authentification serveur. Les interactions locales sont accessibles au clavier (flèches, Home, End), les tabs exposent les rôles ARIA, et leurs panneaux ne contiennent que du contenu illustratif.

## Validation

- Test ciblé : **PASS**, 7/7 ; suite web : **PASS**, 142/142 ; `npm.cmd run lint` : **PASS** ; `git diff --check` : **PASS**.
- Revue navigateur authentifiée et responsive aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : à effectuer.
- Statut **PARTIAL** jusqu’à validation comportementale et visuelle réelle. Le build de production n’a pas été exécuté pour ce lot.
