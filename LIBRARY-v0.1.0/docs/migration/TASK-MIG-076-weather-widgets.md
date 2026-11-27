# MIG-076 — widgets météo

## Correspondance

- Source : `TEMPLATE/gull/html/src/weather-card.html`.
- Cible : `/widgets/weather`, page protégée `apps/web/app/(protected)/widgets/weather/page.js` et composant `apps/web/components/widgets/WeatherWidgetsPage.jsx`.
- Six variantes de carte météo sont représentées, séparément de la galerie `/widgets/card`.

## Données et accès

- Les lieux, températures, dates et prévisions statiques de Gull sont des exemples et sont retirés.
- Chaque variante signale qu’un fournisseur météo doit être connecté. Aucun fournisseur/API ou secret n’est ajouté, et aucun faux temps réel n’est affiché.
- Grille adaptative, titres sémantiques et état vide textuel ; aucune localisation personnelle n’est demandée.

## Validation

- Tests ciblés (`node --test weather-widgets-migration.test.mjs legacy-route-aliases.test.mjs`) : PASS, 7/7.
- Suite web (`npm.cmd test`) : PASS, 164/164.
- Lint (`npm.cmd run lint`) : PASS.
- Build (`npm.cmd run build`) : PASS, 111 routes générées.
- `git diff --check` : PASS; avertissements Git de conversion LF→CRLF sur des modifications préexistantes.
- Revue visuelle responsive : non effectuée.

## Statut

PARTIAL : provenance, six variantes et absence de données fictives vérifiées ; comparaison responsive en navigateur à effectuer.
