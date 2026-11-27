# MIG-116 - filtre par date de la vue Task Manager

## Correspondance

- Sources : `TEMPLATE/gull/html/src/task-manager-2.html` et variantes `layout1` à `layout4` (`task-manager.html`). Elles offrent toutes `Show all`, `Today`, `Yesterday`, `This week`, `This month` et `This year`.
- Cible : `/tasks/board`, `apps/web/components/tasks/TaskBoardPage.jsx`.
- API : `GET /api/tasks` valide le filtre et limite chaque résultat au propriétaire.

## Changement

- Ajoute un contrôle date accessible avec les options Gull. Le choix repart de la première page.
- Le filtre s’applique à `updatedAt`, déjà présenté comme dernière mise à jour sur les cartes.
- Les périodes utilisent des bornes UTC et une semaine ISO commençant lundi; ces conventions sont indiquées au contrôle pour éviter une interprétation locale implicite.
- Zod rejette toute option inconnue; la condition de date est composée au même `where` propriétaire que les autres filtres.

## Validation

- Tests ciblés des périodes, du contrat, des sources et de la route : 6/6 PASS.
- Suite complète : 179/179 PASS; ESLint : PASS.
- Build Next.js : PASS, 116 routes. Matrice JSON et `git diff --check` : PASS (avertissements LF/CRLF uniquement).
- Revue visuelle responsive navigateur : en attente.

## Limites

- Gull ne précise pas de fuseau ni si son filtre vise la création ou la dernière mise à jour. LIBRARY utilise `updatedAt` et UTC, cohérents avec son affichage de dernière mise à jour, et documente ce choix.
- Les affectations et personnes de démonstration Gull restent omises.
