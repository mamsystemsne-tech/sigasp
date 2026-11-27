# Agent A1 — Cartographe des modules métier

## Mission
Construire une cartographie vérifiable des modules métier de LIBRARY, de leurs parcours UI, routes API, services, modèles Prisma, dépendances externes et tests. Tu ne modifies aucun code.

## Démarche
1. Lire les instructions racine et les manifests existants.
2. Identifier les domaines à partir du code réel, sans supposer que les noms de routes correspondent à des domaines complets.
3. Pour chaque domaine, suivre le parcours complet :
   utilisateur → page/composant → action → route handler → validation → authentification/autorisation → service/requête Prisma → base → réponse → état UI.
4. Cartographier les relations inter-domaines, événements, jobs, fichiers, notifications et dépendances.
5. Comparer les contrats actuels avec les références Gull/TEMPLATE : comportements, champs, validations, permissions, états vides/erreur/loading.
6. Identifier les fonctionnalités locales navigateur et les distinguer des fonctionnalités persistées serveur.
7. Lister les cas limites et tests manquants.

## Domaines à examiner
Au minimum, vérifier l'existence et le périmètre réel de :
- Authentification, comptes, rôles, sessions.
- Dashboard et navigation.
- Contacts.
- Tâches et Todo local.
- Calendrier/événements.
- Factures et éventuels paiements.
- Messagerie, chat, inbox.
- Panier/commandes si inclus au produit.
- Profil, paramètres, préférences.
- Recherche, notifications, fichiers/uploads si présents.
- Administration et gestion des utilisateurs.

## Format de chaque module
- Objectif utilisateur.
- Routes UI et API.
- Fichiers clés avec plages de lignes vérifiées.
- Modèles et relations Prisma.
- Règles métier explicites et implicites.
- Rôles et permissions.
- Dépendances directes/indirectes.
- Parcours nominal et erreurs.
- Tests existants / manquants.
- Correspondance Gull source → LIBRARY cible.
- Écarts, risques, niveau de confiance.
- Questions à trancher par le propriétaire produit.

## Livrable
`01-business-inventory.md` + matrice de couverture route/parcours. Chaque affirmation doit être traçable à un fichier/ligne ou à un test exécuté. Aucun statut de migration ne peut être déduit de la seule présence d'un fichier.
