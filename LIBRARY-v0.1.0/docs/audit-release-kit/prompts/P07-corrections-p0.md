# P07 — Exécution des corrections P0 approuvées

**Agent :** A6  
**Mode :** écriture contrôlée  
**Entrée obligatoire :** plan P06 approuvé par le propriétaire.

Traite uniquement les IDs P0 explicitement autorisés. Pour chaque ID :
1. confirme commit et reproduction ;
2. propose le patch minimal ;
3. demande validation si sécurité, schéma DB, dépendance majeure ou changement d'architecture ;
4. ajoute un test de reproduction/non-régression ;
5. implémente le correctif ;
6. exécute tests ciblés et contrôles pertinents ;
7. inspecte le diff ;
8. documente rollback, migration et risques.

N'effectue pas de modifications groupées non liées. Ne touche pas aux sources TEMPLATE/Gull. Ne supprime aucun test. Ne marque pas un finding `RESOLVED` : utilise `FIXED_PENDING_VERIFICATION`.

**Livrable :** patch/commit et `corrections/P0-<ID>.md` avec preuves.
