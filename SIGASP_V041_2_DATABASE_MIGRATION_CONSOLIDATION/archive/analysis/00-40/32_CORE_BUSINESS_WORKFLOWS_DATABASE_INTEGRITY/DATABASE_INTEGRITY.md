# Intégrité PostgreSQL

## Contraintes V032
- clés primaires UUID
- unicité des numéros et codes
- clés étrangères
- suppression CASCADE uniquement sur les lignes dépendantes
- quantités strictement positives
- coûts non négatifs
- débit/crédit exclusifs sur une ligne

## Transactions
- création demande + lignes + audit
- soumission + audit
- réception + couche de stock + audit
- sortie de stock + consommation des couches + audit
- écriture + lignes + audit

## Concurrence
Les couches de stock sont verrouillées par SELECT ... FOR UPDATE.
