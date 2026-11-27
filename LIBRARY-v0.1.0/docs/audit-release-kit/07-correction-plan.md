# Plan — P06 / triage et ordre de correction

- Date UTC : 2026-11-19T19:39:17Z
- Agent : A0
- Entrées : P01/P02 rafraîchis; P03/P05 complétés par les vérifications ciblées de correction ci-dessous, sans réexécution complète
- Commit SHA : `78af392f16464078d66d5c998ac72053eb041fac` (HEAD); source audit baseline `2978373531a605e85e6c0cab87456208dc63ac47`
- Branche locale : `main` (cible retenue; remote vide, aucun upstream)
- Statut : NO-GO release; décisions initiales adoptées, preuve de déploiement et gates de validation encore ouverts

## Synthèse

Le registre consolide 18 findings : 5 P1, 9 P2 et 4 P3; aucun P0 démontré. Les comptes ont été recalculés depuis `06-findings-register.csv`.

Les rapports P03 à P05 restent historiques, sauf les validations ciblées ajoutées pour les corrections indiquées ci-dessous; ils n'ont pas été réexécutés intégralement.

| Niveau | Nombre |
|---|---:|
| P1 | 5 |
| P2 | 9 |
| P3 | 4 |
| P0 | 0 démontré |

Les P1 sont principalement des gates de preuve et de préparation:
- publication et reproductibilité de la baseline locale
- intégrations PostgreSQL
- Playwright/visual
- confiance du proxy IP

## Registre consolidé

| ID | Niveau | Confiance | Domaine | Owner | Dépendance | Statut |
|---|---|---|---|---|---|---|
| LIB-QUAL-001 | P1 | haute | release | Release owner | P00 | BLOCKED (HTTP 403) |
| LIB-QUAL-002 | P1 | haute | backend | Backend owner | P02/P05 | FIXED_PENDING_VERIFICATION |
| LIB-QUAL-003 | P1 | haute | frontend | Frontend owner | P04/P05 | FIXED_PENDING_VERIFICATION |
| LIB-SEC-001 | P1 | moyenne | sécurité | Infrastructure owner | preuve de clôture réseau | BLOCKED |
| LIB-UI-001 | P1 | haute | frontend | Frontend owner | Playwright/admin | FIXED_PENDING_VERIFICATION |
| LIB-DATA-004 | P2 | haute | produit/auth | Auth owner | ADR-008 | ACCEPTED_SCOPE |
| LIB-DATA-001 | P2 | moyenne | facture | Finance owner | règle ADR-009 | FIXED_PENDING_VERIFICATION |
| LIB-DATA-002 | P2 | moyenne | panier | Commerce owner | ADR-008 | ACCEPTED_SCOPE |
| LIB-DATA-003 | P2 | moyenne | API | Product owner | ADR-012; vérification UI | open (policy decided) |
| LIB-DATA-005 | P3 | moyenne | inbox | Messaging owner | DTO | open |
| LIB-SEC-002 | P2 | haute | headers | Platform owner | CSP/HSTS rollout | open (partial) |
| LIB-SEC-003 | P3 | moyenne | sessions | Auth owner | politique révocation | NEEDS_CONFIRMATION |
| LIB-SEC-004 | P3 | moyenne | cache | Platform owner | architecture CDN/proxy | NEEDS_CONFIRMATION |
| LIB-SEC-005 | P2 | faible | RBAC | Auth owner | ADR-006; couverture routes | open (policy defined) |
| LIB-UI-002 | P2 | moyenne | a11y | Frontend owner | primitive dialog | open |
| LIB-UI-003 | P3 | moyenne | a11y | Frontend owner | politique denied | NEEDS_CONFIRMATION |
| LIB-QUAL-004 | P2 | haute | dépendances | Dependency owner | version Next | FIXED_PENDING_VERIFICATION |
| LIB-QUAL-005 | P2 | haute | CI | Release owner | tests task/cart à créer | open |

Remarque: ce tableau comprend les 18 entrées du registre. `main` est la branche locale cible; `origin` ne contient aucune branche, aucun upstream n'est configuré et aucun push n'a abouti (HTTP 403).

## Ordre topologique

### 0. Décisions prises pour corrections dépendantes

1. **Branche:** `main` est la cible canonique; la branche locale a été renommée. Le remote GitHub ne contient aucune branche; la tentative de publication du commit relu a été rejetée HTTP 403 pour `LIB-QUAL-001`.
2. **Périmètre produit:** `/tasks/*` est persistant; `/todo` reste local et distinct. Pas d'inscription publique ni de récupération automatique; comptes provisionnés par l'opérateur. Le panier reste une revue; pas de commande, paiement ou réservation de stock. Voir ADR-008.
3. **Factures:** rejeter les valeurs saisies à plus de deux décimales; arrondir les totaux de ligne au centime en `ROUND_HALF_UP`. La validation serveur est mise à jour; l'intégration PostgreSQL reste à vérifier. Voir ADR-009.
4. **Déploiement:** reverse proxy unique en frontal, TLS terminé à l'edge, application privée; le proxy remplace `X-Forwarded-For`. HSTS après preuve HTTPS; CSP report-only avant enforcement. La topologie est décidée mais non déployée. Voir ADR-010.
5. **Migration Gull:** critères route par route, six largeurs et écarts documentés; sign-off humain requis, sans exigence pixel-perfect. Les preuves visuelles restent manquantes. Voir ADR-011.
6. **Idempotence:** pas de couche générique en V1; pas de retry automatique après résultat ambigu, vérification des doubles soumissions requise. Voir ADR-012.

### 1. Baseline et environnement jetable

- `LIB-QUAL-001`: le commit relu `1e212b5…` existe sur `main`; le push a été refusé HTTP 403 faute de droits d'écriture, aucun upstream n'est configuré.
- `LIB-QUAL-002`: les neuf migrations, la sauvegarde/restauration et les six suites d'intégration disponibles passent sur la base isolée P09; confirmation CI restante.
- `LIB-QUAL-003`: build de production et 16 tests Playwright passent sur Chromium desktop/mobile en exécution séquentielle.

La publication de la baseline et l'environnement DB jetable restent des prérequis aux tests reproductibles et à tout rollback vérifiable.

### 2. Gates sécurité

- `LIB-SEC-001`: politique ADR-010 documentée; le finding reste bloqué jusqu'à la preuve proxy/direct sur un déploiement réel.
- `LIB-SEC-002`: nosniff, framing, referrer et Permissions-Policy restrictive sont configurés et testés; CSP/HSTS restent à déployer selon ADR-010.
- `LIB-SEC-005`: vérifier chaque route privilégiée selon ADR-006 et ajouter les tests d'autorisation manquants.

### 3. Corrections données

- `LIB-DATA-004`: contrat fixé par ADR-008; maintenir l'inscription publique absente.
- `LIB-DATA-001`: validation à deux décimales implémentée; vérifier avec PostgreSQL.
- `LIB-DATA-002`: périmètre panier/revue fixé par ADR-008; aucune commande ni stock transactionnel.
- `LIB-DATA-003`: contrat fixé par ADR-012; vérifier les doubles soumissions UI.
- `LIB-DATA-005`: minimisation DTO inbox.

### 4. Corrections qualité/CI

- `LIB-QUAL-004`: Next est passé à 16.4.6; confirmer le lockfile en CI/checkout reproductible.
- `LIB-QUAL-005`: créer des tests d'intégration task/cart puis les exécuter dans le workflow CI.
- `LIB-SEC-003`: politique révocation sessions.
- `LIB-SEC-004`: politique cache.

### 5. Frontend/a11y

- `LIB-UI-002`: primitive de dialog/focus trap/restoration.
- `LIB-UI-003`: état denied uniforme.
- `LIB-UI-001`: 29 routes contrôlées sans débordement aux six viewports; captures sélectionnées disponibles; sign-off humain restant.

## État des corrections au 2026-11-19

- `LIB-DATA-001`: correction de validation monétaire ajoutée; le test ciblé et l'intégration facture PostgreSQL passent; `FIXED_PENDING_VERIFICATION` jusqu'à CI.
- `LIB-QUAL-004`: `FIXED_PENDING_VERIFICATION`; lockfile mis à jour vers Next.js 16.4.6, `npm audit` sans vulnérabilité et tests/lint/build réussis localement.
- `LIB-SEC-002`: partiel et toujours ouvert; test statique et smoke test local des quatre headers PASS (`GET /login` 200). CSP/HSTS attendent les preuves et étapes de rollout ADR-010.
- `LIB-QUAL-002`: migrations et restauration vérifiées; les six intégrations disponibles repassent après le correctif idempotent des sessions expirées.
- `LIB-QUAL-003`: 16/16 tests E2E passent en Chromium desktop/mobile avec un worker.
- `LIB-UI-001`: 29 routes sans débordement aux six largeurs; les captures source/cible sélectionnées ont été examinées. La revue/signature du propriétaire produit reste requise.
- `LIB-SEC-001`: `BLOCKED`; aucune topologie proxy réelle n'est disponible pour tester la fermeture réseau.
- Les tests Task/Cart restent une lacune distincte `LIB-QUAL-005` (P2); ils ne sont pas inclus parmi les six scripts d'intégration existants.

## Estimations

| Lot | Travail | Estimation indicative |
|---|---|---|
| Baseline/DB | Git, backup, migrations, intégrations | 0.5–1 jour |
| Proxy/security headers | infrastructure, tests HTTP | 0.5–1 jour |
| Monétaire/stock/idempotence | décisions + tests + changements ciblés | 1–3 jours |
| Frontend/a11y/visual | dialogs + Playwright + sign-off | 1–3 jours |
| CI/dépendances | version, workflow, regression | 0.5–1 jour |

Ces estimations sont conditionnelles aux décisions humaines et aux migrations.

## Critères de sortie des lots

### Lot P1

- SHA Git local présent; branche publiée, upstream et checkout de release reproductible requis.
- Migrations appliquées/restaurées sur DB jetable.
- Auth/calendar/chat/inbox/invoice/contacts intégrations disponibles exécutées; Task/Cart restent suivis par `LIB-QUAL-005`.
- Proxy trust prouvé par topologie.
- Playwright passe aux six largeurs.

### Lot P2

- Règles métier décidées/documentées.
- Aucune advisory Next nouvelle après mise à jour.
- Headers/CSRF/cache testés en HTTP.
- Dialogues avec focus/restauration vérifiés.
- UI/CI cover new features.

### Lot P3

- DTO/minimal PII, sessions revocation, denied state et cache policy approuvés.

## Décisions et gates restantes

- Décisions du périmètre initial consignées dans ADR-008 à ADR-012; la politique de rôles reste ADR-006.
- Les politiques de révocation globale de session et de cache CDN restent hors périmètre tant que la cible de déploiement n'est pas définie.
- Pas de waiver recommandé dans l'état actuel.
- Les P1 doivent être résolus ou explicitement acceptés par le release owner avant GO.

## Launch decision

`NO-GO`

`NO-GO` demeure : publication bloquée par HTTP 403 (`LIB-QUAL-001`), preuve proxy/direct indisponible (`LIB-SEC-001`) et sign-off visuel humain requis (`LIB-UI-001`). Les validations locales PostgreSQL et Playwright passent; elles ne prouvent ni le déploiement ni la CI.

## Suivi P07/P08 — 2026-11-19

Le registre actuel confirme zéro finding P0. P07 n'a donc produit aucun patch; P08 est `NOT_APPLICABLE`, faute de correction P0 à valider. Voir [08-validation-p0.md](./08-validation-p0.md). P09 a été explicitement approuvé pour les cinq P1. Les rapports individuels sont dans [corrections/](./corrections/); `LIB-QUAL-001` est bloqué par HTTP 403, `LIB-SEC-001` par l'absence de topologie réelle, et la revue visuelle humaine reste requise pour `LIB-UI-001`.
