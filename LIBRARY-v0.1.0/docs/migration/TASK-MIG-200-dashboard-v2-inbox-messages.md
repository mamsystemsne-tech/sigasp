# MIG-200 - messages reçus du Dashboard V2

## Correspondance source -> cible

- Sources Gull : `TEMPLATE/gull/html/src/dashboard.v2.html` et `layout1/dashboard2.html`, `layout2/dashboard2.html`, `layout4/dashboard2.html`, panneau `Notification`.
- Cible : `/dashboard/v2`, panneau `Messages reçus`.

## Comportement et données

- Le panneau affiche jusqu'à six messages récents reçus par l'utilisateur de la session active, avec sujet, nom d'expéditeur, date et état non lu.
- La requête serveur filtre par `recipientId`, limite et ordonne les résultats; elle ne lit pas le corps des messages. Les liens conduisent à la boîte réelle `/inbox`.
- Le widget Gull mélangeait messages, tâches, trafic, commandes, nouveaux comptes et mises à jour fictifs. Seuls les messages persistés ont un équivalent métier vérifiable; les autres catégories restent absentes.

## Vérifications

- Tests ciblés : PASS, 3/3. Suite complète : PASS, 224/224. ESLint : PASS. Build production : PASS, 116 routes.
- La matrice JSON et `git diff --check` passent.
- Statut : PARTIAL jusqu'aux contrôles et à la revue authentifiée responsive de `/dashboard/v2` aux largeurs 360, 390, 768, 1024, 1440 et 1920 px.
