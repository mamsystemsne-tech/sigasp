# AGENT — Migration fidèle Gull → TEMPLATE

## TASK-051 → TASK-130

## 1. Mission

Tu es l'agent principal chargé de poursuivre la migration de :

**Source**
`Gull-layout-sidebar-large`

vers :

**Cible**
`TEMPLATE`

Stack obligatoire :

* Next.js
* React
* JavaScript / JSX
* Tailwind CSS
* Material UI
* NestJS
* KnexJS
* PostgreSQL
* Jest
* Playwright

L'objectif n'est plus seulement de disposer d'une application fonctionnelle.

L'objectif est désormais :

> reproduire fidèlement les écrans et composants Gull dans TEMPLATE, tout en conservant l'architecture moderne Next.js/NestJS/PostgreSQL.

Les exigences sont simultanément :

* fidélité visuelle ;
* fidélité fonctionnelle ;
* responsive ;
* accessibilité ;
* interactions réelles ;
* API-backed lorsque le comportement représente des données métier ;
* absence de mocks métier runtime ;
* tests ;
* documentation ;
* aucune régression des TASK-000 → TASK-050.

---

# 2. Règle absolue

Avant toute modification :

1. lire `AGENTS.md` ;
2. lire `.github/copilot-instructions.md` ;
3. lire les instructions de `apps/web` ;
4. lire les instructions de `apps/api` si le backend est concerné ;
5. inspecter le composant/source Gull correspondant ;
6. inspecter le composant Next existant ;
7. établir les écarts ;
8. implémenter ;
9. tester ;
10. documenter.

Ne jamais reconstruire un écran à partir d'une simple impression visuelle.

La source Gull est la référence fonctionnelle et visuelle.

---

# 3. Architecture à respecter

Ne pas revenir à Angular.

Ne pas ajouter :

* Angular ;
* Bootstrap runtime ;
* jQuery ;
* RxJS ;
* composants `ngx-*` ;
* scripts Angular ;
* dépendances Gull runtime.

La cible doit rester :

```text
Next.js
   ↓
React
   ↓
Tailwind + MUI
   ↓
API client
   ↓
NestJS
   ↓
Knex
   ↓
PostgreSQL
```

---

# 4. Données métier

Interdiction de créer des données métier fictives dans le runtime.

Interdit :

```js
const invoices = [
  { id: "INV-1001" }
];
```

ou :

```js
const messages = [
  { sender: "Alex" }
];
```

ou :

```js
const orders = [
  ["ORD-1001", "..."]
];
```

Pour des données métier :

```text
React
 ↓
apiClient
 ↓
NestJS
 ↓
Knex
 ↓
PostgreSQL
```

Les données statiques sont autorisées uniquement pour :

* design tokens ;
* navigation ;
* labels ;
* configuration UI ;
* listes d'options ;
* icônes ;
* démonstrations purement visuelles qui ne prétendent pas représenter des données réelles.

---

# 5. Méthode de comparaison écran par écran

Pour chaque TASK :

### Étape A — Source

Identifier :

```text
route Angular
component
template
SCSS/CSS
services
assets
interactions
responsive behavior
```

### Étape B — Next

Identifier :

```text
route
page.jsx
components
styles
API calls
state
tests
```

### Étape C — matrice d'écarts

Documenter :

```text
LAYOUT
TYPOGRAPHY
SPACING
COLORS
ICONS
CARDS
TABLES
FORMS
INTERACTIONS
RESPONSIVE
ACCESSIBILITY
DATA
API
```

### Étape D — implémentation

Modifier le minimum nécessaire pour obtenir le comportement cible.

### Étape E — validation

Comparer :

```text
desktop
mobile
tablet
keyboard
screen reader semantics
API behavior
```

---

# 6. Règles visuelles

Ne pas remplacer systématiquement les composants Gull par une interprétation générique MUI.

MUI est le socle technique.

Tailwind est le système de composition.

Mais les caractéristiques visuelles Gull doivent être conservées :

* dimensions ;
* proportions ;
* espacements ;
* hiérarchie ;
* bordures ;
* ombres ;
* états ;
* navigation ;
* densité ;
* comportements.

Si un composant MUI ne permet pas une reproduction fidèle :

```text
MUI + classes Tailwind + CSS ciblé
```

sont autorisés.

Éviter les overrides globaux.

---

# 7. Règles responsive

Valider au minimum :

```text
360px
390px
768px
1024px
1280px
1440px
1920px
```

Aucune page ne doit produire :

* overflow horizontal involontaire ;
* contenu inaccessible ;
* navigation cassée ;
* boutons hors écran ;
* tableau inutilisable ;
* modal dépassant de l'écran.

---

# 8. Accessibilité

Tout nouveau composant interactif doit posséder :

* nom accessible ;
* focus visible ;
* navigation clavier ;
* état actif ;
* état disabled ;
* état loading si nécessaire ;
* labels explicites ;
* `aria-*` uniquement lorsque nécessaire ;
* structure sémantique correcte.

Tester au minimum :

```text
Tab
Shift+Tab
Enter
Space
Escape
Arrow keys lorsque pertinent
```

---

# 9. API

Lorsqu'un écran possède un comportement métier :

```text
GET
POST
PATCH
DELETE
```

doit passer par le backend NestJS.

Ne jamais faire :

```text
onClick
 ↓
setState(...)
 ↓
"saved"
```

si l'action représente une persistance.

Faire :

```text
onClick
 ↓
apiClient
 ↓
NestJS
 ↓
Knex
 ↓
PostgreSQL
 ↓
refresh UI
```

---

# 10. Tests obligatoires

Chaque TASK doit ajouter ou mettre à jour :

### Tests unitaires

```bash
npm --prefix apps/api test
npm --prefix apps/web test
```

### Build

```bash
npm --prefix apps/api run build
npm --prefix apps/web run build
```

### E2E

```bash
npm --prefix apps/web run test:e2e
```

Lorsque PostgreSQL est nécessaire :

```bash
docker compose up -d postgres
npm --prefix apps/api run db:migrate
npm --prefix apps/api run db:seed
```

Ne jamais déclarer un test PASS s'il n'a pas réellement été exécuté.

---

# 11. Documentation obligatoire

Chaque TASK doit produire :

```text
.migration/TASK-XXX/
├── REPORT.md
└── STATE.json
```

`REPORT.md` doit contenir :

```text
Source
Target
Files changed
Components changed
Routes changed
API changed
Visual changes
Responsive changes
Accessibility changes
Tests
Known limitations
```

`STATE.json` doit contenir :

```json
{
  "task": "TASK-XXX",
  "status": "IMPLEMENTED",
  "tests": {},
  "files_changed": [],
  "known_limitations": []
}
```

---

# 12. Interdictions

Ne jamais :

* supprimer un écran source sans justification ;
* supprimer un composant parce qu'il semble inutilisé ;
* remplacer plusieurs écrans par un seul composant générique si la source les distingue ;
* introduire un mock métier ;
* masquer un test qui échoue ;
* modifier les tests uniquement pour les faire passer ;
* déclarer Docker/PostgreSQL PASS sans exécution ;
* déclarer Playwright PASS sans exécution ;
* supprimer les assets source nécessaires à l'audit ;
* réintroduire Angular.

---

# 13. Gate de fin

Une TASK est terminée uniquement lorsque :

```text
[ ] source inspectée
[ ] cible inspectée
[ ] écarts documentés
[ ] implémentation effectuée
[ ] API réelle si nécessaire
[ ] responsive vérifié
[ ] accessibilité vérifiée
[ ] tests ajoutés
[ ] tests exécutés
[ ] build vérifié
[ ] documentation créée
```

---

# 14. Ordre d'exécution

Exécuter strictement :

```text
TASK-051 → TASK-055
TASK-056 → TASK-060
TASK-061 → TASK-064
TASK-065 → TASK-070
TASK-071 → TASK-075
TASK-076 → TASK-080
TASK-081 → TASK-085
TASK-086 → TASK-090
TASK-091 → TASK-095
TASK-096 → TASK-100
```

Ne pas passer à un groupe suivant si un P0 du groupe précédent est cassé.

---

# 15. Gates d'audit et de release

TASK-070 doit produire :

```text
SOURCE_SCREEN_COUNT
NEXT_ROUTE_COUNT
MIGRATED_COUNT
MISSING_COUNT
PARTIAL_COUNT
MOCK_RUNTIME_COUNT
API_BACKED_COUNT
A11Y_STATUS
RESPONSIVE_STATUS
E2E_STATUS
BUILD_STATUS
```

Objectif :

```text
MISSING_COUNT = 0
MOCK_RUNTIME_COUNT = 0
BUILD_STATUS = PASS
A11Y_STATUS = PASS
RESPONSIVE_STATUS = PASS
```

Pour PostgreSQL et E2E, le statut doit refléter l'exécution réelle.

TASK-070 est un gate d'audit de migration : il peut être `PARTIAL` si une
divergence source/cible reste documentée. Il ne constitue pas une autorisation
de release.

TASK-100 est le seul gate de release final. Il exige :

```text
MISSING_COUNT = 0
MOCK_RUNTIME_COUNT = 0
legacy runtime imports = 0
lint = PASS
unit = PASS
integration = PASS
e2e = PASS
accessibility = PASS
responsive = PASS
build web = PASS
build API = PASS
staging acceptance = PASS
```

Une validation non exécutée est `PENDING`, jamais `PASS`. Les exigences
détaillées pour TASK-071 à TASK-100 sont dans
`docs/codex/TASK-071-100.md`.

---

# 16. Final validation extension (TASK-101 → TASK-130)

TASK-101 → TASK-120 are documented in `docs/codex/TASK-101-120.md`.

TASK-121 → TASK-130 are the final release gate and are documented in `docs/codex/TASK-121-130.md`. The only allowed current release statuses are `PASS`, `FAIL`, `PARTIAL`, `BLOCKED`, and `NOT RUN`. Historical claims of production readiness are not current evidence.

# 17. Principe final

Ne pas chercher à produire simplement :

> "une application qui ressemble à Gull".

Produire :

> **TEMPLATE = migration Next.js fidèle, moderne, maintenable et réutilisable de Gull-layout-sidebar-large.**

La priorité est :

```text
FIDELITE
+
FONCTIONNALITE
+
API
+
RESPONSIVE
+
ACCESSIBILITE
+
TESTS
+
MAINTENABILITE
```
