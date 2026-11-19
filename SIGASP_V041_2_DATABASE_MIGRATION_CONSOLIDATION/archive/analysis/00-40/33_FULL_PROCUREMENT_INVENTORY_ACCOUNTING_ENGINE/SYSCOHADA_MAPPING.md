# Paramétrage SYSCOHADA

V033 introduit un moteur de règles paramétrables.

Les codes de comptes définitifs ne sont pas figés dans le moteur :
- debit_account
- credit_account
- journal_code

Ils doivent être configurés selon le plan comptable SYSCOHADA retenu par
l'organisation et validés avec le guide d'application utilisé dans le dossier source.

Le moteur garantit la structure technique :
Événement → règle → journal → écriture équilibrée.
