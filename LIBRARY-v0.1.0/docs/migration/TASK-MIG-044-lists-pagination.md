# MIG-044 — Listes et pagination Gull HTML

| Source Gull | Route cible | Éléments représentés |
| --- | --- | --- |
| `TEMPLATE/gull/html/src/lists.html` | `/uikits/lists` | Listes simples/sélectionnables, états actif/désactivé, variantes contextuelles et indicateurs |
| `TEMPLATE/gull/html/src/pagination.html` | `/uikits/pagination` | Tailles, alignements, états, navigation précédente/suivante et sélection de page |

Les exemples sont des libellés d’interface génériques, sans données métier. La pagination est locale et ne prétend pas paginer un jeu de données réel. Les deux écrans restent distincts sous l’authentification serveur.

## Validation

- Test ciblé : **PASS**, 7/7 ; suite complète : **PASS**, 143/143 ; `npm.cmd run lint` : **PASS** ; `git diff --check` : **PASS** (avertissements Git LF/CRLF).
- Vérification navigateur authentifiée et responsive aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : à effectuer.
- **PARTIAL** jusqu’à validation visuelle/comportementale réelle ; build production non effectué pour le lot.
