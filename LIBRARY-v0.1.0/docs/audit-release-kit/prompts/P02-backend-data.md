# P02 — Audit backend, contrats API et intégrité des données

**Agent :** A2  
**Mode :** lecture seule  
**Entrée :** inventaire P01.

Audite chaque endpoint et chaque service métier. Pour toutes les opérations de lecture/écriture, vérifie authn, autorisation objet, rôle, validation, limites, erreurs et persistance.

Insiste sur :
- accès horizontal inter-comptes (BOLA/IDOR) ;
- mass assignment et champs serveur ;
- transactions, concurrence, idempotence ;
- contraintes et migrations Prisma ;
- pagination/tri/filtres bornés ;
- dates/fuseaux, devises/arrondis et statuts ;
- cohérence entre réponse API et état UI ;
- import/export, fichiers et opérations en lot.

Pour chaque constat, fournis un scénario reproductible non destructif, les fichiers/lignes, l'impact, la confiance et le test à ajouter. Sépare défaut démontré, risque plausible et manque de preuve.

**Livrable :** `02-backend-data.md` + findings au format du registre. Ne modifie rien.
