# P06 — Triage consolidé et plan de correction

**Agent :** A0  
**Entrées :** rapports P01 à P05.

Consolide les findings, supprime les doublons uniquement lorsque la cause racine est commune, conserve les références croisées et attribue un ID stable `LIB-SEC-xxx`, `LIB-DATA-xxx`, `LIB-UI-xxx`, `LIB-QUAL-xxx`.

Pour chaque finding : sévérité, confiance, preuve, scénario, impact, domaine, owner, dépendances, critère d'acceptation, test, rollback, estimation et statut.

Classe P0/P1/P2/P3. Propose un ordre topologique de correction. Les incertitudes restent explicitement `NEEDS_CONFIRMATION`.

Aucun changement de code.

**Livrables :** `06-findings-register.csv`, `07-correction-plan.md` et décision de lancement. Ne lance pas de correction P0 sans approbation explicite.
