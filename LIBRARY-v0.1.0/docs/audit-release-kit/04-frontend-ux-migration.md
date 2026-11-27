# Rapport — P04 / frontend, UX et migration Gull

- Date UTC : 2026-11-18T20:41:59Z
- Agent : A4
- Commit SHA : indisponible — aucun commit Git
- Branche : master
- Périmètre : routes métier et UI, responsive, clavier, landmarks, dialogues, état UI, fidélité Gull
- Exclusions : aucune capture/browser réelle exécutée dans P04

## Résumé exécutif

L'application expose une grande couverture de routes Next.js distinctes: dashboards, calendrier, chat, inbox, factures, produits, tâches, formulaires, tables, charts, UI kits et widgets. Les assets Gull sont copiés dans `public/gull-assets`, mais les pages ne chargent pas les scripts legacy Gull.

Plusieurs composants disposent de labels, focus visibles, live regions et états responsive. La validation finale reste bloquée: aucun Playwright fresh, aucune capture source/cible et aucun contraste clavier live n'a été exécuté dans P04.

## Méthode

| Contrôle | Résultat | Statut |
|---|---|---|
| Route map/source-cible | lecture de route-matrix et des pages `app` | PARTIAL |
| Assets | manifeste/route vers `public/gull-assets` | PARTIAL |
| Responsive | définitions Tailwind/utilitaires responsive observées | BLOCKED live |
| Keyboard/focus | classes focus-visible et boutons observés | PARTIAL |
| Dialogues | `role=dialog`/`dialog` observés | PARTIAL |
| États loading/empty/error | présents dans plusieurs écrans métier | PARTIAL |
| Comparaison visuelle | captures historiques observables; aucune capture fraîche | BLOCKED |
| Playwright | scénarios existent, aucune exécution P04 | BLOCKED |

## Viewports requis

Les viewports demandés sont 360, 390, 768, 1024, 1440 et 1920 px. Ils sont référencés dans les scénarios Playwright, mais P04 ne revendique aucune exécution réelle:

- 360 px: prévu dans les E2E
- 390 px: prévu dans les E2E
- 768 px
- 1024 px
- 1440 px
- 1920 px

## Évaluation par domaine

| Route / domaine | Structure | États | Interactions | A11y statique | Responsive live | Fidélité Gull | Statut |
|---|---|---|---|---|---|---|---|
| `/dashboard/v1...v4`, `/dashboard` | Distinctes | Empty/placeholders + données factures | lecture | heading/sections | non exécuté | captures historiques seulement | PARTIAL |
| `/calendar` | route distincte | loading/error/empty/dialog | pointer/keyboard/form | dialog + labels | non exécuté | pixel parity non prouvée | PARTIAL |
| `/chat` | route distincte | loading/error/history | send/search | labels à vérifier | non exécuté | non prouvée | PARTIAL |
| `/inbox` | route distincte | loading/error/empty/detail | send/reply/read | live regions à vérifier | non exécuté | non prouvée | PARTIAL |
| `/invoice*` | nouvelles routes distinctes | loading/error/list/detail | create/edit | tableaux/forms à vérifier | non exécuté | non prouvée | PARTIAL |
| `/contacts*` | routes distinctes | loading/empty/error | add/list | tables/cards à vérifier | non exécuté | non prouvée | PARTIAL |
| `/tasks/list`, `/tasks/board` | routes distinctes | loading/empty/error | filter/edit/delete | contrôle clavier à vérifier | non exécuté | partial, team missing | PARTIAL |
| `/todo` | route distincte | empty/storage status | add/toggle/delete | aria-live/labels présents | non exécuté | non prouvée | PARTIAL |
| `/products`, `/cart`, `/checkout` | routes distinctes | stock/error/cart | add/update/remove | buttons/labels à vérifier | non exécuté | non prouvée | PARTIAL |
| `/pages/profile` | route distincte | user/session | actions désactivées | labels/sections | non exécuté | non prouvée | PARTIAL |
| `/forms/*`, `/tables/*` | nombreuses routes distinctes | locale/demo | inputs/interactions | à vérifier keyboard | non exécuté | partial | PARTIAL |
| `/charts/*` | nombreuses routes distinctes | data/empty/placeholder | range/tables | alt text/tableau à vérifier | non exécuté | partial | PARTIAL |
| `/uikits/*`, `/widgets/*`, `/icons/*` | routes distinctes | demo/empty | menus/modals/tabs/sliders | focus/roles présents mais non live | non exécuté | partial | PARTIAL |
| `/search` | route distincte | empty/result | keyboard/link | live region/label | non exécuté | non prouvée | PARTIAL |

## Accessibilité statique

Constats positifs:
- `html lang="fr"`.
- `main` et sections/labels sont largement présents.
- nombres de contrôles avec `aria-label`, `aria-current`, `aria-expanded`, `aria-pressed`.
- états d'erreur utilisent `role=alert` dans plusieurs formulaires.
- états dynamiques utilisent `role=status` ou `aria-live` dans plusieurs composants.
- plusieurs icônes décoratives sont marquées `aria-hidden`.
- liens et boutons disposent de classes `focus-visible`.
- les modales incluent `role=dialog`, `aria-modal`, titres via `aria-labelledby` dans les composants observés.

Limites:
- absence de preuve axe/lecteur d'écran.
- contraste non calculé live.
- comportement du focus après fermeture/réouverture non prouvé live.
- certaines overlays custom peuvent ne pas bloquer le reste du document.
- la présence de `aria-modal` ne prouve pas un piège de focus.
- plusieurs liens ou boutons ont des noms/labels à confirmer par navigateur.

## Responsive statique

- Les grilles utilisent des variantes `sm`, `md`, `lg`, `xl` et des paddings réduits sur mobile.
- Plusieurs tableaux, panneaux et sidebars utilisent `overflow-x-auto`, `min-w-0` ou max-width.
- Les sidebars sont fixes avec états mobile/desktop.
- Les tests E2E référencent les six viewports, mais ils n'ont pas été exécutés.

## Fidélité Gull

Les références sources incluent `TEMPLATE/gull/` et les captures historiques sous `TEMPLATE/docs/audit/evidence/`. Elles ont été utilisées comme indices historiques.

Les migrations ne peuvent pas être promues à `VERIFIED` sur P04:
- aucune capture nouvelle pixel-pairing;
- aucune inspection directe multi-layout source/cible;
- aucune mesure de contrastes/overflow live;
- plusieurs routes restent explicitement annoncées comme `PARTIAL` dans la matrice.

## Findings

### UI-001 — Validation visuelle non fraîche

- Sévérité: P1
- Confiance: haute
- Fichiers: `docs/migration/route-matrix.json`, `apps/web/tests/e2e/*`, `TEMPLATE/docs/audit/evidence/*`
- Scénario: ouvrir les routes cibles après build avec un compte jetable aux six viewports et comparer aux sources Gull.
- Impact: régression responsive/fidélité possible non détectée avant RC.
- Correction: exécuter Playwright/build avec capture/source/cible, puis sign-off humain.
- Statut: bloquant de release tant que les preuves ne sont pas fraîches.

### UI-002 — Piège de focus/non retour de focus à confirmer sur les overlays

- Sévérité: P2
- Confiance: moyenne
- Fichiers:
  - `apps/web/components/uikit/ModalsPage.jsx`
  - `apps/web/components/calendar/CalendarPage.jsx`
  - `apps/web/components/layout/AppShell.jsx`
- Scénario: ouvrir une boîte, tabuler, fermer puis déterminer si la navigation reste dans la page et si le focus revient au déclencheur.
- Impact: utilisateurs clavier peuvent perdre le focus ou naviguer dans le contenu derrière l'overlay.
- Correction: utiliser une primitive dialog native ou garantir ouverture/fermeture, focus trap, restauration du focus, inert/aria-hidden du fond.
- Test: Playwright + lecteur d'écran clavier aux trois composants.

### UI-003 — États permission denied non uniformes

- Sévérité: P3
- Confiance: moyenne
- Fichiers: protected layout, dashboard V4, composants
- Scénario: USER tente une information reservée ADMIN ou session invalide; vérifier la réponse UI.
- Impact: page vide ou shell peut masquer une autorisation sans message cohérent.
- Correction: état denied explicite/retry/logout selon politique.
- Test: USER/ADMIN sur dashboard V4 et routes protégées.

## Matrice de couverture

Voir `04-route-matrix.csv`.

## Limites

P04 n'a ni démarré le serveur ni lancé Playwright; aucun axe, contraste, scrolling, focus trap ou capture n'a été observé. Les styles statiques ne constituent pas une preuve de rendu.

## Addendum décisionnel — 2026-11-19

ADR-011 fixe le sign-off Gull: comparaison route par route, clavier/focus et six largeurs (360, 390, 768, 1024, 1440, 1920 px), avec écarts intentionnels documentés; aucune exigence de pixel-perfect. Le propriétaire produit accepte les écarts. Cette décision définit le critère, sans lever le statut `BLOCKED`: captures et validation navigateur restent absentes.

## Conclusion
`BLOCKED`
