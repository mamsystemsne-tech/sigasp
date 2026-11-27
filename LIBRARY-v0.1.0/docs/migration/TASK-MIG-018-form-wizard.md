# TASK-MIG-018 — Assistant à étapes Gull vers LIBRARY

## Correspondance

| Référence Gull | Route LIBRARY | Résultat |
|---|---|---|
| `TEMPLATE/gull/Gull-layout-sidebar-large/src/app/views/forms/wizard/wizard.component.html` et `.ts` | `/forms/wizard` | Source Angular large, quatre étapes |
| `TEMPLATE/gull/Gull-layout-sidebar-compact/src/app/views/forms/wizard/wizard.component.html` et `.ts` | `/forms/wizard` | Paire compacte ; template et contrôleur identiques |
| `TEMPLATE/gull/html/src/smart.wizard.html` et `assets/js/smart.wizard.script.js` | `/forms/wizard` | Référence HTML historique pour les quatre thèmes et contrôles |

## Structure et écarts

- Quatre étapes et thèmes `default`, `arrows`, `circles`, `dots` ; navigation par indicateur, boutons externes et commandes intégrées.
- Les choix locaux « Employees » et « Company age » du template Angular sont repris. Les noms, e-mail et téléphone de la première étape ne sont pas demandés.
- L’étape de paiement reste dans le parcours comme étape 3, mais les champs carte/expiration/code de sécurité sont volontairement omis.
- Les contenus lorem ipsum et les détails fictifs de la dernière étape sont remplacés par un contenu de démonstration explicite.
- Le bouton `Finish` ne déclenche plus d’alerte ; il affiche un message local indiquant qu’aucune donnée n’a été envoyée.
- Aucun nom, adresse e-mail, carte bancaire ou autre donnée sensible n’est demandé.
- Aucun plugin jQuery SmartWizard n’est importé ; le state React gère le parcours. La route utilise le layout protégé et la navigation Gestion.
- Les variantes Angular compactes et larges ont été comparées directement.
- Les noms d’étapes, rôles et catégories d’ancienneté, libellés de thèmes et commandes sont localisés en français ; les clés de thème et l’enchaînement demeurent inchangés.

## Validation

- `npm test` : **PASS**, suite complète 128/128, incluant parité des templates Angular et protection.
- `npm run lint` : **PASS**.
- `npm run build` : **PASS** ; `/forms/wizard` est rendu dynamiquement sous le layout protégé.
- Accès anonyme : **PASS**, redirection vers `/login?reason=unauthenticated`.
- Parcours navigateur authentifié : thème `arrows`, navigation vers l’étape entreprise et vers la dernière étape, confirmation locale de fin et réinitialisation vérifiés ; aucun envoi de données.
- Responsive navigateur authentifié après ajout des contrôles d’entreprise : **PASS** aux largeurs 360, 390, 768, 1024, 1440 et 1920 px, sans débordement horizontal.
- Après localisation : test ciblé du wizard — **PASS**, 2/2 ; lint web — **PASS**.
- Le compte temporaire de vérification a été supprimé après le parcours ; serveur local arrêté.
- La parité visuelle pixel-perfect n’est pas revendiquée.

## Statut

`PARTIAL — quatre étapes localisées, thèmes, navigation, contrôles d’entreprise locaux et omissions sensibles ; interactions et responsive authentifié validés ; aucun envoi métier n’est connecté.`
