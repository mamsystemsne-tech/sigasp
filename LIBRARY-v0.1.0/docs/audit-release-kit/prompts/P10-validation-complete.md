# P10 — Validation complète et indépendante de la candidate

**Agent :** A7  
**Mode :** validation indépendante sur commit candidat.

Depuis un environnement propre :
- installation lockfile ;
- lint ;
- tests unitaires et composants ;
- build production ;
- Prisma generate/validate ;
- migrations sur DB jetable depuis un état représentatif ;
- intégrations par domaine ;
- tests authz inter-comptes et RBAC ;
- E2E des parcours métier prioritaires ;
- responsive/a11y selon matrice ;
- audit dépendances ;
- extraction et smoke test du package.

Consigne pour chaque commande : version, environnement, durée, exit code, résultat et chemin du log expurgé. Marque `BLOCKED` si les préconditions manquent. N'infère aucun PASS.

Vérifie chaque finding P0/P1. Les findings P2/P3 restent visibles avec leur acceptation/plan. Produit une matrice de couverture et les risques résiduels.

**Livrable :** `08-validation-independent.md` et recommandation GO/NO-GO.
