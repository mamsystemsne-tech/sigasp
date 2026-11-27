# AGENTS.md — LIBRARY (nouveau projet)

## Mission
Migrer et consolider le template Gull existant vers une application LIBRARY propre, maintenable et testée. `TEMPLATE/gull/` contient les sources Gull de référence ; `TEMPLATE/apps/web/` et `TEMPLATE/apps/api/` contiennent le travail de migration historique à auditer et réutiliser sélectivement. Le code applicatif livré doit vivre dans `apps/` à la racine de LIBRARY. `TEMPLATE/` reste intact comme référence et ne doit pas être une dépendance runtime.

## Priorité des instructions
1. Ce fichier définit l'architecture et les règles du nouveau projet.
2. Les instructions placées dans un sous-dossier s'appliquent à ce sous-dossier sans contredire ce fichier.
3. Les fichiers `TEMPLATE/AGENT.md`, `TEMPLATE/AGENTS.md` et les autres instructions de `TEMPLATE/` sont historiques et ne gouvernent pas les nouveaux fichiers hors de `TEMPLATE/`.
4. Toute décision contraire à cette architecture doit être documentée dans `docs/architecture/decisions.md`. En cas de conflit entre une ancienne consigne de consolidation et la stack cible actualisée, conserver l’objectif de migration Gull, documenter le conflit, et ne pas changer silencieusement la source de vérité.

## Stack cible
- Next.js App Router, JavaScript/JSX (pas TypeScript pour le code applicatif initial).
- React Server Components par défaut ; `'use client'` uniquement pour l'interactivité côté navigateur.
- Tailwind CSS et shadcn/ui pour les styles et composants.
- Lucide React pour les icônes.
- Prisma ORM et PostgreSQL pour la persistance.
- Authentification sécurisée avec rôles `ADMIN` et `USER`, vérifiée côté serveur.
- Monolithe Next.js initial : Route Handlers et services côté serveur. Ne créer un service API séparé que si un besoin documenté le justifie.

## Règles de sécurité
- Aucun secret, vrai mot de passe, token ou fichier `.env` ne doit être commité ou livré.
- Fournir `.env.example` sans valeur secrète.
- Valider toutes les entrées non fiables côté serveur (Zod recommandé).
- Ne jamais faire confiance aux rôles, IDs ou permissions envoyés par le navigateur.
- Vérifier authentification et autorisation à chaque opération protégée côté serveur ; le masquage UI ne constitue pas un contrôle d'accès.
- Stocker les mots de passe uniquement sous forme de hash robuste (Argon2id ou scrypt) ; ne jamais les journaliser.
- Préférer des cookies de session `HttpOnly`, `Secure` en production et `SameSite` approprié ; protéger les mutations contre CSRF selon le mécanisme choisi.
- Utiliser Prisma et des transactions lorsque la cohérence métier le requiert. Ne jamais concaténer des entrées utilisateur dans du SQL.

## Architecture et qualité
- Séparer UI, validation, logique métier et accès aux données.
- Server Components par défaut ; pas de données métier fictives dans le runtime.
- Les données statiques sont autorisées pour navigation, labels, tokens et options de formulaire.
- Accessibilité cible WCAG 2.2 AA ; navigation clavier et états de focus visibles.
- Vérifier les largeurs 360, 390, 768, 1024, 1440 et 1920 px pour les pages concernées.
- Garder les composants petits, réutilisables et documentés lorsque nécessaire.
- Ne pas importer de code runtime depuis `TEMPLATE/`.

## Workflow obligatoire pour chaque tâche
1. READ : relire les instructions et la tâche.
2. INSPECT : examiner les fichiers concernés et les références pertinentes dans `TEMPLATE/`.
3. PLAN : définir les fichiers, critères d'acceptation, risques.
4. IMPLEMENT : modifier uniquement le périmètre utile.
5. TEST : exécuter les contrôles disponibles.
6. AUDIT/FIX : examiner sécurité, accessibilité, responsive et régressions.
7. VALIDATE : confirmer chaque critère avec une preuve.
8. REPORT : consigner les fichiers, commandes, résultats, limites et statut.

Ne jamais annoncer `PASS` sans avoir réellement exécuté les contrôles annoncés. Distinguer `PASS`, `PARTIAL`, `BLOCKED` et `FAIL`.

## Commandes principales
Depuis la racine : `npm run dev`, `npm run lint`, `npm run test`, `npm run build`, `npm run db:generate`, `npm run db:migrate`.

## Protocole de migration Gull → LIBRARY
- Pour chaque route, inspecter la source Gull sous `TEMPLATE/gull/` et les manifests historiques avant d’implémenter l’équivalent dans `apps/`.
- Utiliser `TEMPLATE/docs/ROUTE-MAP.json`, `SOURCE-MANIFEST.json`, `IMPLEMENTATION-INVENTORY.json`, `ASSET-MANIFEST.json`, `API-CONTRACTS.md` et les rapports d’audit comme points de départ ; vérifier leur actualité au lieu de les traiter comme preuves fraîches.
- Pour chaque écran, enregistrer source, route cible, assets, interactions, appels API, écarts visuels/responsive/accessibilité et tests dans `docs/migration/`.
- Migrer par lots cohérents et garder une correspondance explicite route source → route cible. Ne pas remplacer plusieurs écrans distincts par une page générique.
- Préserver les assets Gull pertinents et leurs licences/attributions. Ne pas copier aveuglément le runtime Angular/legacy ni ajouter Angular, jQuery, Bootstrap runtime ou dépendances Gull à la cible.
- Ne pas supprimer ni modifier les sources historiques de `TEMPLATE/` sans autorisation explicite.
- Ne pas annoncer qu’une route est migrée sans validation comportementale et visuelle réelle.
- Exclure les secrets des archives de livraison ; conserver uniquement des exemples d’environnement sans secrets.
