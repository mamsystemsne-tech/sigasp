# P01 — Cartographie exhaustive des modules métier

**Agent :** A1  
**Mode :** lecture seule  
**Entrée :** plan P00 approuvé.

Cartographie tous les domaines métier réellement présents dans LIBRARY. Suis chaque parcours UI → API → validation → authn/authz → logique métier → Prisma/PostgreSQL → réponse UI. Inspecte également les manifests Gull/TEMPLATE comme références historiques.

Pour chaque domaine, produis :
- objectif et périmètre ;
- routes UI/API et méthodes HTTP ;
- fichiers clés et plages de lignes ;
- modèles Prisma et relations ;
- règles métier et transitions d'état ;
- rôles, permissions et ownership ;
- dépendances internes/externes ;
- scénarios nominaux, erreurs et cas limites ;
- tests présents, manquants, skipped ;
- source Gull correspondante et écarts ;
- statut de couverture `PASS/PARTIAL/FAIL/BLOCKED`.

Ne suppose pas qu'une route présente est fonctionnelle. Ne modifie aucun fichier. Identifie explicitement les incohérences de vocabulaire ou les doublons de fonctionnalités (ex. Todo local vs tâches persistées).

**Livrables :** `01-business-inventory.md` et matrice route/parcours. Termine par les questions produit qui empêchent une conclusion fiable.
