# V042.2 — CRITÈRES D'ACCEPTATION DATABASE

| Contrôle | Critère |
|---|---|
| Connexion | PostgreSQL joignable |
| Schéma | schéma canonique détectable |
| Migrations | chaîne applicable sans erreur |
| Contraintes | FK/UNIQUE/NOT NULL critiques présentes |
| Référentiels | données obligatoires présentes |
| SYSCOHADA | aucune donnée comptable fictive ni non officielle |
| Traçabilité | données d'audit persistables |
| Reproductibilité | résultat et horodatage conservés |

La validation dynamique doit produire des fichiers dans `reports/v042/`.
