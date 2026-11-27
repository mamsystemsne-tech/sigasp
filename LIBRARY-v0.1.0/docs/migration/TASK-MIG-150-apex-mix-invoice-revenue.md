# MIG-150 - serie Revenue reelle dans Apex Mix

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/charts.apexMixCharts.html`, deuxieme panneau multi-axes; son script historique contient les series Income, Cashflow et Revenue.
- Cible : `/charts/apex-mix`, deuxieme panneau Apex Mix.
- Source metier : factures `paid` du proprietaire authentifie, agregees par mois d emission sur l annee courante.

## Lot

- Le panneau est renomme ? ventes facturees ? et utilise une seule courbe de montants factures payes.
- La courbe n est pas presentee comme revenu comptable, tresorerie, cashflow ou donnees boursieres. Les trois autres panneaux gardent leurs etats sans donnees.

## Validation

- Tests cibles : PASS, 3/3 (`apex-html-migration.test.mjs`, `dashboard-v1-sales.test.mjs`); suite complete : PASS, 197/197; lint : PASS; build production : PASS, 116 routes.
- Revue visuelle authentifiee aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente.

## Statut

PARTIAL : seul le panneau de ventes est lie a des factures reelles; les autres series et la revue visuelle restent ouverts.
