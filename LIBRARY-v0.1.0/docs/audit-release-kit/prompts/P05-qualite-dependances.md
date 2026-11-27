# P05 — Audit tests, build, lint et dépendances

**Agent :** A5  
**Mode :** audit ; commandes non destructives uniquement.

Depuis un checkout propre, documente versions runtime et exécute dans l'ordre :
1. `npm ci`
2. scripts de lint/test déclarés dans les manifests réels
3. génération Prisma
4. build de production
5. audit des dépendances
6. tests d'intégration sur DB jetable, si disponible
7. vérification packaging/artefact.

Ne suppose pas qu'une commande existe : inspecte `package.json`. N'utilise pas `npm audit fix` ni `--force`. Si une commande nécessite un service absent, marque `BLOCKED` et indique la précondition.

Pour les vulnérabilités, rapporte package, version, chemin transitif, advisory, portée prod/dev, exploitabilité contextualisée, version corrigée et risque de mise à jour.

**Livrable :** `05-quality-dependencies.md`, logs expurgés et tableau des contrôles.
