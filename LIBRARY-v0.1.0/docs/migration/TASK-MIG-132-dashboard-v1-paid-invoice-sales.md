# MIG-132 — données réelles de ventes pour Dashboard V1

## Correspondance

- Source Gull : `TEMPLATE/gull/html/src/dashboard.v1.html` et variantes `layout1`, `layout2` et `layout4`, tableau de ventes annuel et totaux mensuel/hebdomadaire.
- Cible : `/dashboard/v1`, `apps/web/app/(protected)/dashboard/v1/page.js`.
- Données disponibles : `Invoice` Prisma, avec `ownerId`, `amount`, `issuedOn` et états `draft`, `pending`, `paid`, `void`.

## Lot réalisé

- Le total annuel, le graphique mensuel, le mois civil précédent et la semaine civile précédente sont calculés à partir des seules factures `paid` du compte connecté, regroupées selon `issuedOn` (date d’émission).
- La requête est exécutée côté serveur et filtrée par l’identité de session (`ownerId`); aucun identifiant fourni par le navigateur n’est utilisé.
- Les montants sont additionnés en centimes entiers. Le graphique expose une description accessible et indique une absence de factures réglées quand la série est vide.
- L’utilisation des factures actuellement réglées comme mesure de ventes est une adaptation métier explicite; comme le modèle n’a pas de date de règlement, le dashboard regroupe par date d’émission et le précise dans l’interface. Le modèle ne distingue pas commandes, taxes par période ou remboursements.
- Les mesures de leads, utilisateurs, commandes, dépenses, pays et produits restent en attente : aucun modèle de données LIBRARY correspondant n’existe. Aucune ligne ou valeur Gull fictive n’est introduite.

## Validation

- Tests du calcul : PASS, 2/2 (périodes UTC, statut, frontières annuelles, exactitude au centime); tests route-dashboard : PASS, 4/4.
- Suite complète : PASS, 182/182; lint : PASS; build de production : PASS, 116 routes.
- Revue visuelle réelle à 360, 390, 768, 1024, 1440 et 1920 px : non effectuée.
- Tests PostgreSQL d’isolation propriétaire : non effectués pour ce lot; la requête passe `ownerId` de session dans son filtre.

## Statut

PARTIAL : les mesures de ventes facturées sont reliées aux données utilisateur; les autres panels restent sans contrat métier et la validation visuelle/runtime reste à effectuer.
