# Audit des mocks runtime

**Date :** 2026-09-04

## Résultat initial

- `apps/web/app/api/mock/` : absent.
- `apps/web/app/mock/` : absent.
- `apps/web/app/mocks/` : absent.
- `template/` : absent.

## Occurrences à qualifier

| Surface | Type | Action | Statut |
|---|---|---|---|
| `apps/api/src/database/seeds/001_development_data.js` | seed local PostgreSQL | Autorisé uniquement pour le développement documenté | À valider par intégration DB |
| `apps/web/features/dashboard/DashboardPage.jsx` | valeurs de présentation historiques des vues V3/V4 | Remplacer lorsqu’un contrat API existe | PARTIAL |
| `apps/web/app/icons/page.jsx` | catalogue statique d’icônes | Données de présentation, pas une API métier | ACCEPTÉ |
| `apps/web/tests/` | fixtures de tests | Autorisé dans les tests | ACCEPTÉ |

Aucune route mock runtime n’est actuellement exposée. Les données seed ne constituent pas une autorité de production et le mot de passe local doit rester limité au seed/documentation de développement.
