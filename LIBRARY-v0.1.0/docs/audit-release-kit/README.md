# Kit d'audit approfondi et de préparation RC — LIBRARY

**Version du kit :** 1.0  
**Projet cible :** LIBRARY v0.1.0  
**Référence historique :** TEMPLATE / Gull  
**Langue de travail :** français  
**Mode :** audit probant, corrections contrôlées, validation reproductible.

## 1. Objectif

Ce kit organise un travail multi-agents pour :

1. auditer les modules métier de LIBRARY et leurs dépendances ;
2. vérifier les contrats fonctionnels, l'autorisation, l'intégrité des données et les parcours UI/API ;
3. classer les constats par risque et établir une traçabilité fichier/ligne/preuve ;
4. corriger les blocages prioritaires sans dégrader l'architecture cible ;
5. exécuter les validations propres, intégration, sécurité, accessibilité et régression ;
6. produire un candidat de release (RC) dont le statut repose sur des preuves fraîches.

Il ne certifie pas à l'avance que le projet est prêt. Le statut final doit être calculé à partir des résultats réellement observés.

## 2. Sources de vérité et limites

Lire d'abord `AGENTS.md` et `AGENT.md` à la racine de LIBRARY. Ces instructions gouvernent le code cible. Les instructions historiques de `TEMPLATE/` ne gouvernent pas les nouveaux fichiers LIBRARY.

- LIBRARY est le projet cible : Next.js App Router, JavaScript/JSX, React, Tailwind, shadcn/ui, Lucide, Prisma et PostgreSQL.
- `TEMPLATE/` est une référence historique, pas une dépendance runtime. Ne pas importer du code runtime depuis `TEMPLATE/`.
- Ne jamais modifier ni supprimer les sources historiques Gull/TEMPLATE sans autorisation humaine explicite.
- Les rapports antérieurs sont des pistes d'investigation, pas des preuves d'état courant.
- Le rapport global du 18-11-2026 signale notamment : migration incomplète (29 validations en attente, 30 routes partielles selon le manifeste cité), configuration IP rate-limit dépendante du proxy, documentation obsolète, 10 tests bloqués par dépendances absentes lors du précédent contrôle, récupération de compte non implémentée et Todo local distinct des tâches persistées. Chaque point doit être re-vérifié dans le checkout courant.

## 3. Rôles des agents

| Agent | Responsabilité | Livrable |
|---|---|---|
| A0 — Orchestrateur/Release manager | séquence, dépendances, arbitrage, gate RC | `00-release-plan.md`, décision GO/NO-GO |
| A1 — Cartographe métier | domaines, routes, parcours, règles et contrats | inventaire métier et matrice couverture |
| A2 — Auditeur backend/data | services, API, Prisma, transactions, isolation | rapport backend/data |
| A3 — Auditeur sécurité | auth, sessions, RBAC, CSRF, rate-limit, secrets, dépendances | rapport sécurité + preuves |
| A4 — Auditeur frontend/UX | pages, états, responsive, accessibilité, fidélité Gull | rapport UI et écarts |
| A5 — Auditeur qualité/dépendances | tests, lint, build, SBOM/lockfile, vulnérabilités | rapport qualité/dépendances |
| A6 — Correcteur | corrections isolées et tests ciblés | PR/commit ou patch par finding |
| A7 — Validateur indépendant | rejoue les tests et vérifie les corrections sans les avoir implémentées | rapport de validation |
| A8 — Release engineer | packaging, provenance, smoke test, checksum, notes RC | dossier RC |

Un même modèle peut jouer plusieurs rôles, mais les rapports d'audit et la validation finale doivent être séparés. L'agent qui corrige un finding ne peut pas être l'unique agent à le déclarer résolu.

## 4. Ordre d'exécution recommandé

```text
A0 / P00 Bootstrap et gel du périmètre
  └─ A1 / P01 Cartographie métier
       ├─ A2 / P02 Backend, API et données
       ├─ A3 / P03 Sécurité
       ├─ A4 / P04 Frontend, UX et migration Gull
       └─ A5 / P05 Qualité et dépendances
             ↓
       A0 / P06 Triaging et plan de correction
             ↓
       A6 / P07 Corrections P0
             ↓
       A7 / P08 Validation indépendante P0
             ↓
       A6 / P09 Corrections P1 autorisées
             ↓
       A7 / P10 Validation complète
             ↓
       A8 / P11 Packaging RC et décision GO/NO-GO
```

Les audits A2–A5 peuvent travailler en parallèle après P01, chacun sur un périmètre explicite. Aucun agent ne doit modifier le code pendant la phase d'audit.

## 5. Définitions de sévérité

- **P0 — Critique / release blocker :** compromission possible, accès inter-comptes, perte/corruption de données, secret exposé, défaut bloquant les parcours essentiels, build/release non reproductible.
- **P1 — Majeur / RC blocker :** fonctionnalité métier annoncée inutilisable, régression importante, migration de route essentielle incomplète, dépendance vulnérable exploitable dans le contexte, contrôle d'accessibilité majeur.
- **P2 — Modéré :** défaut non bloquant, incohérence UX/documentation, couverture insuffisante sur chemin secondaire.
- **P3 — Mineur :** dette ou amélioration sans risque immédiat.

Chaque finding doit avoir : ID stable, sévérité, confiance, description, scénario, impact, preuve, fichiers et lignes, cause racine, recommandation, test de reproduction, critère de clôture.

## 6. Statuts normalisés

- `PASS` : contrôle exécuté, résultat conforme, preuve archivée.
- `FAIL` : contrôle exécuté et non conforme.
- `PARTIAL` : couverture incomplète ou résultat mitigé.
- `BLOCKED` : contrôle non exécutable pour une cause explicitée.
- `NOT_RUN` : non exécuté.
- `WAIVED` : dérogation humaine documentée, propriétaire et date d'expiration obligatoires.

Ne jamais transformer `BLOCKED`, `NOT_RUN` ou `PARTIAL` en `PASS`.

## 7. Règles impératives de correction

1. Commencer par reproduire le problème et écrire un test qui échoue, lorsque possible.
2. Une correction = un finding ou un groupe de findings ayant la même cause racine.
3. Préférer les changements minimaux et réversibles.
4. Pas de refactor opportuniste pendant la correction d'un P0.
5. Pas de changement de schéma destructif sans plan de migration, sauvegarde, rollback et approbation.
6. Ne pas diminuer/supprimer un test pour faire passer la suite.
7. Ne pas ignorer une vulnérabilité via `audit fix --force`, override global ou désactivation de règle sans analyse de compatibilité et approbation.
8. Ne pas exposer de secrets dans logs, captures, rapports, prompts ou artefacts.
9. Toute modification doit inclure tests, preuve et mise à jour documentaire pertinente.
10. Les changements de dépendances doivent être justifiés, lockfile mis à jour par le gestionnaire officiel, puis tests complets rejoués.

## 8. Gate de release candidate

Une RC ne peut être `GO` que si :

- aucun P0 ouvert ;
- aucun P1 ouvert sans dérogation humaine formelle ;
- `npm ci` réussit depuis un checkout propre ;
- lint, tests unitaires, build et génération Prisma passent ;
- migrations PostgreSQL et tests d'intégration passent sur DB jetable/versionnée ;
- tests d'autorisation inter-comptes et de rôles passent ;
- tests E2E des parcours critiques passent ;
- contrôles responsive et accessibilité prévus sont réalisés ;
- audit des dépendances est analysé et les risques acceptés sont documentés ;
- l'archive est construite, extraite dans un répertoire neuf et smoke-testée ;
- le SHA-256 de l'artefact final est consigné ;
- rapport de validation indépendant et notes RC sont publiés.

Une couverture visuelle Gull non terminée ou des routes métier essentielles `PARTIAL` maintiennent le statut `NO-GO` si elles font partie du périmètre produit de cette RC.

## 9. Utilisation

1. Copier `agents/`, `prompts/`, `templates/` et ce README dans `LIBRARY/docs/audit-release-kit/`.
2. Démarrer avec `prompts/P00-bootstrap.md`.
3. Fournir à chaque agent le prompt correspondant, les instructions projet et le périmètre explicite.
4. Conserver les rapports dans `docs/audit/2026-11-18/` ou un dossier daté équivalent.
5. Faire valider les décisions de changement de périmètre, schéma, sécurité ou dépendances par un humain.
6. À la fin, remplir `templates/RC-DECISION.md`.

## 10. Commandes de base à adapter au package réel

À exécuter depuis la racine du dépôt, après lecture des scripts réellement présents :

```bash
node --version
npm --version
npm ci
npm run lint
npm run test
npm run build
npm run db:generate
```

Intégrations disponibles dans le manifeste racine au moment de la préparation du kit :

```bash
npm run test:auth-integration
npm run test:calendar-integration
npm run test:chat-integration
npm run test:inbox-integration
npm run test:invoice-integration
npm run test:contacts-integration
```

Les commandes de base de données nécessitent une PostgreSQL jetable et une configuration de test. Ne pas exécuter de migration contre une base partagée ou de production. Vérifier les scripts actuels dans `package.json` avant exécution ; cette liste n'est pas une garantie que toutes les commandes fonctionneront dans chaque environnement.

## 11. Structure de livrables attendue

```text
docs/audit/<date>/
  00-release-plan.md
  01-business-inventory.md
  02-backend-data.md
  03-security.md
  04-frontend-ux-migration.md
  05-quality-dependencies.md
  06-findings-register.csv
  07-correction-plan.md
  08-validation-independent.md
  09-rc-decision.md
  evidence/
    commands.log
    test-results/
    dependency-audit/
    screenshots/
    checksums.txt
```

Ne pas ajouter au dépôt les dumps DB contenant des données personnelles, les fichiers `.env`, les tokens, les captures avec données réelles ou les logs non expurgés.
