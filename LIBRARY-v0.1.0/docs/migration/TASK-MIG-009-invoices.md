# TASK-MIG-009 — Factures Gull vers LIBRARY

## Références et correspondances

- Écran Gull : `TEMPLATE/gull/html/src/invoice.html` (consultation, impression et édition)
- Contrat historique : `TEMPLATE/docs/API-CONTRACTS.md`, ressources `/invoices`
- Implémentation historique : `TEMPLATE/apps/web/features/invoice/InvoicePages.jsx` et `InvoiceCreatePage.jsx` (référence uniquement)
- Cibles : `/invoice`, `/invoice/new`, `/invoice/[id]`, protégées côté serveur
- API cible : `GET/POST /api/invoices`, `GET/PATCH /api/invoices/:id`

## Fonctionnalités migrées

- Liste paginée des factures du compte, recherche par numéro/client et filtre par statut.
- Création avec émetteur, client, date, statut, lignes, sous-total, taxe et total calculés côté serveur.
- Détail imprimable, coordonnées de facturation et mise à jour du statut.
- Persistance PostgreSQL avec montants décimaux, numéros uniques par compte et suppression en cascade du propriétaire.
- Toutes les lectures et mutations sont authentifiées et limitées au propriétaire ; les mutations exigent une origine approuvée et les entrées sont validées avec Zod.
- L’application conserve le dollar américain observé dans les références historiques. Aucun jeu de factures de démonstration n’est injecté.

## Écarts par rapport à Gull

- La liste, la recherche et le flux de création sont structurés en écrans dédiés plutôt que d’être simulés par les onglets statiques de l’exemple Gull.
- L’édition permet de modifier le statut (et l’API autorise aussi la modification du client) ; les autres champs d’une facture créée ne sont pas modifiables.
- Export PDF, envoi par e-mail, suppression, paiement et numérotation automatique ne sont pas implémentés.

## Validation

- Tests structurels/validation Zod et aliases : **PASS**, 10/10 tests ciblés (`invoice-migration.test.mjs`, `legacy-route-aliases.test.mjs`).
- Tests d’intégration PostgreSQL/HTTP : **PASS** — session et origine requises, validation des données, calculs `32.25 + 3.55 = 35.80`, numéro en doublon refusé par propriétaire mais accepté pour un autre compte, recherche/filtre, mise à jour du statut et accès non propriétaire refusé.
- Suite web : **PASS**, 106/106 tests ; lint et build de production : **PASS**.
- Parcours navigateur authentifié : **PASS** — création avec deux articles, totaux affichés et persistés, navigation au détail, impression disponible, mise à jour du statut et recherche depuis la liste.
- Responsive navigateur sur `/invoice`, `/invoice/new` et `/invoice/[id]` : **PASS**, aucun débordement horizontal aux six largeurs 360, 390, 768, 1024, 1440 et 1920 px.
- La facture QA temporaire créée dans le parcours navigateur a été supprimée et son absence en base confirmée.

## Statut

`PASS — liste, création, détail, impression, mise à jour de statut, isolation propriétaire, intégration PostgreSQL et responsive vérifiés. Export PDF, envoi e-mail, suppression, paiement et numérotation automatique restent hors périmètre documenté.`
