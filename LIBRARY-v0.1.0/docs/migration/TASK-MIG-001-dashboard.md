# TASK-MIG-001 — Dashboard Gull V1 vers LIBRARY

## Statut
`PARTIAL` — structure d'écran migrée ; validation visuelle pixel-perfect, navigation réelle et données/API non finalisées.

## Référence source
- Référence visuelle/fonctionnelle : `TEMPLATE/gull/Gull-layout-sidebar-large/`.
- Implémentation Next.js historique : `TEMPLATE/apps/web/app/dashboard/v1/page.jsx` et `TEMPLATE/apps/web/features/dashboard/DashboardPage.jsx`.
- Routes historiques : `TEMPLATE/docs/ROUTE-MAP.json`.

## Cible créée
- `apps/web/app/(protected)/dashboard/v1/page.js`
- `apps/web/components/layout/AppShell.jsx`
- `apps/web/app/page.js` redirige vers `/dashboard/v1`.
- `docs/migration/route-matrix.json` suit la correspondance des routes.

## Portée
- Mise en place du shell de navigation inspiré de Gull sidebar-large.
- Mise en place de la hiérarchie du dashboard V1 : cartes de métriques, ventes, répartition, nouveaux utilisateurs, activité récente.
- Utilisation d'états vides plutôt que de fausses métriques ou d'événements fictifs.
- Entrées de navigation non migrées désactivées et identifiées comme « À migrer ».
- Le layout protégé redirige toujours vers la connexion tant qu'une validation de session serveur réelle n'est pas branchée.

## Critères d'acceptation
- [x] Route cible présente.
- [x] UI responsive avec Tailwind et icônes Lucide.
- [x] Aucun faux chiffre métier affiché dans le dashboard cible.
- [x] Route protégée reste fermée par défaut.
- [x] Matrice de routes créée.
- [ ] Comparaison visuelle avec captures source et cible.
- [ ] Authentification serveur connectée et navigation validée de bout en bout.
- [ ] API et données réelles connectées.
- [ ] Build/lint Next.js exécutés après installation des dépendances.

## Tests exécutés
Commande exécutée : `node --test *.test.mjs` depuis `apps/web/` — 6 tests passés, 0 échec. Le build Next.js, le lint et la comparaison visuelle n’ont pas été exécutés faute d’installation des dépendances dans cet environnement. Les tests Node structuraux ne prouvent pas le build Next.js ni la fidélité visuelle.

## Risques et suite
1. Capturer les écrans Gull de référence et comparer à `/dashboard/v1` à 360, 390, 768, 1024, 1440 et 1920 px.
2. Migrer le layout global et le système de navigation avant d'activer les routes suivantes.
3. Tracer chaque widget du dashboard vers son contrat API, puis connecter uniquement les données confirmées.
4. Compléter l'authentification côté serveur avant d'autoriser l'accès à la route.
