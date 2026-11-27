# MIG-117 - suppression depuis les cartes Task Manager

## Correspondance

- Sources : `TEMPLATE/gull/html/src/task-manager-2.html` et variantes `layout1` à `layout4`; les menus des cartes contiennent `Remove`.
- Cible : `/tasks/board`, `apps/web/components/tasks/TaskBoardPage.jsx`.
- API : `DELETE /api/tasks/[id]`, déjà authentifiée, protégée par origine de confiance et limitée au propriétaire connecté.

## Changement

- Chaque carte offre maintenant « Supprimer » avec une étape de confirmation explicite et annulable.
- La suppression envoie `DELETE`, retire la carte visible, recharge la page ou recule d’une page si la dernière carte de la page vient d’être retirée.
- Les erreurs sont annoncées et le succès est annoncé via une région de statut; aucun faux enregistrement Gull n’est employé.

## Validation

- Tests ciblés route et interactions : 4/4 PASS.
- Suite complète : 179/179 PASS; ESLint : PASS.
- Build Next.js : PASS, 116 routes. Matrice JSON et `git diff --check` : PASS (avertissements LF/CRLF uniquement).
- Revue visuelle responsive clavier navigateur : en attente.

## Limites

- Les affectations d’équipe et actions `Assign User` restent absentes, faute de modèle de membres et de règles d’autorisation.
