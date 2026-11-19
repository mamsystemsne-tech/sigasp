# Migration de `template/`

**Date :** 2026-09-04
**Décision :** `template/` n’est pas un runtime concurrent et reste absent du package officiel.

## Décision par surface

| Surface | Décision | Justification |
|---|---|---|
| Pages et composants Next.js historiques | Abandonnés comme runtime | `apps/web` est la seule application frontend déclarée dans les workspaces. |
| Routes et services API | Non migrés depuis `template/` | `apps/api` possède les contrôleurs, services, repositories et migrations officiels. |
| Assets Gull | Conservés dans `assets/` et servis via `apps/web/public/gull-assets` | Les sources originales restent auditables et les chemins runtime sont centralisés. |
| Historique de migration | Conservé sous `.migration/` et `docs/` | Traçabilité sans seconde application exécutable. |

Aucune suppression supplémentaire n’est effectuée ici : l’état Git initial contenait déjà `template/` supprimé. Toute récupération ultérieure doit être justifiée par un besoin fonctionnel identifié et migrée vers `apps/web` ou `apps/api`.
