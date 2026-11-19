# SIGASP — PLANTUML FINAL

Dossier consolidé des artefacts UML SIGASP.

## Contenu
- Architecture / contexte
- 5 Use Cases
- 7 Activities
- 3 Sequences
- 4 State Machines
- Class Diagram complet
- ERD PostgreSQL final
- Contraintes et index critiques
- Traçabilité exigences -> UML

## Décisions structurantes
1. Stock : mouvements, ledger et balances.
2. Transferts : source, transit, destination.
3. Workflow : instances, tâches, actions, délégation/escalade et audit.
4. Procurement : demande, cotation, offres, évaluation et commande.
5. Lots : lot et expiration selon le produit.
6. Finance : demande de paiement et paiement.
7. Triangulation : stock / services / revenus.
8. Offline : identifiant client unique et synchronisation idempotente.

## Convention
Les diagrammes utilisent PlantUML et les noms de domaines SIGASP.
Le dossier est une base de conception : il ne remplace pas les migrations SQL ni les tests d'intégration.
