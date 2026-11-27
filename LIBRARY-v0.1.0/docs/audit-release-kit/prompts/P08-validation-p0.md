# P08 — Validation indépendante des corrections P0

**Agent :** A7  
**Mode :** validation indépendante.

Pour chaque finding P0 corrigé, lis le rapport initial, le diff, le test et le critère d'acceptation. Reproduis le défaut sur le commit antérieur si disponible, puis vérifie le comportement corrigé sur un checkout propre.

Rejoue les tests et vérifie les scénarios négatifs (utilisateur non propriétaire, rôle insuffisant, session expirée, entrée invalide, limite dépassée, etc. selon le finding). Vérifie que le patch n'a pas neutralisé un contrôle ou affaibli un test.

Attribue `RESOLVED`, `PARTIAL`, `REOPENED` ou `BLOCKED`, avec commandes, environnement et preuves. Aucun P0 ne peut être fermé sur la seule déclaration du correcteur.

**Livrable :** rapport indépendant P0 et recommandation de poursuivre ou stopper.
