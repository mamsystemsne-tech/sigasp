# Todo

## Priorite immediate

- remettre PostgreSQL local ou Docker Desktop en etat pour valider `npm run db:init`
- lancer le flux complet backend + frontend en environnement reel
- verifier les routes critiques avec la base effectivement disponible

## Backend

- ajouter plus de tests de service sur achats, paiements et sync
- enrichir la resolution des conflits sync au-dela de `last-write-wins`
- envisager des contraintes SQL supplementaires sur references metier
- ajouter une strategie de journalisation centralisee (rotation/aggregation) pour la production

## Frontend

- finaliser le CRUD complet avec edition/suppression sur les modules encore partiels
- affiner encore les permissions frontend avec des etats desactives ou aides contextuelles si besoin
- enrichir encore les vues de detail avec historique et indicateurs metier si besoin
- ajouter une comparaison de conflit plus lisible champ par champ (au-dela du JSON brut)
- mettre en place les tests E2E SaaS pour organisations, abonnements et navigation

## Documentation

- documenter un guide de test manuel de bout en bout
- ajouter un schema de flux sync frontend -> API
- enrichir la checklist de deploiement avec les etapes infra si besoin
- documenter la nouvelle base UI/design system Tailwind et les classes partagées

## Qualite

- verifier les performances de build frontend et la taille des bundles
- etendre la suite E2E frontend aux cas d'erreur (auth expiree, conflit offline, validations metier)
