# Note d'implémentation SYSCOHADA

Le moteur SIGASP ne doit pas figer arbitrairement les comptes dans le code.
Les paramètres comptables sont portés par les règles :
- event_type
- journal_code
- debit_account
- credit_account

Le mapping définitif doit être validé par rapport au guide d'application
SYSCOHADA présent dans les sources du projet et par la fonction comptable.
