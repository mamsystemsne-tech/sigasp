# TASK-MIG-003 — Layout global Gull HTML vers LIBRARY

**Statut : PARTIAL** (shell large et compact disponibles et responsives ; parité visuelle exacte et audit d'accessibilité exhaustif non établis).

## Références sources

- `TEMPLATE/gull/html/src/dashboard.v1.html` : layout `app-admin-wrap layout-sidebar-large`, `main-header`, menu-toggle, barre de recherche, menu d'applications, notifications, profil, sidebar et overlay de recherche.
- `TEMPLATE/gull/html/src/assets/js/sidebar.large.script.js` : comportement historique du layout large.
- `TEMPLATE/gull/html/src/assets/styles/css/themes/lite-purple.min.css` : référence visuelle Lite Purple.
- `TEMPLATE/gull/Gull-layout-sidebar-large/` : variante Angular de référence pour le shell large.
- `TEMPLATE/gull/Gull-layout-sidebar-compact/src/app/shared/components/layouts/admin-layout-sidebar-compact/` : shell compact, rail principal à icônes et panneau secondaire de navigation.
- `TEMPLATE/gull/Gull-layout-sidebar-compact/src/app/shared/services/navigation.service.ts` : catégories Dashboard, UI kits, Apps, Forms, Data Tables, Sessions, Pages, Icons, Others et Doc.

## Fichiers cible modifiés

- `apps/web/components/layout/AppShell.jsx`
- `apps/web/layout-migration.test.mjs`
- `docs/migration/route-matrix.json`
- `docs/migration/REPORT.md`

## Fonctionnalités migrées dans le shell

- Sidebar fixe desktop et drawer mobile avec overlay, bouton de fermeture et états ARIA.
- Navigation large structurée en catégories Gull (Tableau de bord, UI kits, Applications, Formulaires, Tables de données, Pages, Icônes), partagée avec le mode compact ; liens non migrés explicitement désactivés et étiquetés « À migrer ».
- Header collant avec titre de route, recherche, bascule plein écran, raccourcis d'applications, panneau de notifications et menu de compte.
- Recherche globale filtrant les routes connues, avec focus automatique, boucle de tabulation dans la boîte de dialogue, restitution du focus au déclencheur lors de la fermeture, fermeture par Échap/clic sur fond et raccourci Ctrl/⌘+K.
- L'ouverture de la recherche depuis le drawer mobile restitue le focus au bouton qui rouvre le menu ; choisir une page dans les résultats transfère le focus au contenu principal.
- États sans données pour notifications et compte ; aucun contenu de démonstration n'est présenté comme donnée métier réelle.
- Navigation clavier de base et indicateurs `aria-label`, `aria-expanded`, `aria-current`, `aria-controls`.
- Le bouton explicite du header bascule entre le shell large (défaut conservé) et le shell compact ; `aria-pressed` expose le mode actif.
- Le shell compact reprend le rail Gull et son panneau secondaire ; les deux modes utilisent les groupes Dashboard, UI kits, Applications, Formulaires, Tables de données, Pages et Icônes et n’affichent que les routes cibles existantes. La route courante sélectionne son groupe et son lien.
- Le compact conserve le drawer mobile, l’overlay et sa fermeture accessible. Les entrées de session publiques, routes historiques absentes et liens de documentation externes Gull sont volontairement omis ; les routes additionnelles de LIBRARY sont classées dans Applications sans inventer d’écrans.
- Dans le shell large, la recherche et les groupes de navigation défilent maintenant dans une zone flex indépendante ; l’identité et le pied de sidebar restent fixes et visibles quand la liste dépasse la hauteur de la fenêtre.

## Écarts et limites

- Le shell reste dans le layout protégé. Le layout valide maintenant la session côté serveur et redirige les requêtes non authentifiées vers `/login`. Une session réelle, au moyen d'un compte ADMIN temporaire, a permis l'audit connecté, puis le compte a été supprimé.
- Le menu Mega Menu Gull, le menu de grille complet, les notifications réelles, l'avatar/profil et les paramètres métier ne sont pas connectés à des sources de données et ne sont pas déclarés migrés.
- Les classes et couleurs sont adaptées à Tailwind et à la palette Lite Purple. Une comparaison de captures à 1440 px confirme la reprise de la hiérarchie générale ; la parité pixel-perfect n'est pas revendiquée. Les données et graphiques Gull de démonstration sont remplacés par des états vides.
- L’audit complet WCAG et la comparaison pixel-perfect restent à réaliser. Le regroupement des routes de finances, contacts, graphiques et widgets sous Applications est spécifique à LIBRARY ; les menus imbriqués de démonstration et destinations Gull non migrées ne sont pas repris.

## Validation

- `npm test --workspace @library/web` : PASS, 106 tests lors de la validation initiale ; `npm run lint --workspace @library/web` et `npm run build --workspace @library/web` : PASS après le correctif de focus.
- Après ajout du shell compact : `node --test layout-migration.test.mjs` — **PASS**, 4/4 ; lint web et `git diff --check` — **PASS**.
- Build production vérifié en navigateur : ouverture/fermeture du drawer mobile avec `aria-expanded`, focus initial du dialogue, cycle Shift+Tab/Tab contenu au dialogue, Escape et fermeture restituant le focus, Ctrl+K et transfert du focus au contenu principal après navigation — **PASS**.
- Responsive du shell vérifié aux viewports 360, 390, 768, 1024, 1440 et 1920 px — 6/6 sans débordement horizontal ; sidebar desktop mesurée à 260 px.
- Shell compact vérifié en navigateur authentifié : bascule aller/retour au clavier, activation de la catégorie Formulaires avec Entrée, lien Image cropper actif ; six largeurs vérifiées avec `scrollWidth === clientWidth`. En mobile, le drawer compact s’ouvre et se ferme sans élargir le document.
- Regroupement de la sidebar large vérifié après alignement sur les mêmes catégories Gull : Tableau de bord, UI kits, Applications, Formulaires, Tables de données, Pages et Icônes ; à `/dashboard/v1`, le lien actif reste identifié dans sa catégorie. Tests layout 5/5, lint et `git diff --check` — **PASS**.
- Correctif scroll du shell large : zone de navigation mesurée à 2 142 px de contenu dans 411 px visibles à 650 px de hauteur ; défilement jusqu’aux derniers liens vérifié et pied toujours visible. Test de layout 4/4, lint et `git diff --check` — **PASS**.
- Audit navigateur authentifié des routes `/dashboard/v1` à `/dashboard/v4` aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : 24/24 mesures sans débordement horizontal du document.
- Aux largeurs mobiles, le drawer est initialement hors-canvas sans agrandir le document ; son ouverture expose le menu et met `aria-expanded` à `true`. La page se mesure sans débordement après ouverture.
- Comparaison visuelle des quatre références Gull et des quatre pages cibles à 1440 px : la structure des sections principales est reprise ; les métriques, tableaux et graphiques d'exemple sont volontairement remplacés par des placeholders explicites. Cela ne constitue pas une preuve de parité pixel-perfect.
- Les références Gull V1 à V4 sont des pages statiques locales ; certaines ressources ou initialisations de graphiques renvoient des erreurs dans le navigateur. Les captures ont servi à comparer la hiérarchie visible, pas à valider le runtime historique.
- Les interactions de navigation/recherche et la restitution du focus sont vérifiées sur le build de production ; le nouveau shell compact est vérifié sur le serveur local en session authentifiée. La parité visuelle exacte et l’audit WCAG exhaustif restent hors validation.
- Statut final : **PARTIAL**, aucune déclaration de parité complète ni d’audit WCAG exhaustif.
