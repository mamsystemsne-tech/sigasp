# MIG-074 — cartes de widgets

## Correspondance

- Source : `TEMPLATE/gull/html/src/widget-card.html`.
- Cible : `/widgets/card`, page protégée `apps/web/app/(protected)/widgets/card/page.js` et composant `apps/web/components/widgets/WidgetCardsPage.jsx`.
- Cette galerie est distincte de `/uikits/cards-widget` (variantes de cartes métriques) et de `/widgets/list`.

## Familles et données

- Profil, météo, chronologie et formulaire de contact sont représentés par des cartes séparées.
- Les profils Gull, visages, météo, données timeline et éléments de formulaire d’exemple sont retirés. Aucun contact n’est envoyé et aucune météo n’est simulée.
- Chaque bloc expose son état indisponible ; grille responsive, titres sémantiques et texte lisible sont conservés.

## Validation

- Tests ciblés (`node --test widget-cards-migration.test.mjs legacy-route-aliases.test.mjs`) : PASS, 7/7.
- Suite web (`npm.cmd test`) : PASS, 162/162.
- Lint (`npm.cmd run lint`) : PASS.
- Build (`npm.cmd run build`) : PASS, 109 routes générées.
- `git diff --check` : PASS; avertissements Git de conversion LF→CRLF sur des modifications préexistantes.
- Revue visuelle responsive : non effectuée.

## Statut

PARTIAL : structure et traçabilité validées automatiquement ; comparaison visuelle responsive encore ouverte.
