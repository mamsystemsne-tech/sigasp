# MIG-194 - tuile Income du Dashboard V4

## Correspondance source -> cible

- Sources Gull : `TEMPLATE/gull/html/src/dashboard.v4.html`, `TEMPLATE/gull/html/src/layout1/dashboard4.html`, `TEMPLATE/gull/html/src/layout2/dashboard4.html` et `TEMPLATE/gull/html/src/layout4/dashboard4.html`.
- Les quatre sources presentent une tuile `INCOME` et des montants de demonstration identiques.
- Cible : `/dashboard/v4`, `apps/web/app/(protected)/dashboard/v4/page.js`.
- Donnees : `getPaidInvoiceSalesSummary()` filtre les factures `paid` par `ownerId`; `yearCents` est la somme exacte en centimes pour l'annee UTC courante.

## Lot

- La tuile Income affiche le total formate en dollars americains et l'annee de la periode source.
- Les autres tuiles (Approve, Transaction et Sales) ne sont pas assimilees arbitrairement a un statut ou a un total de facture.
- La synthese des ventes conserve son graphique existant. Aucun chiffre ni pourcentage Gull de demonstration n'est repris.

## Validation

- `node --test dashboard-versions-migration.test.mjs dashboard-v1-sales.test.mjs` : PASS, 10/10.
- `npm.cmd test` : PASS, 209/209.
- `npm.cmd run lint` : PASS.
- `npm.cmd run build` : PASS, 116 routes.
- Le port PostgreSQL local `localhost:5432` a ete republie le 2026-11-09 apres recreation du conteneur avec le binding Compose `127.0.0.1:5432:5432`; Prisma confirme que les huit migrations sont appliquees. La revue visuelle responsive aux largeurs 360, 390, 768, 1024, 1440 et 1920 px reste a executer avec une session connectee.

## Statut

PARTIAL : la tuile Income utilise des factures owner-scoped; les autres mesures du dashboard et la revue responsive restent en attente de leurs contrats ou de donnees locales.
