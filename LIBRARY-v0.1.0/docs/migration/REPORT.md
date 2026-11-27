# Rapport de migration Gull â†’ LIBRARY

Date : 2026-11-11

## MIG-204 - chandeliers des montants de factures

- `/charts/apex-candlestick` résume les factures créées par le compte connecté par date UTC (ouverture, plus haut, plus bas, clôture), sur 30 jours. Les valeurs boursières fictives du script Gull ne sont pas reprises.
- Les cinq sources HTML présentent un seul panneau `Basic Candle Stick`; le panneau cible garde cette correspondance et fournit un tableau accessible. Les montants sont étiquetés comme factures, pas comme cours financiers.
- Détails : [TASK-MIG-204-apex-candlestick-invoice-amounts.md](./TASK-MIG-204-apex-candlestick-invoice-amounts.md).
- Tests ciblés 4/4, suite web 228/228, ESLint et build 116 routes : PASS. Assertions Playwright authentifiées : 1/1, six largeurs sans débordement; le runner Windows est resté actif après le résultat et a été arrêté, donc le processus complet est PARTIAL.
- La revue manuelle des captures face aux sources Gull reste à faire. Le lot demeure PARTIAL. Détails : [TASK-MIG-204-apex-candlestick-invoice-amounts.md](./TASK-MIG-204-apex-candlestick-invoice-amounts.md).

## Correction PostgreSQL locale

- Le conteneur `library-postgres-1` etait sain mais son port PostgreSQL n'etait pas publie vers l'hote. Replique avec `docker compose up -d --force-recreate postgres`, le port est maintenant lie sur `127.0.0.1:5432` et le volume de donnees nomme est conserve.
- La migration additive `20261106150000_products` a ete appliquee avec `migrate deploy`; `migrate status` confirme que les huit migrations sont appliquees et que le schema est a jour.
- Le blocage de connexion est leve. Les revues visuelles de MIG-193 a MIG-198 restent a executer; aucun PASS responsive n'est revendique.

## MIG-196 - table New Users du Dashboard V2

- Le panneau V2 utilise la meme table serveur que V4 : six comptes recents au maximum, apres verification d'une session ADMIN active. Les champs affiches sont nom, e-mail, role, etat actif et date UTC; aucun avatar ou controle d'action fictif n'est ajoute.
- Les quatre variantes Gull V2 (`dashboard.v2.html`, layouts 1, 2 et 4) ont une table `New Users` correspondante. Le compteur du panneau reste sans valeur, car le nombre source `21` ne definit ni periode ni contrat metier.
- Tests cibles : PASS, 10/10. Suite complete : PASS, 211/211. ESLint : PASS. Build production : PASS, 116 routes.
- Statut PARTIAL : le panneau est relie a la source User avec controle ADMIN serveur; les autres mesures V2 et la revue navigateur authentifiee responsive restent a faire. Details : [TASK-MIG-196-dashboard-v2-admin-new-users.md](./TASK-MIG-196-dashboard-v2-admin-new-users.md).

## MIG-197 - table Total Sales du Dashboard V2

- Les lignes de produits et etats de livraison fictifs sont remplacees par les six factures payees recentes du proprietaire connecte. Le tableau affiche numero, client, date d'emission UTC, montant et statut.
- La selection Prisma est owner-scoped, limitee a six, ordonnee par date d'emission et ne lit que les champs affiches. Aucun controle de mutation factice n'est conserve.
- Tests cibles : PASS, 12/12. Suite complete : PASS, 213/213. ESLint : PASS. Build production : PASS, 116 routes.
- Statut PARTIAL : la revue navigateur responsive reste a faire. CUA s'est arrete avant inspection parce qu'il ne pouvait pas identifier l'URL courante; aucun visuel n'est declare valide. Details : [TASK-MIG-197-dashboard-v2-recent-paid-invoices.md](./TASK-MIG-197-dashboard-v2-recent-paid-invoices.md).

## MIG-198 - onglets Best Sellers du Dashboard V2

- L'onglet `Latest` montre les articles des six factures payees les plus recentes; `Month` classe par chiffre d'affaires les descriptions de lignes facturees ce mois UTC. Les donnees proviennent du proprietaire connecte.
- Le classement JSONB est execute dans PostgreSQL avec filtres de type et parametres lies; une requete de controle contre un proprietaire inexistant a reussi sans retourner de donnees utilisateur.
- Tests cibles : PASS, 14/14. Suite complete : PASS, 215/215. ESLint : PASS. Build production : PASS, 116 routes. Requete PostgreSQL parametree avec proprietaire inexistant : PASS, 0 ligne.
- Statut PARTIAL : la revue navigateur responsive reste a faire. Details : [TASK-MIG-198-dashboard-v2-best-sellers.md](./TASK-MIG-198-dashboard-v2-best-sellers.md).

## MIG-199 - panneau Contacts du Dashboard V2

- Le panneau Gull `Mutual Friends` devient `Contacts` et affiche jusqu'a six contacts reels appartenant au compte connecte, avec recherche par nom/e-mail via l'API existante. Les statuts sont decrits comme ceux de la fiche; aucune amitie reciproque, presence temps reel ou invitation sociale n'est pretendue.
- `@playwright/test` est ajoute a `apps/web`, avec config Chromium bureau/mobile. Tests cibles 3/3, suite 224/224, ESLint et build production (116 routes) : PASS. Les tests Playwright confirment le formulaire, le refus d'accès et la réponse 200 du logo dans le bundle autonome.
- Statut PARTIAL : la revue authentifiee responsive reste a faire; le téléchargement de la révision Chromium dédiée et le nettoyage du runner Windows restent incomplets. Details : [TASK-MIG-199-dashboard-v2-contacts.md](./TASK-MIG-199-dashboard-v2-contacts.md) et [TASK-MIG-202-playwright-standalone-smoke.md](./TASK-MIG-202-playwright-standalone-smoke.md).

## MIG-200 - messages reçus du Dashboard V2

- Le panneau Gull `Notification` affiche maintenant jusqu'a six messages reels recus par le compte actif, avec sujet, expediteur, date et indicateur non lu. Le corps n'est pas charge et les liens ouvrent `/inbox`.
- Les alertes Gull fictives sur tâches, trafic, commandes, nouveaux comptes et mises a jour restent exclues, car elles ne correspondent pas a des evenements persistés.
- Tests cibles 3/3, suite complète 221/221, ESLint et build production (116 routes) : PASS. Statut PARTIAL jusqu'à la revue visuelle authentifiée. Details : [TASK-MIG-200-dashboard-v2-inbox-messages.md](./TASK-MIG-200-dashboard-v2-inbox-messages.md).

## MIG-201 - fenêtre de zoom ECharts

- Le choix `6 derniers mois` lit maintenant la plage UTC glissante complète, y compris lors d'un changement d'année. `Année en cours` exclut les mois futurs.
- Les panneaux Chart.js sont aussi audités dans la matrice : les dix ont un composant alimenté par des ventes payées ou des statuts owner-scoped; leur revue visuelle reste à faire.
- Tests ciblés 6/6, suite 224/224, ESLint et build production (116 routes) : PASS. Statut PARTIAL pour la revue visuelle authentifiée. Details : [TASK-MIG-201-echarts-zoom-window-correction.md](./TASK-MIG-201-echarts-zoom-window-correction.md).

## MIG-203 - zoom de série temporelle ApexCharts

- Le panneau Gull `Zoomable timeseries` de `/charts/apex-line` trace les factures payées réelles. Il réutilise les commandes accessibles six mois glissants/année en cours; le cours boursier Gull n'est pas présenté comme réel.
- La couverture Apex Line passe de trois à quatre panneaux alimentés; quatre autres variantes restent sans contrat métier adapté.
- Tests ciblés 9/9, suite 225/225, ESLint et build production (116 routes) : PASS. Statut PARTIAL jusqu'à revue visuelle authentifiée. Details : [TASK-MIG-203-apex-line-invoice-zoom.md](./TASK-MIG-203-apex-line-invoice-zoom.md).

## MIG-195 - table New Users admin du Dashboard V4

- La table `New Users` affiche jusqu'a six comptes recents uniquement apres verification cote serveur d'une session `ADMIN` active. Elle ne selectionne aucun hash de mot de passe et n'invente pas d'avatars ni d'actions de suppression.
- Les colonnes sont nom, e-mail, role, etat actif et date UTC; les comptes sont tries par creation recente. Les sessions USER voient un etat reserve aux administrateurs sans recevoir la liste.
- Tests cibles : PASS, 12/12. Suite complete : PASS, 211/211. ESLint : PASS. Build production : PASS, 116 routes.
- Statut PARTIAL : la connexion locale est retablie; la revue navigateur authentifiee et le controle responsive restent a faire. Details : [TASK-MIG-195-dashboard-v4-admin-new-users.md](./TASK-MIG-195-dashboard-v4-admin-new-users.md).

## MIG-194 - montant Income du Dashboard V4

- La tuile INCOME utilise le total annuel des factures payees du proprietaire connecte, en centimes exacts avant formatage. Les tuiles Approve, Transaction et Sales restent sans valeur plutot que d'etre assimilees a des mesures de facture.
- Les sources HTML large et les trois variantes Gull de layout ont ete controlees; elles conservent le meme montant INCOME fictif, qui n'est pas reproduit.
- Tests cibles : PASS, 10/10. Suite complete : PASS, 209/209. ESLint : PASS. Build production : PASS, 116 routes.
- Statut PARTIAL : PostgreSQL est accessible et synchronise; la revue navigateur responsive reste a faire. Details : [TASK-MIG-194-dashboard-v4-income-stat.md](./TASK-MIG-194-dashboard-v4-income-stat.md).

## MIG-193 - second panneau Apex Bubble sur les factures

- Les panneaux Simple Bubble et 3D Bubble reprennent les factures payees du proprietaire, groupees par jour UTC : le montant est sur l'axe vertical et le nombre de factures determine le rayon.
- Le second panneau emploie un degrade radial. Les series d'equipes ou de produits generees aleatoirement par Gull ne sont pas conservees.
- Tests cibles : PASS, 3/3. Suite complete : PASS, 209/209. ESLint : PASS. Build production : PASS, 116 routes.
- Statut PARTIAL : PostgreSQL est accessible et synchronise; aucun audit responsive visuel n'est encore annonce. Details : [TASK-MIG-193-apex-bubble-gradient-series.md](./TASK-MIG-193-apex-bubble-gradient-series.md).

## MIG-192 - Scatter simple des volumes et montants mensuels

- Le panneau Scatter simple place chaque mois selon le nombre de factures payees et leur montant total. Le panneau Datetime conserve les factures payees individuelles par date d'emission.
- Les deux series sont owner-scoped; les deux panneaux exposent une table accessible et gardent les axes coherents avec leur mesure.
- Tests cibles : PASS, 11/11. Suite complete : PASS, 209/209. ESLint : PASS. Build production : PASS, 116 routes.
- Statut PARTIAL : les deux panneaux utilisent les donnees reelles; la revue visuelle responsive reste a faire. Details : [TASK-MIG-192-apex-scatter-volume-revenue.md](./TASK-MIG-192-apex-scatter-volume-revenue.md).

## MIG-191 - quatre panneaux Apex Mix sur les factures

- Les quatre panneaux combinent des factures payees owner-scoped (montant et nombre) et les volumes mensuels par statut : ligne/colonnes, plusieurs axes, ligne/aire et ligne/colonnes/aire.
- Chaque variante utilise des graphiques distincts; une table accessible montre les montants et comptes sous-jacents. Montants et volumes sont mis a l'echelle separement.
- Tests cibles : PASS, 8/8. Suite complete : PASS, 208/208. ESLint : PASS. Build production : PASS, 116 routes.
- Statut PARTIAL : les quatre panneaux ont une source reelle; la revue visuelle responsive reste a faire. Details : [TASK-MIG-191-apex-mix-invoice-series.md](./TASK-MIG-191-apex-mix-invoice-series.md).

## MIG-190 - aires empilees des statuts de facture Apex Area

- Le panneau Stacked Area expose les factures mensuelles du compte courant par statut, avec une aire empilee, legende et table accessible.
- La selection par pointeur et le select clavier avec annonce live existants dans le panneau ECharts partage sont conserves.
- Tests cibles : PASS, 6/6. Suite complete : PASS, 208/208. ESLint : PASS. Build production : PASS, 116 routes.
- Statut PARTIAL : quatre panneaux sur six de la page Area utilisent des donnees reelles; les variantes restantes et la revue visuelle restent ouvertes. Details : [TASK-MIG-190-apex-area-stacked-statuses.md](./TASK-MIG-190-apex-area-stacked-statuses.md).

## MIG-189 - chronologie mensuelle reelle dans Apex Area

- Le panneau Timeline remplace ses cours fictifs par les ventes payees mensuelles du compte courant, avec remplissage en degrade et table accessible. Les boutons de plage du template etaient commentes; aucune action inactive n'est reproduite.
- Tests cibles : a executer. Suite, ESLint et build : a executer.
- Statut PARTIAL : trois panneaux sur six utilisent des donnees reelles; les panneaux restants et la revue visuelle restent ouverts. Details : [TASK-MIG-189-apex-area-timeline.md](./TASK-MIG-189-apex-area-timeline.md).

## MIG-188 - panneau Apex Spline Area sur ventes payees

- Le panneau Spline Area Gull utilisait deux series horaires de demonstration. La cible affiche les ventes mensuelles de factures payees du proprietaire connecte avec une courbe lisse et une aire remplie; le tableau accessible expose les valeurs.
- MIG-189 et MIG-190 ont ensuite porte la couverture Apex Area a quatre panneaux sur six.
- Les autres variantes Area restent en attente lorsqu'elles necessitent des valeurs negatives, des trous de telemetrie ou des series sans contrat.
- Tests cibles : PASS, 8/8. Suite complete : PASS, 208/208. ESLint : PASS. Build production : PASS, 116 routes.
- Statut PARTIAL : deux panneaux sur six de la page Area sont alimentes par des donnees reelles; details : [TASK-MIG-188-apex-area-spline-sales.md](./TASK-MIG-188-apex-area-spline-sales.md).

## MIG-187 - variantes mensuelles du graphique Apex Column

- Le panneau initial garde les ventes mensuelles de factures payees. Les panneaux Gull 1, 2 et 4 affichent les totaux etiquetes, les statuts empiles et les totaux distribues par couleur avec les factures du proprietaire connecte.
- Le panneau 3 a valeurs negatives reste vide faute de contrat pour notes de credit ou autre mesure negative.
- Tests cibles : PASS, 8/8. Suite complete : PASS, 208/208. ESLint : PASS. Build production : PASS, 116 routes.
- Statut PARTIAL : quatre panneaux sur cinq ont des donnees reelles; panneau negatif et revue visuelle responsive en attente. Details : [TASK-MIG-187-apex-column-monthly-variants.md](./TASK-MIG-187-apex-column-monthly-variants.md).

## MIG-186 - variantes mensuelles du graphique Apex Bar

- Les panneaux Gull 0, 1, 2, 4 et 5 utilisent maintenant les factures du proprietaire connecte : total simple, series groupees, empilement, etiquettes et motifs. Chaque rendu garde une table accessible.
- Le panneau Gull a valeurs negatives reste sans donnees : aucun contrat de population ou de notes de credit ne justifie une serie negative.
- Tests cibles : PASS, 8/8. Suite complete : PASS, 208/208. ESLint : PASS. Build production : PASS, 116 routes.
- Statut PARTIAL : cinq panneaux sur six alimentes; panneau negatif et revue visuelle responsive en attente. Details : [TASK-MIG-186-apex-bar-monthly-variants.md](./TASK-MIG-186-apex-bar-monthly-variants.md).

## MIG-185 - sélection Brush sur la tendance produit Apex line

- Le panneau Brush Gull contient deux courbes liées et une sélection de plage; ses données historiques étaient aléatoires.
- LIBRARY réutilise la tendance mensuelle `Product.createdAt` du propriétaire connecté. Deux curseurs clavier filtrent inclusivement le début et la fin; un aperçu indique la plage, une région live annonce les mois choisis et une table accessible donne les nombres.
- Tests ciblés : PASS, 5/5. Suite complète : PASS, 207/207. ESLint : PASS. Build production : PASS, 116 routes.
- Statut PARTIAL : trois panneaux sur huit ont des données réelles; cinq séries restent sans contrat adapté et la revue responsive est ouverte. Détails : [TASK-MIG-185-apex-product-creation-brush.md](./TASK-MIG-185-apex-product-creation-brush.md).

## MIG-183 - tendance mensuelle des créations produit dans ApexCharts

- La première série reste la courbe de factures payées; le second panneau Gull « Product Trends by Month » montrait des nombres fictifs de postes de travail.
- Le second panneau affiche désormais le nombre de produits créés par mois UTC pour le propriétaire authentifié, depuis `Product.createdAt`. Une table accessible fournit les douze valeurs; l'état vide est conservé sans données d'exemple.
- MIG-185 has since migrated the Brush panel; five other line panels still lack weather, market, social, realtime, or traffic data contracts.
- Tests ciblés : PASS, 7/7. Suite complète : PASS, 207/207. ESLint : PASS. Build production : PASS, 116 routes.
- Statut PARTIAL : apres MIG-185, trois panneaux sur huit sont alimentes; cinq sources metier et la revue responsive restent ouvertes.

## MIG-184 - panneaux Apex Pie/Donut mappés aux statuts et catégories réels

- La page garde distincts le camembert des statuts (panneau Gull 1) et son anneau (panneau Gull 2); les deux utilisent la même répartition de factures owner-scoped avec leur rendu propre.
- Les panneaux monochrome, dégradé et à motifs (Gull 3 à 5) présentent les produits du compte par catégorie; chacun a sa variante, sa légende et son tableau accessible.
- Le sixième panneau avec images reste sans source fiable : `Product.photoPath` est nullable mais aucun service ni flux d'upload ne le renseigne; les images Gull sont des exemples fixes.
- Tests ciblés : PASS, 6/6. Suite complète : PASS, 207/207. ESLint : PASS. Build production : PASS, 116 routes.
- Statut PARTIAL : cinq panneaux sur six sont alimentés par des données du compte; la variante image et la revue visuelle restent ouvertes. Détails : [TASK-MIG-184-apex-catalog-category-pie.md](./TASK-MIG-184-apex-catalog-category-pie.md).

## MIG-182 - validation actuelle des vues Task Manager

- Gull conserve deux sources distinctes : `task-manager-2.html` et `task-manager-list.html`; elles mappent vers `/tasks/board` et `/tasks/list`.
- Les deux écrans lisent et modifient des tâches PostgreSQL owner-scoped via `/api/tasks`; le tableau ajoute ses filtres UTC et la liste garde recherche, filtres, pagination et tailles 15/25/50/75/100. Les cartes et lignes Gull fictives sont omises.
- Validation du 2026-11-08 : tests Task Manager/date PASS, 6/6; suite complète PASS, 201/201; ESLint PASS; build production PASS, 116 routes.
- Statut PARTIAL : le schéma `Task` ne comporte pas d’affectations ni de modèle d’équipe, donc les membres fictifs ne sont pas reproduits. La revue visuelle responsive reste à faire car l’hôte navigateur de l’environnement est indisponible. Détails : [TASK-MIG-182-task-manager-current-coverage.md](./TASK-MIG-182-task-manager-current-coverage.md).

## MIG-181 - secteurs radiaux des statuts ECharts

- Le seizieme panneau de `/charts/echarts` reprend les nombres par statut dans une variante polaire a rayons proportionnels.
- Les comptes, leur legende et leur table sont alimentes par la source owner-scoped.
- Tests cibles : PASS, 4/4. Suite complete : PASS, 201/201. ESLint : PASS. Build production : PASS, 116 routes.
- Statut PARTIAL : seize panneaux sur dix-sept utilisent des donnees reelles; les ventes par pays et la revue visuelle restent en attente. Details : [TASK-MIG-181-echarts-rose-invoice-status.md](./TASK-MIG-181-echarts-rose-invoice-status.md).

## MIG-180 - pointeur sur aire empilee ECharts

- Le treizieme panneau de `/charts/echarts` met en evidence le mois survole dans l aire empilee par statut; un select clavier donne le meme detail.
- Une region live annonce les nombres du mois et le tableau accessible garde la serie annuelle owner-scoped.
- Tests cibles : PASS, 4/4. Suite complete : PASS, 201/201. ESLint : PASS. Build production : PASS, 116 routes.
- Statut PARTIAL : quinze panneaux sur dix-sept sont alimentes par des donnees reelles; le panneau geographique et le graphique a secteurs empiles restent sans contrat adapte, de meme que la revue visuelle. Details : [TASK-MIG-180-echarts-stacked-area-pointer.md](./TASK-MIG-180-echarts-stacked-area-pointer.md).

## MIG-179 - zoom accessible des ventes ECharts

- Le huitieme panneau de `/charts/echarts` permet de choisir au clavier entre les six derniers mois et l annee en cours.
- Les montants mensuels proviennent du resume owner-scoped; l etat actif est annonce et le tableau accessible suit la periode choisie.
- Tests cibles : PASS, 1/1. Suite complete : PASS, 201/201. ESLint : PASS. Build production : PASS, 116 routes.
- Statut PARTIAL : quatorze panneaux sur dix-sept utilisent des donnees reelles; trois panneaux sans contrats adaptes et la revue visuelle restent a faire. Details : [TASK-MIG-179-echarts-sales-zoom.md](./TASK-MIG-179-echarts-sales-zoom.md).

## MIG-178 - aire empilee des statuts ECharts

- Le douzieme panneau de `/charts/echarts` cumule les volumes mensuels des factures payees, en attente, brouillons et annulees dans une aire empilee.
- Les couches utilisent les donnees de statut owner-scoped; le tableau accessible garde les comptes exacts par mois.
- Tests cibles : PASS, 4/4. Suite complete : PASS, 201/201. ESLint : PASS. Build production : PASS, 116 routes.
- Statut PARTIAL : treize panneaux sur dix-sept sont relies a des factures; quatre panneaux et la revue visuelle restent a faire. Details : [TASK-MIG-178-echarts-stacked-status-area.md](./TASK-MIG-178-echarts-stacked-status-area.md).

## MIG-177 - bulles de factures payees dans ECharts

- Le dix-septieme panneau de `/charts/echarts` regroupe le montant paye par date et le nombre de factures dans le rayon des bulles.
- La requete et le calcul sont owner-scoped; aucun client n est selectionne et la table accessible liste les valeurs reelles.
- Tests cibles : PASS, 3/3. Suite complete : PASS, 201/201. ESLint : PASS. Build production : PASS, 116 routes.
- Statut PARTIAL : douze panneaux sur dix-sept utilisent des donnees reelles; cinq panneaux et la revue visuelle restent a faire. Details : [TASK-MIG-177-echarts-paid-invoice-bubbles.md](./TASK-MIG-177-echarts-paid-invoice-bubbles.md).

## MIG-176 - secteurs ECharts par statut de facture

- Le quinzieme panneau de `/charts/echarts` affiche les nombres annuels des factures par statut dans un graphique circulaire.
- La repartition, sa legende et son tableau accessible reutilisent la requete owner-scoped existante.
- Tests cibles : PASS, 4/4. Suite complete : PASS, 201/201. ESLint : PASS. Build production : PASS, 116 routes.
- Statut PARTIAL : onze panneaux sur dix-sept utilisent des donnees reelles; six panneaux et la revue visuelle restent a faire. Details : [TASK-MIG-176-echarts-invoice-status-pie.md](./TASK-MIG-176-echarts-invoice-status-pie.md).

## MIG-175 - aires ECharts a partir des ventes mensuelles

- Les panneaux 11 et 14 de `/charts/echarts` tracent respectivement l aire des montants payes et sa variante pleine.
- Les deux variantes utilisent le resume annuel owner-scoped et gardent le tableau accessible des montants.
- Tests cibles : PASS, 1/1. Suite complete : PASS, 201/201. ESLint : PASS. Build production : PASS, 116 routes.
- Statut PARTIAL : dix panneaux sur dix-sept utilisent des factures reelles; sept panneaux et la revue visuelle restent a faire. Details : [TASK-MIG-175-echarts-sales-areas.md](./TASK-MIG-175-echarts-sales-areas.md).

## MIG-174 - donut et jauge ECharts

- Les panneaux 9 et 10 de `/charts/echarts` affichent la repartition annuelle des statuts en anneau et la part actuellement payee en jauge radiale.
- Les series proviennent de factures owner-scoped et gardent leurs tableaux accessibles.
- Tests cibles : PASS, 4/4. Suite complete : PASS, 201/201. ESLint : PASS. Build production : PASS, 116 routes.
- Statut PARTIAL : huit panneaux sur dix-sept utilisent des donnees reelles; neuf panneaux et la revue visuelle restent a faire. Details : [TASK-MIG-174-echarts-donut-gauge.md](./TASK-MIG-174-echarts-donut-gauge.md).

## MIG-173 - variante combinee des barres multiples ECharts

- Le septieme panneau de `/charts/echarts` combine le nombre mensuel de factures emises avec le montant mensuel paye.
- Les deux series et le tableau accessible proviennent des donnees du compte connecte.
- Tests cibles : PASS, 1/1. Suite complete : PASS, 201/201. ESLint : PASS. Build production : PASS, 116 routes.
- Statut PARTIAL : six panneaux sur dix-sept sont alimentes par des donnees reelles; onze panneaux et la revue visuelle restent a faire. Details : [TASK-MIG-173-echarts-multi-bar-combo.md](./TASK-MIG-173-echarts-multi-bar-combo.md).

## MIG-172 - barres simples et groupees dans ECharts

- Les panneaux 5 et 6 de `/charts/echarts` montrent respectivement les montants mensuels payes et les nombres mensuels par statut.
- Les ventes annuelles et statuts de facture restent limites au compte authentifie; les deux composants exposent des tableaux accessibles.
- Tests cibles : PASS, 4/4. Suite complete : PASS, 201/201. ESLint : PASS. Build production : PASS, 116 routes.
- Statut PARTIAL : cinq panneaux sur dix-sept sont relies a des factures reelles; douze panneaux et la revue visuelle restent a faire. Details : [TASK-MIG-172-echarts-simple-grouped-bars.md](./TASK-MIG-172-echarts-simple-grouped-bars.md).

## MIG-171 - lignes de ventes et statuts dans ECharts

- Les panneaux 3 et 4 de `/charts/echarts` montrent respectivement le montant mensuel des factures payees et les comptes mensuels par statut.
- Le resume chiffre et la serie multi-lignes sont owner-scoped et comportent des tableaux accessibles.
- Tests cibles : PASS, 1/1. Suite complete : PASS, 201/201. ESLint : PASS. Build production : PASS, 116 routes.
- Statut PARTIAL : trois panneaux sur dix-sept utilisent des factures reelles; les autres series et la revue visuelle restent a faire. Details : [TASK-MIG-171-echarts-sales-and-status-lines.md](./TASK-MIG-171-echarts-sales-and-status-lines.md).

## MIG-170 - aire polaire annuelle des statuts dans Chart.js

- Le dixieme panneau de `/charts/chartjs` represente quatre statuts de facture par secteurs polaires dont les rayons varient avec leurs nombres annuels.
- La requete owner-scoped fournit les comptes; un tableau indique les nombres et rayons relatifs par statut.
- Tests cibles : PASS, 4/4. Suite complete : PASS, 201/201. ESLint : PASS. Build production : PASS, 116 routes.
- Les dix panneaux Chart.js sont maintenant relies a des donnees reelles; la revue visuelle aux largeurs requises reste a faire. Details : [TASK-MIG-170-chartjs-invoice-status-polar-area.md](./TASK-MIG-170-chartjs-invoice-status-polar-area.md).

## MIG-169 - secteur annuel des statuts dans Chart.js

- Le neuvieme panneau de `/charts/chartjs` affiche les nombres annuels de factures par statut dans un graphique circulaire.
- La repartition, la legende et le tableau accessible proviennent des donnees owner-scoped.
- Tests cibles : PASS, 1/1. Suite complete : PASS, 201/201. ESLint : PASS. Build production : PASS, 116 routes.
- Statut PARTIAL : neuf panneaux sur dix utilisent des factures reelles; le panneau Aire polaire et la revue visuelle restent a faire. Details : [TASK-MIG-169-chartjs-invoice-status-pie.md](./TASK-MIG-169-chartjs-invoice-status-pie.md).

## MIG-168 - donut annuel des statuts dans Chart.js

- Le huitieme panneau de `/charts/chartjs` montre le nombre annuel de factures par statut dans un anneau.
- Le total, la legende et le tableau accessible viennent de la requete owner-scoped de statuts.
- Tests cibles : PASS, 4/4. Suite complete : PASS, 201/201. ESLint : PASS. Build production : PASS, 116 routes.
- Statut PARTIAL : huit panneaux sur dix sont relies a des factures; deux panneaux et la revue visuelle restent a faire. Details : [TASK-MIG-168-chartjs-invoice-status-donut.md](./TASK-MIG-168-chartjs-invoice-status-donut.md).

## MIG-167 - radar trimestriel dans Chart.js

- Le septieme panneau de `/charts/chartjs` compare sur quatre trimestres les nombres de factures payees, en attente, brouillons et annulees.
- Il reutilise la requete owner-scoped de statuts et le tableau accessible des valeurs trimestrielles.
- Tests cibles : PASS, 4/4. Suite complete : PASS, 201/201. ESLint : PASS. Build production : PASS, 116 routes.
- Statut PARTIAL : sept panneaux sur dix sont alimentes par des factures; trois panneaux et la revue visuelle restent a faire. Details : [TASK-MIG-167-chartjs-quarterly-status-radar.md](./TASK-MIG-167-chartjs-quarterly-status-radar.md).

## MIG-166 - graphique combine des volumes et ventes Chart.js

- Le sixieme panneau de `/charts/chartjs` superpose le compte mensuel de factures emises et le montant paye par mois.
- Les deux series viennent des requetes du compte connecte et le tableau accessible reprend les totaux mensuels.
- Tests cibles : PASS, 1/1. Suite complete : PASS, 201/201. ESLint : PASS. Build production : PASS, 116 routes.
- Statut PARTIAL : six panneaux sur dix sont relies a des donnees reelles; quatre series et la revue visuelle restent a faire. Details : [TASK-MIG-166-chartjs-volume-sales-combo.md](./TASK-MIG-166-chartjs-volume-sales-combo.md).

## MIG-165 - barres horizontales annuelles dans Chart.js

- Le cinquieme panneau de `/charts/chartjs` affiche les montants mensuels des factures payees en barres horizontales.
- Le resume annuel owner-scoped fournit les montants et nombres; le tableau accessible les expose par mois.
- Tests cibles : PASS, 1/1. Suite complete : PASS, 201/201. ESLint : PASS. Build production : PASS, 116 routes.
- Statut PARTIAL : cinq panneaux sur dix sont relies aux factures; cinq panneaux et la revue visuelle restent a faire. Details : [TASK-MIG-165-chartjs-horizontal-invoice-sales.md](./TASK-MIG-165-chartjs-horizontal-invoice-sales.md).

## MIG-164 - barres annuelles des factures payees dans Chart.js

- Le quatrieme panneau de `/charts/chartjs` presente le montant mensuel des factures payees de l annee en barres.
- La requete et le resume owner-scoped existants sont reutilises; le tableau accessible fournit les montants et nombres de factures mensuels.
- Tests cibles : PASS, 1/1. Suite complete : PASS, 201/201. ESLint : PASS. Build production : PASS, 116 routes.
- Statut PARTIAL : quatre panneaux sur dix sont relies a des factures; six panneaux et la revue visuelle restent a faire. Details : [TASK-MIG-164-chartjs-annual-paid-invoice-bars.md](./TASK-MIG-164-chartjs-annual-paid-invoice-bars.md).

## MIG-163 - barres regroupees de statuts dans Chart.js

- Le troisieme panneau de `/charts/chartjs` compare chaque mois les nombres de factures payees, en attente, brouillons et annulees avec des barres regroupees.
- La serie vient de la requete de statuts owner-scoped; le tableau accessible reprend les comptes exacts par mois.
- Tests cibles : PASS, 4/4. Suite complete : PASS, 201/201. ESLint : PASS. Build production : PASS, 116 routes.
- Statut PARTIAL : trois panneaux sur dix sont maintenant alimentes par les factures; les autres series et la revue visuelle restent a faire. Details : [TASK-MIG-163-chartjs-grouped-invoice-status.md](./TASK-MIG-163-chartjs-grouped-invoice-status.md).

## MIG-162 - nombre et montants dans Chart.js

- Le deuxieme panneau de `/charts/chartjs` compare les nombres de factures payees par mois en barres avec leur montant USD en courbe, sur six mois.
- Les deux series viennent du resume owner-scoped commun, et le tableau accessible donne les nombres et montants par mois.
- Tests cibles : PASS, 3/3. Suite complete : PASS, 201/201. ESLint : PASS. Build production : PASS, 116 routes.
- Statut PARTIAL : deux panneaux sur dix sont relies a des factures reelles; les autres series et la revue visuelle restent a faire. Details : [TASK-MIG-162-chartjs-invoice-count-revenue.md](./TASK-MIG-162-chartjs-invoice-count-revenue.md).

## MIG-161 - demi-jauge radiale graduee

- Le septieme panneau de `/charts/apex-radial-bar` affiche la part des factures payees sur une demi-jauge avec onze graduations.
- Les valeurs restent owner-scoped et partagent le tableau accessible des statuts de facture.
- Tests cibles : PASS, 4/4. Suite complete : PASS, 201/201. ESLint : PASS. Build production : PASS, 116 routes.
- Le panneau avec image et la revue visuelle restent en attente. Details : [TASK-MIG-161-apex-radial-half-gauge.md](./TASK-MIG-161-apex-radial-half-gauge.md).

## MIG-160 - jauge angulaire radiale des factures payees

- Le sixieme panneau de `/charts/apex-radial-bar` affiche la part actuelle des factures payees sur une demi-jauge.
- Les donnees restent celles du compte connecte et reprennent le tableau accessible de la mesure partagee.
- Tests cibles : PASS, 4/4. Suite complete : PASS, 201/201. ESLint : PASS. Build production : PASS, 116 routes.
- Statut PARTIAL; les panneaux image et demi-jauge restent a traiter, ainsi que la revue visuelle. Details : [TASK-MIG-160-apex-radial-gauge.md](./TASK-MIG-160-apex-radial-gauge.md).

## MIG-159 - jauge radiale avec degrade

- Le quatrieme panneau radial reprend la part de factures payees et la presente avec un degrade SVG violet-cyan.
- Tests cibles : PASS, 4/4. Suite complete : PASS, 201/201. ESLint : PASS. Build production : PASS, 116 routes.
- Statut PARTIAL, revue visuelle en attente. Details : [TASK-MIG-159-apex-radial-gradient.md](./TASK-MIG-159-apex-radial-gradient.md).

## MIG-158 - ventes trimestrielles dans Apex Radar

- Le troisieme panneau de `/charts/apex-radar` affiche les montants des factures payees par trimestre, formes en radar rempli.
- La source est le resume de factures payees du compte connecte; les montants restent en centimes entiers jusqu au rendu, et un tableau accessible indique les totaux exacts.
- Tests cibles : PASS, 4/4. Suite complete : PASS, 201/201. ESLint : PASS. Build production : PASS, 116 routes.
- Statut PARTIAL : trois series Radar utilisent maintenant des donnees reelles; la revue visuelle authentifiee/responsive reste a faire. Details : [TASK-MIG-158-apex-radar-quarterly-paid-sales.md](./TASK-MIG-158-apex-radar-quarterly-paid-sales.md).

## MIG-157 - jauge radiale a angle personnalise

- Le troisieme panneau de `/charts/apex-radial-bar` utilise une jauge en arc de 270 degres pour la part actuelle des factures payees cette annee.
- Il partage la source owner-scoped deja utilisee par la jauge complete; la nouvelle variante conserve le texte, l alternative et le tableau accessible.
- Tests cibles : PASS, 4/4. Suite complete : PASS, 201/201. ESLint : PASS. Build production : PASS, 116 routes.
- Les autres panneaux et la revue visuelle authentifiee/responsive restent a faire. Statut PARTIAL. Details : [TASK-MIG-157-apex-radial-angle.md](./TASK-MIG-157-apex-radial-angle.md).

## MIG-156 - radar multi-series par trimestre

- Le deuxieme panneau de `/charts/apex-radar` compare les nombres de factures payees, en attente, brouillons et annulees entre les quatre trimestres.
- Les donnees viennent de la requete owner-scoped existante; le tableau adjacent donne les comptes trimestriels exacts.
- Tests cibles : PASS, 4/4. Suite complete : PASS, 201/201. ESLint : PASS. Build production : PASS, 116 routes.
- Le troisieme panneau et la revue visuelle authentifiee/responsive restent a faire. Statut PARTIAL. Details : [TASK-MIG-156-apex-radar-quarterly-status.md](./TASK-MIG-156-apex-radar-quarterly-status.md).

## MIG-155 - parts multi-radiales des statuts de facture

- Le deuxieme panneau de `/charts/apex-radial-bar` montre quatre jauges, une par statut connu, avec leur part parmi les factures annuelles du compte connecte.
- Les nombres et pourcentages sont accessibles dans un tableau; la page lit uniquement les factures owner-scoped deja utilisees par son premier panneau.
- Tests cibles : PASS, 4/4. Suite complete : PASS, 201/201. ESLint : PASS. Build production : PASS, 116 routes.
- Les autres panneaux et la revue visuelle authentifiee/responsive restent a faire. Statut PARTIAL. Details : [TASK-MIG-155-apex-radial-multi-invoice-status.md](./TASK-MIG-155-apex-radial-multi-invoice-status.md).

## MIG-154 - donut des statuts de facture dans Apex Pie/Donut

- Le deuxieme panneau de `/charts/apex-pie-donut` affiche la meme repartition annuelle reelle des factures du compte connecte en anneau, avec le nombre total au centre.
- Les donnees restent limitees au proprietaire authentifie; le tableau accessible reprend les statuts et leurs nombres.
- Tests cibles : PASS, 4/4. Suite complete : PASS, 201/201. ESLint : PASS. Build production : PASS, 116 routes.
- Les quatre autres panneaux et la revue visuelle authentifiee/responsive restent a faire. Statut PARTIAL. Details : [TASK-MIG-154-apex-donut-invoice-status.md](./TASK-MIG-154-apex-donut-invoice-status.md).

## MIG-153 - nuage chronologique des factures payees dans Apex Scatter

- Le second panneau de `/charts/apex-scatter` affiche une facture payee comme point date UTC d emission / montant. La requete est limitee au proprietaire connecte et a l annee UTC courante; aucun identifiant client n est expose.
- Tests cibles : PASS, 3/3. Suite complete : PASS, 201/201. ESLint : PASS. Build production : PASS, 116 routes.
- Revue visuelle authentifiee et responsive aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : en attente. Le premier panneau reste sans serie faute de contrat de donnees adapte.
- Statut PARTIAL. Details : [TASK-MIG-153-apex-scatter-invoice-points.md](./TASK-MIG-153-apex-scatter-invoice-points.md).

## MIG-152 - bulles des factures payees dans Apex Bubble

- Le premier panneau de `/charts/apex-bubble` mappe date UTC d emission vers le montant paye journalier; la taille de bulle represente le nombre de factures du jour.
- Aucune information de client n est requise ni rendue. Le second panneau 3D reste vide.
- Tests cibles : PASS, 3/3. Suite complete, lint et build apres MIG-152 : en attente. Revue visuelle responsive : en attente.
- Statut PARTIAL. Details : [TASK-MIG-152-apex-bubble-paid-invoices.md](./TASK-MIG-152-apex-bubble-paid-invoices.md).

## MIG-151 - repartition reelle des factures dans Apex Radar

- Le premier radar de `/charts/apex-radar` compare les nombres owner-scoped de factures payees, en attente, brouillons et annulees cette annee.
- Les deux autres graphiques et leur interaction de mise a jour restent sans serie tant que la source correspondante manque.
- Tests cibles : PASS, 4/4; suite complete : PASS, 197/197; lint : PASS; build production : PASS, 116 routes. Revue visuelle responsive : en attente.
- Statut PARTIAL. Details : [TASK-MIG-151-apex-radar-invoice-status.md](./TASK-MIG-151-apex-radar-invoice-status.md).

## MIG-150 - serie Revenue reelle dans Apex Mix

- Le panneau multi-axes de `/charts/apex-mix` est adapte en ? ventes facturees ? avec le service de ventes payees owner-scoped; aucun montant n est presente comme cashflow ou valeur de marche.
- Les trois autres panneaux et les series source non modelisees restent vides.
- Tests cibles : PASS, 3/3; suite complete : PASS, 197/197; lint : PASS; build production : PASS, 116 routes. Revue visuelle responsive : en attente.
- Statut PARTIAL. Details : [TASK-MIG-150-apex-mix-invoice-revenue.md](./TASK-MIG-150-apex-mix-invoice-revenue.md).

## MIG-149 - part des factures payees dans le radial bar Apex

- Le premier panneau de `/charts/apex-radial-bar` affiche la part annuelle des factures au statut paye; le calcul distingue statut actuel et date d emission.
- Les six autres radials restent vides faute de sources correspondantes.
- Tests cibles : PASS, 4/4; suite complete : PASS, 197/197; lint : PASS; build production : PASS, 116 routes. Revue visuelle responsive : en attente.
- Statut PARTIAL. Details : [TASK-MIG-149-apex-radial-invoice-share.md](./TASK-MIG-149-apex-radial-invoice-share.md).

## MIG-148 - factures par statut dans le graphique Apex Pie/Donut

- Le premier panneau de `/charts/apex-pie-donut` presente la repartition annuelle des factures `paid`, `pending`, `draft` et `void` de l utilisateur connecte.
- Le total est derive de la requete owner-scoped existante; les cinq autres graphiques restent sans source metier correspondante.
- Tests cibles : PASS, 3/3; suite complete : PASS, 196/196; lint : PASS; build production : PASS, 116 routes. Revue visuelle responsive : en attente.
- Statut PARTIAL. Details : [TASK-MIG-148-apex-pie-invoice-status.md](./TASK-MIG-148-apex-pie-invoice-status.md).

## MIG-147 - produits reels sur Dashboard V3

- Les deux panneaux Gull ? Product featured ? presentent maintenant les deux produits recents du proprietaire connecte, avec categorie, description et statut de stock; aucun prix ni classement des ventes n est invente.
- La requete utilise le modele produit migre et partage ses resultats avec la route catalogue/detail. Les indicateurs sans source restent en attente.
- Tests cibles : PASS, 7/7 (`dashboard-v3-tasks.test.mjs`, `product-pages-migration.test.mjs`); suite complete : PASS, 196/196; lint : PASS; build production : PASS, 116 routes. Revue visuelle responsive : en attente.
- Statut PARTIAL. Details : [TASK-MIG-147-dashboard-v3-products.md](./TASK-MIG-147-dashboard-v3-products.md).

## MIG-146 - catalogue et fiche produit owner-scoped

- `/products` liste les produits du proprietaire connecte; `/product/[id]` ne retourne que son produit, et renvoie 404 pour un ID mal forme ou non possede.
- Le nouveau modele Prisma reprend les champs de la migration API historique : nom, categorie, description, photo_path et statut de stock. Il n ajoute pas de prix, commandes ou paiements absents de cette source.
- Tests cibles : PASS, 3/3; generation Prisma : PASS; suite complete : PASS, 195/195; lint : PASS; build production : PASS, 116 routes. Revue visuelle responsive : en attente.
- Statut PARTIAL. Details : [TASK-MIG-146-products-owner-catalog.md](./TASK-MIG-146-products-owner-catalog.md).

## MIG-145 - mini-graphique de ventes Apex

- Le premier mini-graphique de `/charts/apex-sparkline` affiche les montants mensuels des factures payees cette annee du compte connecte, au format compact.
- Les dix autres mini-graphiques, dont depenses et profits, restent sans donnees metier correspondantes.
- Tests cibles : PASS, 3/3; suite complete : PASS, 194/194; lint : PASS; build production : PASS, 116 routes. Revue visuelle responsive : en attente.
- Statut PARTIAL. Details : [TASK-MIG-145-apex-sparkline-invoice-sales.md](./TASK-MIG-145-apex-sparkline-invoice-sales.md).

## MIG-144 - ventes mensuelles dans le graphique Toast UI

- Le premier panneau de `/charts/toast-ui` presente les montants mensuels des factures payees du compte sous forme de colonnes accessibles.
- Le second panneau reste sans donnees; aucune valeur de demonstration Gull n'est declaree reelle.
- Tests cibles : PASS, 3/3; suite complete : PASS, 194/194; lint : PASS; build production : PASS, 116 routes. Revue visuelle responsive : en attente.
- Statut PARTIAL. Details : [TASK-MIG-144-toast-ui-invoice-sales.md](./TASK-MIG-144-toast-ui-invoice-sales.md).

## MIG-143 - ventes annuelles dans le graphique ECharts

- Le premier panneau de `/charts/echarts` utilise les factures payees emises cette annee par le compte connecte, sous forme de colonnes mensuelles avec table accessible.
- Les seize autres panneaux restent vides faute de contrats metier correspondants.
- Tests cibles : PASS, 3/3; suite complete : PASS, 194/194; lint : PASS; build production : PASS, 116 routes. Revue visuelle responsive : en attente.
- Statut PARTIAL. Details : [TASK-MIG-143-echarts-invoice-sales.md](./TASK-MIG-143-echarts-invoice-sales.md).

## MIG-142 - ventes semestrielles dans le graphique Chart.js

- Le premier panneau de `/charts/chartjs` regroupe les factures payees du proprietaire connecte sur six mois glissants en une courbe mensuelle; les autres graphiques Chart.js restent vides faute de sources metier correspondantes.
- L'agregation utilise des centimes entiers, des mois UTC et une requete filtree par proprietaire. Le graphique comprend un libelle accessible et une table des montants et volumes.
- Tests cibles : PASS, 3/3; suite complete : PASS, 194/194; lint : PASS; build production : PASS, 116 routes. Revue visuelle responsive : en attente.
- Statut PARTIAL. Details : [TASK-MIG-142-chartjs-invoice-sales.md](./TASK-MIG-142-chartjs-invoice-sales.md).

## MIG-141 — statuts de factures dans le graphique Apex en barres

- Le premier panneau de `/charts/apex-bar` présente les nombres mensuels de factures `paid`, `pending`, `draft` et `void` du compte courant en colonnes empilées.
- La requête est limitée au propriétaire et à l'année civile. Le graphique comporte une description accessible et une table écran-lecteur; les cinq autres panneaux restent vides.
- Tests ciblés, suite, lint et build : en cours; l'espace disque doit être libéré pour la validation complète.
- Statut PARTIAL. Détails : [TASK-MIG-141-apex-bar-invoice-statuses.md](./TASK-MIG-141-apex-bar-invoice-statuses.md).

## MIG-140 — factures mensuelles dans le graphique Apex en colonnes

- Le premier panneau de `/charts/apex-column` affiche les sommes mensuelles réelles des factures payées sous forme de colonnes; la description accessible et le tableau mensuel sont partagés avec les autres représentations.
- Les autres panneaux restent sans données faute de contrats métier dédiés.
- Tests ciblés, suite, lint et build : à exécuter; revue visuelle responsive : en attente.
- Statut PARTIAL. Détails : [TASK-MIG-140-apex-column-invoice-sales.md](./TASK-MIG-140-apex-column-invoice-sales.md).

## MIG-139 — série de factures dans le graphique Apex en aires

- Le premier panneau de `/charts/apex-area` utilise les factures payées du compte, sous forme d'aire mensuelle remplie. Les autres panneaux conservent leurs états vides faute de sources distinctes.
- Le composant partage l'agrégat serveur sécurisé, la description du graphique et le tableau accessible des montants mensuels.
- Tests ciblés : PASS, 6/6; suite complète : PASS, 190/190; lint : PASS; build de production : PASS, 116 routes. Revue visuelle responsive : en attente.
- Statut PARTIAL. Détails : [TASK-MIG-139-apex-area-invoice-sales.md](./TASK-MIG-139-apex-area-invoice-sales.md).

## MIG-138 — factures mensuelles dans le graphique Apex linéaire

- Le premier graphique linéaire de `/charts/apex-line` trace les montants mensuels de factures payées du compte connecté, à partir du service serveur partagé et des dates d'émission.
- Une table de données accessible expose les 12 mois et le nombre de factures; les sept séries Gull restantes restent vides faute de sources correspondantes.
- Tests ciblés : PASS, 7/7; suite complète : PASS, 190/190; lint : PASS; build de production : PASS, 116 routes. Revue visuelle responsive : en attente.
- Statut PARTIAL. Détails : [TASK-MIG-138-apex-line-invoice-sales.md](./TASK-MIG-138-apex-line-invoice-sales.md).

## MIG-137 — synthèse financière basée sur les factures

- Les factures `pending` alimentent une somme de créances clients; les factures `paid` alimentent le chiffre d'affaires facturé. La requête est filtrée par propriétaire de session et les centimes sont additionnés en entiers.
- Les montants ne représentent pas la trésorerie ou un résultat comptable. Le bilan, les dettes fournisseurs, les charges, les capitaux propres et le résultat net restent sans journal comptable.
- Tests ciblés : PASS, 6/6; suite complète : PASS, 188/188; lint : PASS; build de production : PASS, 116 routes. Revue visuelle et responsive : en attente.
- Statut PARTIAL. Détails : [TASK-MIG-137-finance-invoice-summary.md](./TASK-MIG-137-finance-invoice-summary.md).

## MIG-136 — ventes facturées dans Dashboard V4

- Le panneau « Sales Stats » utilise le graphique mensuel des factures payées du compte connecté, calculées selon la date d'émission et le contrat partagé avec V1/V2.
- Les commissions, transactions, pays, entreprises, utilisateurs et détails de produits restent sans source correspondante.
- Tests ciblés : PASS, 17/17; suite complète : PASS, 185/185; lint : PASS; build de production : PASS, 116 routes. Revue navigateur et responsive : en attente.
- Statut PARTIAL. Détails : [TASK-MIG-136-dashboard-v4-invoice-sales.md](./TASK-MIG-136-dashboard-v4-invoice-sales.md).

## MIG-135 — taux de tâches dans Dashboard V3

- Les deux panneaux Gull « Project Completion Rate » sont adaptés en « Taux de tâches » et « Tâches actives » : LIBRARY n'a pas d'entité Projet, mais possède des tâches avec statuts.
- L'agrégat regroupe côté serveur les tâches du propriétaire de session. `RESOLVED` et `CLOSED` forment le numérateur; les autres statuts restent actifs. Les indicateurs réseau et les sections sans source correspondante restent vides.
- Tests ciblés : PASS, 17/17; suite complète : PASS, 185/185; lint : PASS; build de production : PASS, 116 routes. Revue navigateur et responsive : en attente.
- Statut PARTIAL. Détails : [TASK-MIG-135-dashboard-v3-task-completion.md](./TASK-MIG-135-dashboard-v3-task-completion.md).

## MIG-134 — source de ventes réelles dans Dashboard V2

- Le total annuel, le graphique mensuel et la ligne de synthèse du mois précédent utilisent les factures `paid` du compte connecté; le filtre `ownerId` est appliqué côté serveur.
- Les autres mesures et tableaux restent sans source métier. Aucun auteur, produit, utilisateur ni chiffre Gull de démonstration n'est affiché comme donnée réelle.
- Tests ciblés : PASS, 14/14; suite complète : PASS, 182/182; lint : PASS; build de production : PASS, 116 routes. Revue navigateur et responsive : en attente.
- Statut PARTIAL. Détails : [TASK-MIG-134-dashboard-v2-paid-invoice-sales.md](./TASK-MIG-134-dashboard-v2-paid-invoice-sales.md).

## MIG-133 — audit de fraîcheur des manifests

- Les manifests dans `TEMPLATE/docs/` sont confirmés historiques : route map à 29 entrées, inventaire Next/Nest/Knex et contrat Bearer/Nest incompatibles avec le runtime racine.
- L’audit direct du 2026-11-11 confirme 104 correspondances courantes, 465/467 HTML Gull référencés (les deux pages marketing sont exclues par MIG-081), 9 assets dans le public Gull racine et 46 revues visuelles ouvertes.
- PARTIAL pour la migration complète : deux routes restent sans source métier et 24 portent un statut `migrated-partial-*` après MIG-204. Voir les panneaux chart encore en attente dans [SOURCE-MANIFEST-AUDIT-2026-11-11.md](./SOURCE-MANIFEST-AUDIT-2026-11-11.md).

## MIG-132 — source de ventes réelles dans Dashboard V1

- Le dashboard agrège côté serveur les factures `paid` du propriétaire connecté par date d’émission pour l’année, le mois civil précédent et la semaine civile précédente; un graphique mensuel remplace le placeholder des ventes annuelles. L’interface précise que le modèle ne stocke pas la date de règlement.
- Les montants sont calculés en centimes. Les métriques sans modèle de données associé restent explicitement en attente.
- Tests ciblés 6/6 (agrégats et route-dashboard), suite 182/182, lint et build 116 routes : PASS. La revue visuelle responsive reste à effectuer.
- Statut PARTIAL. Détails : [TASK-MIG-132-dashboard-v1-paid-invoice-sales.md](./TASK-MIG-132-dashboard-v1-paid-invoice-sales.md).

## MIG-131 — variantes HTML Laravel des écrans d’authentification

- Rattachement de `signin.html`, `forgot.html` et `signup.html` aux routes `/login`, `/forgot-password` et `/register` dans la matrice de migration.
- Les flux sont couverts fonctionnellement par les écrans d’authentification LIBRARY; l’authentification sociale et l’inscription publique restent désactivées, sans revendication de parité visuelle.
- Validation JSON et présence exacte des trois références : PASS. Contrôles runtime non relancés (mise à jour documentaire uniquement).
- Statut : PASS pour la traçabilité; PARTIAL pour la parité visuelle et les options sociales/public signup exclues. Détails : [TASK-MIG-131-auth-laravel-html-variants.md](./TASK-MIG-131-auth-laravel-html-variants.md).

## Reprise MIG-031 â€” libellÃ©s des cartes standard

- Lâ€™audit de `/uikits/cards` a trouvÃ© des titres et descriptions de dÃ©monstration encore en anglais. Ils sont localisÃ©s en franÃ§ais sans modifier les variantes Gull, les identifiants internes des onglets, les assets ni les Ã©tats sans donnÃ©es.
- RÃ©fÃ©rences : Gull Angular large/compact et `TEMPLATE/gull/html/src/cards.html` ; route cible `/uikits/cards`.
- **PASS** : tests ciblÃ©s 3/3, suite web 134/134, lint et `git diff --check`. La vÃ©rification visuelle responsive aprÃ¨s localisation reste ouverte (**PARTIAL**).
- La couverture actuelle de la matrice reste Ã  56 routes ; aucune vue UI Kit distincte ne manque dans la cible.

## Poursuite MIG-026/027 â€” badges et notation

- Les cinq familles de badges, leurs variantes de couleur, la notation Ã  Ã©toiles et les Ã©valuations dÃ©cimales sont localisÃ©es en franÃ§ais. Les identifiants dâ€™Ã©tat restent inchangÃ©s ; les dÃ©cimales sâ€™affichent selon `fr-FR`.
- Sources : Gull Angular large et compact pour `badges` et `rating` ; routes `/uikits/badges` et `/uikits/rating`.
- **PASS** : test ciblÃ© 7/7, suite web 134/134, lint et build. **PARTIAL** : validation visuelle responsive aprÃ¨s localisation encore ouverte.

## Poursuite MIG-025 â€” accordÃ©ons

- Les onglets Â« Exemple Â» et Â« Code Â», ainsi que les panneaux Â« AccordÃ©on Â» et Â« Titre enrichi Â», sont localisÃ©s. Les IDs de panneaux, lâ€™exclusivitÃ©, les Ã©tats ARIA et la navigation clavier sont conservÃ©s.
- **PASS** : test ciblÃ© 5/5, suite web 134/134, lint et build. **PARTIAL** : affichage responsive dÃ©jÃ  validÃ© avant ce changement de libellÃ©s ; revue visuelle aprÃ¨s localisation Ã  rejouer.

## Poursuite MIG-023 â€” panneaux contextuels

- Les quatre placements, le contenu enrichi et les dÃ©clencheurs de survol/commande sont maintenant dÃ©crits en franÃ§ais. Les Ã©tats Escape, clic extÃ©rieur et focus restent inchangÃ©s.
- **PASS** : suite ciblÃ©e `ui-kit-remaining-pages.test.mjs` 10/10, suite web 134/134, lint et build. **PARTIAL** : responsive visuel aprÃ¨s localisation Ã  rejouer.

## MIG-006 â€” redimensionnement des Ã©vÃ©nements calendrier

- La grille affiche maintenant les Ã©vÃ©nements sur chaque journÃ©e quâ€™ils chevauchent. La poignÃ©e de fin permet dâ€™Ã©tendre ou de rÃ©duire leur durÃ©e en glissant vers une date ; lâ€™heure locale est conservÃ©e et seul `endsAt` est patchÃ©. Lâ€™Ã©dition conserve le rÃ©glage prÃ©cis par clavier.
- Lâ€™API de plage renvoie les Ã©vÃ©nements qui chevauchent la pÃ©riode (et exclut ceux dont la fin est exactement Ã  sa borne). AccÃ¨s propriÃ©taire, authentification et contrÃ´le dâ€™origine restent appliquÃ©s.
- **PASS** : tests calendrier 5/5, suite web 133/133, intÃ©gration PostgreSQL (chevauchement et borne exclusive inclus), lint et `git diff --check`. En navigateur, extension puis rÃ©duction Ã  la souris (deux PATCH 200), Ã©dition prÃ©cise au clavier et sauvegarde par PATCH 200, segments multi-jours visibles, donnÃ©es QA supprimÃ©es et six largeurs sans dÃ©bordement.
- **PARTIAL** : la poignÃ©e redimensionne Ã  la journÃ©e ; le rÃ©glage prÃ©cis de lâ€™heure se fait dans le formulaire dâ€™Ã©dition, alternative clavier ; la paritÃ© visuelle FullCalendar nâ€™est pas revendiquÃ©e.
- Le build nâ€™a pas Ã©tÃ© relancÃ© afin de prÃ©server le serveur local partagÃ© utilisÃ© pour la validation navigateur.

## Correctif du scroll de la sidebar large

- La recherche et les sections de navigation du shell large sont contenues dans une zone `min-h-0 flex-1 overflow-y-auto`; le pied Â« Migration Gull Â» reste sÃ©parÃ© et visible.
- **PASS** : tests ciblÃ©s layout 4/4, suite web 132/132, lint et `git diff --check`. En navigateur authentifiÃ© Ã  650 px de hauteur, 2 142 px de navigation dans 411 px visibles ; le scroll atteint les derniers liens sans dÃ©placer le pied.

## MIG-006 â€” dÃ©placement natif des Ã©vÃ©nements calendrier

- Le dÃ©placement des Ã©vÃ©nements persistÃ©s utilise dÃ©sormais Pointer Events et la capture du pointeur, sans le drag-and-drop HTML qui ne livrait pas la cible correcte dans le navigateur utilisÃ©. Le drop identifie la cellule via une date locale `YYYY-MM-DD`; un clic simple continue dâ€™ouvrir lâ€™Ã©dition et le formulaire garde lâ€™alternative clavier.
- **PASS** : navigateur authentifiÃ© â€” dÃ©placement du 20 au 21 octobre, PATCH 200, heure locale 09:00 et durÃ©e dâ€™une heure conservÃ©es ; Ã©vÃ©nement QA supprimÃ©. Les six largeurs ne dÃ©bordent pas et aucune donnÃ©e QA ne reste.
- **PASS** : tests ciblÃ©s 5/5, suite 132/132, lint et `git diff --check`.
- **PARTIAL** : le glissement de redimensionnement rÃ¨gle la fin Ã  la journÃ©e ; lâ€™heure exacte et la paritÃ© visuelle FullCalendar restent hors pÃ©rimÃ¨tre.

## MIG-003 â€” variante compacte du shell Gull

- Le shell LIBRARY conserve le grand layout par dÃ©faut et propose une bascule explicite accessible vers le shell compact.
- Le regroupement large reprend dÃ©sormais les catÃ©gories Gull du mode compact â€” Dashboard, UI kits, Applications, Forms, Data Tables, Pages et Icons â€” au lieu des deux rubriques gÃ©nÃ©riques Â« Espace de travail Â» et Â« Gestion Â».
- **PASS** : validation navigateur des sept catÃ©gories et de leurs routes prÃ©sentes ; tests layout 5/5, lint et `git diff --check`.
- Le compact reprend le rail dâ€™icÃ´nes et le panneau secondaire du Gull Angular ; catÃ©gories et liens ne ciblent que des routes existantes, avec le groupe actif synchronisÃ© Ã  la route. Le drawer compact garde une fermeture mobile explicite.
- Les routes de session publiques, les Ã©crans historiques absents et la documentation externe sont Ã©cartÃ©s ; les modules propres Ã  LIBRARY sont regroupÃ©s sous Applications.
- **PASS** : tests ciblÃ©s 4/4, suite web 132/132, lint et `git diff --check`. En navigateur authentifiÃ©, bascule aller/retour, sÃ©lection clavier dâ€™un groupe, route cible, drawer mobile et six largeurs sans dÃ©bordement.
- **PARTIAL** : la paritÃ© pixel-perfect et lâ€™audit WCAG complet restent ouverts ; les destinations Gull omises ne sont pas recrÃ©Ã©es.

## Poursuite MIG-035 â€” dÃ©placement du cadrage au pointeur

- Lâ€™aperÃ§u carrÃ© utilise la mÃªme transformation de canvas que lâ€™image PNG finale ; glisser lâ€™image au pointeur ou au toucher dÃ©place le cadrage local et garde le rÃ©sultat cohÃ©rent. Les curseurs continuent de fournir une commande clavier.
- Les dimensions de sortie restent 100 Ã— 100 pixels, sans tÃ©lÃ©versement. Le cadre nâ€™est pas redimensionnable ; aucun contrat Gull de taille de sortie nâ€™est configurÃ©.
- **PASS** : tests ciblÃ©s 7/7, suite web 131/131, lint et `git diff --check`. En navigateur authentifiÃ©, glissement 50 â†’ 70, PNG `image/png` 100 Ã— 100 de 1 587 octets, lien Blob avec nom `library-crop.png` et absence de dÃ©bordement aux six largeurs.
- Le build nâ€™a pas Ã©tÃ© relancÃ© afin de prÃ©server le serveur de dÃ©veloppement de la validation navigateur. Le gestionnaire de tÃ©lÃ©chargement du navigateur partagÃ© nâ€™a pas Ã©mis dâ€™Ã©vÃ©nement ; le Blob PNG et le lien de tÃ©lÃ©chargement sont vÃ©rifiÃ©s.
- Le cadre carrÃ© est maintenant redimensionnable de 40 Ã  100 % Ã  la souris/au toucher ou au clavier ; le PNG 100 Ã— 100 reflÃ¨te la sÃ©lection. **PARTIAL** : Gull ne prÃ©cise pas de dimensions de sortie et les masques ne valident pas les valeurs mÃ©tier.

## Lots suivants â€” alertes et modales (MIG-029/030)

- Les alertes, notifications temporaires, dialogues et retours locaux sont maintenant localisÃ©s en franÃ§ais ; les rÃ´les ARIA, fermeture, minuteries, focus et confirmation non destructive restent en place.
- RÃ©fÃ©rences : Angular Gull large/compact et `TEMPLATE/gull/html/src/alerts.html` / `modals.html`.
- **PASS** : tests ciblÃ©s alertes/modales (12/12) et lint.
- **PASS** : validation navigateur authentifiÃ©e responsive aprÃ¨s localisation aux six largeurs, sans dÃ©bordement horizontal ; fermeture indÃ©pendante dâ€™une alerte/toast vÃ©rifiÃ©e.

## Lots suivants â€” boutons et Ã©tats de chargement (MIG-028/024)

- Les variantes et Ã©tats de chargement sont localisÃ©s en franÃ§ais ; leurs identifiants, couleurs et temporisations restent stables.
- RÃ©fÃ©rences utilisÃ©es : Angular Gull large/compact, `TEMPLATE/gull/html/src/buttons.html` et `ladda.button.html` (groupe Ladda uniquement).
- **PASS** : tests ciblÃ©s des lots UI kit (11/11), suite web complÃ¨te (130/130), lint et build de production.
- **PASS** : validation navigateur authentifiÃ©e responsive aprÃ¨s localisation aux six largeurs, sans dÃ©bordement ; clic et navigation clavier des cases Ã  cocher testÃ©s.

## Lot suivant â€” catalogue Iconsmind distinct (MIG-038)

- Lâ€™audit de `Gull-layout-sidebar-large` a rÃ©vÃ©lÃ© que `/icons/iconsmind` rend une page Angular distincte avec une liste propre de glyphes, alors que la cible redirigeait vers le catalogue `/icons`. Cette redirection a Ã©tÃ© remplacÃ©e par une route et une navigation dÃ©diÃ©es.
- La page couvre les 605 noms prÃ©sents Ã  lâ€™identique dans les sources Angular large/compact ; les 24 associations Lucide initiales restent inchangÃ©es et les 581 autres ont maintenant une association statique vers une icÃ´ne Lucide, sans marqueur gÃ©nÃ©rique. Les substitutions sont explicitement indiquÃ©es comme approximatives ; quatre entrÃ©es initiales absentes de la source ont Ã©tÃ© corrigÃ©es vers des noms Gull exacts.
- Lâ€™inventaire est local et statique, sans import runtime depuis `TEMPLATE/`. La police Iconsmind nâ€™est pas copiÃ©e faute de licence/attribution trouvÃ©e dans son rÃ©pertoire ; les rÃ©fÃ©rences HTML Gull disponibles ne sont que des exemples gÃ©nÃ©raux Feather/icÃ´nes.
- **PASS** : tests icon catalogues + alias (9/9) et lint web.
- **PASS** : build de production et suite web complÃ¨te aprÃ¨s mise Ã  jour de lâ€™assertion de titres localisÃ©s (130/130).
- **PASS** : validation navigateur authentifiÃ©e aux six largeurs 360, 390, 768, 1024, 1440 et 1920 px sans dÃ©bordement ; la recherche `Add-Cart` filtre correctement.
- **PARTIAL** : les noms sont complets mais la police originale nâ€™est pas intÃ©grÃ©e et les 24 substitutions Lucide ne sont pas exactes. DÃ©tails : [TASK-MIG-038](./TASK-MIG-038-iconsmind-distinct.md).

## Lots suivants â€” tags et assistant (MIG-017/018)

- RÃ©fÃ©rences vÃ©rifiÃ©es : templates Gull larges pour tags/wizard, variantes compactes comparÃ©es par les tests, HTML historique `tag.input.html` / `smart.wizard.html` et scripts associÃ©s. Aucun plugin jQuery nâ€™est repris.
- Les variantes de tags et leurs statuts, Ã©tapes et commandes du wizard sont localisÃ©s. Les interactions restent locales ; aucune suggestion rÃ©seau, donnÃ©e personnelle, donnÃ©e de paiement ou soumission nâ€™est ajoutÃ©e.
- **PASS** : tests ciblÃ©s des deux lots (4/4) et lint web.
- **PASS** : validation navigateur authentifiÃ©e des tags et du wizard aux six largeurs 360, 390, 768, 1024, 1440 et 1920 px sans dÃ©bordement ; doublon, ajout/suppression, thÃ¨me, navigation, fin locale et rÃ©initialisation vÃ©rifiÃ©s.
- **PARTIAL** : lâ€™API complÃ¨te des pays nâ€™est pas connectÃ©e ; le wizard ne soumet ni ne conserve de donnÃ©es, conformÃ©ment Ã  sa portÃ©e locale.

## Lots suivants â€” formulaires de base et validation (MIG-014/021)

- MIG-014 compare les composants Angular large/compact et `TEMPLATE/gull/html/src/form.basic.html`. Les titres et variantes de couleur sont localisÃ©s ; les contrÃ´les restent natifs et aucune donnÃ©e sensible ou soumission nâ€™est ajoutÃ©e.
- MIG-021 compare `TEMPLATE/gull/html/src/form.validation.html` et son script. Les modules Angular large/compact ne dÃ©clarent pas de route validation ; aucune Ã©quivalence Angular nâ€™est revendiquÃ©e. Les champs dâ€™exemple sont localisÃ©s et la validation reste locale.
- **PASS** : tests ciblÃ©s des deux lots (4/4) et lint web.
- **PASS** : validation navigateur authentifiÃ©e responsive aprÃ¨s localisation aux six largeurs, sans dÃ©bordement horizontal.

## Lots suivants â€” groupes de champs et dispositions (MIG-015/016)

- RÃ©fÃ©rences examinÃ©es : Angular de `Gull-layout-sidebar-large` et exports HTML `TEMPLATE/gull/html/src/form.input.group.html` / `form.layouts.html`. Les tests confirment les sources larges et les entrÃ©es HTML historiques ; les consignes des lots confirment les variantes compactes.
- Les titres de groupes de champs et les libellÃ©s de disposition/radio/case Ã  cocher sont maintenant en franÃ§ais. SÃ©lection de fichier toujours locale ; aucune soumission, collecte de mot de passe ou envoi nâ€™est ajoutÃ©.
- **PASS** : tests ciblÃ©s MIG-015/016 (4/4) et lint web.
- **PASS** : validation navigateur authentifiÃ©e responsive aprÃ¨s localisation aux six largeurs, sans dÃ©bordement horizontal.

## Lot suivant â€” formulaires de saisie (MIG-035)

- Les libellÃ©s des masques sont localisÃ©s en franÃ§ais ; les conventions amÃ©ricaines et locales sont distinguÃ©es clairement (`MM/JJ/AAAA` et `JJ/MM/AAAA`).
- Le recadrage conserve lâ€™aperÃ§u local, le zoom/rotation, la rÃ©initialisation et la suppression, et gÃ©nÃ¨re un PNG carrÃ© 100 Ã— 100 tÃ©lÃ©chargeable sans upload. Le cadre carrÃ© est redimensionnable au pointeur ou via curseur clavier ; le dÃ©placement de lâ€™image et le contenu du PNG suivent ce cadre.
- **PASS** : test du lot (6/6) et lint web.
- **PASS** : validation navigateur authentifiÃ©e des masques et du recadrage local aux six largeurs, sans dÃ©bordement horizontal ; un PNG carrÃ© est gÃ©nÃ©rÃ© et tÃ©lÃ©chargeable. Les masques ne font pas de validation mÃ©tier.
- AprÃ¨s ajout du redimensionnement du cadre : tests ciblÃ©s 8/8, suite web 134/134 et lint **PASS**. **PASS** navigateur authentifiÃ© : clavier et poignÃ©e fonctionnels, aperÃ§u cadrÃ©, contenu PNG distinct selon la taille de cadre, sortie Blob 100 Ã— 100 et aucun dÃ©bordement aux six largeurs CSS 360, 390, 768, 1024, 1440 et 1920 px.

## Lots suivants â€” loaders, cartes mÃ©triques et widgets

- MIG-034 : les quatre familles de loaders et leurs huit variantes gardent les identifiants Gull ; titres, couleurs et avertissement dâ€™exemple sont localisÃ©s en franÃ§ais.
- MIG-033 : cartes mÃ©triques et widgets gardent leurs layouts Gull et Ã©tats neutres ; les fichiers image restent vÃ©rifiÃ©s comme rÃ©fÃ©rences mais ne sont pas affichÃ©s sans catalogue rÃ©el. Les lignes factices de produits/utilisateurs/rÃ©sumÃ© ont Ã©tÃ© remplacÃ©es par des Ã©tats vides, et les labels accessibles sont en franÃ§ais.
- **PASS** : trois fichiers de test ciblÃ©s, 7/7 ; lint web.
- **PASS** (reprise du widget) : test ciblÃ© MIG-033, 2/2 ; suite web 130/130 ; lint et build de production.
- **PASS** : validation navigateur authentifiÃ©e des mÃ©triques, widgets et loaders aux six largeurs (360, 390, 768, 1024, 1440, 1920 px), sans dÃ©bordement horizontal ; captures mobiles et bureau examinÃ©es.
- **PARTIAL** : seuls les widgets mÃ©triques restent en attente dâ€™un contrat et dâ€™une vraie source de donnÃ©es mÃ©tier.

## Poursuite â€” profil Gull

- Les onglets, leur nom de section accessible et leurs Ã©tats vides sont maintenant en franÃ§ais, en cohÃ©rence avec le reste de LIBRARY. Le test associe explicitement les titres Gull anglais Ã  leurs libellÃ©s localisÃ©s.
- **PASS** : test ciblÃ© du profil (3/3) et lint web.
- **PASS** : session authentifiÃ©e ; quatre onglets, navigation clavier (`End`, `ArrowLeft`, `Home`) et affichage aux six largeurs sans dÃ©bordement ; dÃ©tails : [TASK-MIG-037-profile-gull-parity.md](./TASK-MIG-037-profile-gull-parity.md).

## Audit de reprise â€” 2026-10-27

- **PASS** : `npm.cmd run lint` (ESLint sans erreur) et `npm.cmd test` (129/129) exÃ©cutÃ©s pendant cet audit.
- Lâ€™inventaire des templates Angular Gull prÃ©sents sous `TEMPLATE/gull/Gull-layout-sidebar-large/src/app/views/` compte 45 fichiers `.component.html`. Les vues de tableaux, formulaires, UI kits et profil disposent de pages dÃ©diÃ©es ou dâ€™alias dans `apps/web/app/`; la matrice suit 56 routes au total en incluant les routes de dashboard, finance, graphiques, sessions et les alias.
- Aucune nouvelle route source non suivie nâ€™a Ã©tÃ© identifiÃ©e par ces dÃ©comptes. Les tÃ¢ches de migration les plus proches de la fin sont encore `PARTIAL` en raison de la validation visuelle authentifiÃ©e et responsive manquante, et non parce quâ€™il reste une route explicitement en attente.
- Cette observation Ã©tait exacte au 2026-10-27. La validation authentifiÃ©e a depuis Ã©tÃ© rÃ©alisÃ©e pour MIG-033/034/037 ; voir les rÃ©sultats ci-dessus et les tÃ¢ches dÃ©taillÃ©es.
- Le prochain prompt de lot est [PROMPTS-NEXT.md](./PROMPTS-NEXT.md). MIG-033/034/037 et les lots UI-kit 029-032 ont depuis Ã©tÃ© validÃ©s en navigateur authentifiÃ© ; le prompt cible maintenant les validations encore en attente dans la matrice.

## Lot en cours â€” Profil Gull

- `/pages/profile` reprend les quatre onglets rÃ©els de la source (Timeline, About, Friends, Photos) ; les Ã©ditions compactes et larges sont identiques. Lâ€™onglet Photos, absent de lâ€™inventaire initial, est inclus.
- Les interactions clavier/flÃ¨ches/Home/End et les relations ARIA sont migrÃ©es. About nâ€™affiche que les champs nom/email/rÃ´le de la session serveur ; activitÃ©, amis et photos restent vides avec explication explicite, sans donnÃ©es personnelles de dÃ©monstration Gull.
- **PASS** : tests ciblÃ©s (3/3), suite web actuelle (130/130), lint, build et validation visuelle authentifiÃ©e aux six largeurs sans dÃ©bordement. Navigation clavier vÃ©rifiÃ©e. DÃ©tails : [TASK-MIG-037-profile-gull-parity.md](./TASK-MIG-037-profile-gull-parity.md).

## Lot en cours â€” Loaders

- `/uikits/loaders` reprend les quatre familles des sources Gull compact et large, identiques : glow, anneau rotatif, spinner circulaire et bulles horizontales, chacune avec les huit couleurs Gull.
- Les animations CSS sont locales au projet ; `prefers-reduced-motion` les dÃ©sactive. Les loaders sont dÃ©clarÃ©s dÃ©coratifs, avec texte dâ€™exemple et nom de couleur visible.
- **PASS** : tests ciblÃ©s (3/3), suite web actuelle (130/130), lint, build, paritÃ© source et validation visuelle authentifiÃ©e aux six largeurs sans dÃ©bordement. DÃ©tails : [TASK-MIG-034-uikit-loaders.md](./TASK-MIG-034-uikit-loaders.md).

## Lot en cours â€” Cartes widgets

- `/uikits/cards-widget` reprend les six groupes Gull compact/large identiques : stats rÃ©seau, liste produits, utilisateurs, ventes semaine/mois, rÃ©sumÃ© tabulaire et rÃ©partition.
- Noms, prix, lignes de rÃ©sumÃ© et images produits fictifs ne sont pas rendus ; les surfaces utilisent des Ã©tats vides neutres tant quâ€™aucun catalogue ni service rÃ©el nâ€™est connectÃ©.
- **PASS** : suite web actuelle (130/130), lint, build et validation visuelle authentifiÃ©e aux six largeurs sans dÃ©bordement.
- **PARTIAL** : catalogue, source utilisateur et flux de vente rÃ©els non dÃ©finis. DÃ©tails : [TASK-MIG-033-uikit-metrics-widgets.md](./TASK-MIG-033-uikit-metrics-widgets.md).

## Lot en cours â€” Cartes de mÃ©triques

- `/uikits/cards-metrics` reprend les 18 cartes des templates Gull compact et large, identiques : disponibilitÃ© serveur, trafic, usage, rÃ©partitions et progression.
- Les donnÃ©es de dÃ©monstration du HTML et des sÃ©ries ECharts (serveurs Up/Down, volumes, pourcentages, rÃ©partitions, tendances) ne sont pas reprises. Les cartes conservent leurs structures avec Ã©tats inconnus, tirets, graphiques explicitement indisponibles et barres neutres sans valeur.
- **PASS** : tests ciblÃ©s, suite web actuelle (130/130), lint, build, paritÃ© des templates, protection et validation visuelle authentifiÃ©e aux six largeurs sans dÃ©bordement.
- **PARTIAL** : les sources mÃ©tier nâ€™Ã©tant pas dÃ©finies, aucun chiffre synthÃ©tique nâ€™est affichÃ©. DÃ©tails : [TASK-MIG-033-uikit-metrics-widgets.md](./TASK-MIG-033-uikit-metrics-widgets.md).

## Lot en cours â€” Cartes e-commerce

- `/uikits/cards-ecommerce` reprend les trois modÃ¨les des templates Gull compact et large, qui sont identiques : carte icÃ´ne Cloud, carte image simple et carte image mise en avant.
- Les deux images rÃ©fÃ©rencÃ©es par Gull (`photo-long-3.jpg` et `photo-wide-1.jpg`) sont vÃ©rifiÃ©es octet par octet ; lâ€™asset large manquant a Ã©tÃ© ajoutÃ© Ã  LIBRARY. Les noms de produits, prix, vendeur et description fictifs sont remplacÃ©s par des placeholders.
- Les commandes dâ€™achat/panier sont dÃ©sactivÃ©es et explicites : aucun panier, catalogue, API ou flux de vente nâ€™est simulÃ©. La composition sâ€™adapte en une colonne sur mobile et reprend la grille Gull 3/3/6 Ã  partir du breakpoint large.
- Les titres, descriptions et messages dâ€™indisponibilitÃ© sont dÃ©sormais localisÃ©s en franÃ§ais ; les placeholders restent neutres et nâ€™inventent aucun produit ou prix.
- **PASS** : tests ciblÃ©s aprÃ¨s localisation (14/14), suite web (134/134), lint, `git diff --check` et matrice JSON valide ; les tests excluent les anciens libellÃ©s anglais de vente.
- **PASS** : tests ciblÃ©s (14/14), suite web (118/118), lint et build de production. La protection serveur est vÃ©rifiÃ©e par test ; les assets correspondent aux deux sources.
- **PASS** : validation navigateur authentifiÃ©e aux six largeurs, images chargÃ©es et actions dâ€™achat toujours dÃ©sactivÃ©es.
- **PARTIAL** : le catalogue et le parcours de transaction ne sont pas connectÃ©s. DÃ©tails : [TASK-MIG-032-uikit-cards-ecommerce.md](./TASK-MIG-032-uikit-cards-ecommerce.md).

## Lot en cours â€” Cards

- `/uikits/cards` est maintenant rattachÃ© aux templates Gull identiques des Ã©ditions compact et large : quatre cartes dâ€™icÃ´nes de fond, six cartes dâ€™icÃ´nes, onglets Simple/Fancy/Disabled, aperÃ§u profil neutre et familles de cartes Ã  en-tÃªte, images, overlay et liste.
- Les KPI chiffrÃ©s et donnÃ©es personnelles Gull de dÃ©monstration sont remplacÃ©s par des emplacements vides ; seuls les deux assets image dÃ©jÃ  migrÃ©s dans LIBRARY sont rÃ©utilisÃ©s.
- La navigation des onglets est utilisable au clavier et lâ€™onglet dÃ©sactivÃ© reste inactif. **PASS** : tests ciblÃ©s, suite web actuelle (130/130), lint, build, redirection anonyme HTTP 307 et validation authentifiÃ©e aux six largeurs sans dÃ©bordement.
- DÃ©tails : [TASK-MIG-031-uikit-cards.md](./TASK-MIG-031-uikit-cards.md).

## Lot en cours â€” Modales

- `/uikits/modals` reprend les quatre exemples des sources Gull compacte et large : formulaire avec date native, confirmation locale non destructive, fenÃªtre Ã  contenu long et variante compacte.
- Les dialogues gÃ¨rent le focus initial/restaurÃ©, le piÃ¨ge de tabulation, Ã‰chap, clic extÃ©rieur et verrouillage du dÃ©filement ; aucune suppression ni requÃªte nâ€™est effectuÃ©e. Le bouton Save prÃ©cise quâ€™aucune donnÃ©e nâ€™est sauvegardÃ©e.
- **PASS** : tests ciblÃ©s (7/7), suite web (115/115), lint, build de production et protection HTTP 307.
- **PASS** : les quatre dialogues, limites mobiles, fermeture Ã‰chap, restauration du focus et piÃ¨ge Tab sont vÃ©rifiÃ©s en navigateur authentifiÃ© ; six largeurs sans dÃ©bordement. DÃ©tails : [TASK-MIG-030-uikit-modals.md](./TASK-MIG-030-uikit-modals.md).

## Lot en cours â€” Alertes

- `/uikits/alerts` est dÃ©sormais rattachÃ© aux rÃ©fÃ©rences Gull compact et large : banniÃ¨re fermable, deux groupes de quatre dÃ©clencheurs de notifications temporaires (dont barre de progression), et deux listes indÃ©pendantes de six alertes fermables.
- Les messages restent gÃ©nÃ©riques ; aucun service toastr, appel rÃ©seau ou stockage nâ€™est ajoutÃ©. Les minuteurs sont nettoyÃ©s Ã  la fermeture et au dÃ©montage ; lâ€™animation de progression respecte `prefers-reduced-motion`.
- Lâ€™indicateur de focus global est dÃ©sormais un fallback CSS Ã  faible spÃ©cificitÃ© : il ne neutralise plus les couleurs de focus propres aux composants. Un test de rÃ©gression couvre la cascade.
- **PASS** : tests ciblÃ©s (5/5, incluant la cascade), suite web actuelle (129/129), lint et build de production.
- Un dÃ©faut runtime (icÃ´nes absentes pour les alertes `primary` et `dark`) a Ã©tÃ© dÃ©tectÃ© en navigateur et corrigÃ© ; les six variantes sâ€™affichent. Fermeture indÃ©pendante, toast de danger et six largeurs validÃ©s en session authentifiÃ©e.
- DÃ©tails : [TASK-MIG-029-uikit-alerts.md](./TASK-MIG-029-uikit-alerts.md).

## Outil de livraison â€” LIBRARY

- Le `package:final` de `TEMPLATE` a Ã©tÃ© vÃ©rifiÃ© : son archive contient le projet de rÃ©fÃ©rence `TEMPLATE/` et dÃ©pend de la structure historique.
- LIBRARY dispose maintenant de `npm run package:final`, qui crÃ©e `release/LIBRARY-v<version>.zip` sans archiver `TEMPLATE/`, dÃ©pendances, sorties de build, journaux ou fichiers secrets ; `.env.example` est conservÃ©. Le dossier `release/` est ignorÃ© par Git.
- **PASS** : test dÃ©diÃ© vÃ©rifiant la crÃ©ation et la lecture de lâ€™archive, la prÃ©sence du code LIBRARY et lâ€™exclusion des chemins sensibles.

## Lot en cours â€” Boutons

- `/uikits/buttons` est maintenant rÃ©fÃ©rencÃ© aux deux sources Gull compact et large : huit couleurs pleines, huit arrondies, sept outline, groupe Ã  cases Ã  cocher prÃ©cochÃ©, variantes block et petites/grandes.
- Le groupe conserve son Ã©tat local interactif et les contrÃ´les ont des Ã©tats de focus visibles ; aucune action mÃ©tier nâ€™est ajoutÃ©e.
- **PASS** : test ciblÃ©, suite web (113/113), lint, build de production, protection HTTP 307, contrÃ´les de variantes et six largeurs sans dÃ©bordement.
- **PASS** : validation navigateur authentifiÃ©e responsive aprÃ¨s localisation ; clic et navigation clavier des cases Ã  cocher testÃ©s. DÃ©tails : [TASK-MIG-028-uikit-buttons.md](./TASK-MIG-028-uikit-buttons.md).

## Lot en cours â€” Rating

- `/uikits/rating` reprend les trois exemples identiques des sources Gull compact et large : Ã©toiles sÃ©lectionnables sur 10, cÅ“urs Ã  remplissage dÃ©cimal avec prÃ©rÃ©glages 1,35/4,72 et sept prÃ©sentations partageant la note initiale 4,4/5.
- Les groupes sont accessibles au clavier et annoncÃ©s ; les Ã©valuations restent en mÃ©moire cÃ´tÃ© navigateur, sans persistance ni API.
- **PASS** : tests ciblÃ©s (6/6), suite web (111/111), lint, build de production, redirection anonyme HTTP 307, changements de notes et navigation clavier automatisÃ©s.
- **PASS** : six largeurs (360, 390, 768, 1024, 1440, 1920 px), sans dÃ©bordement horizontal.
- **PASS** : sÃ©lection par clic, navigation clavier et responsive aux six largeurs vÃ©rifiÃ©s en navigateur authentifiÃ©. DÃ©tails : [TASK-MIG-027-uikit-rating.md](./TASK-MIG-027-uikit-rating.md).

## Lot migrÃ© â€” Badges

- `/uikits/badges` reprend les cinq familles communes aux rÃ©fÃ©rences Gull compact et large : outline, rÃ©gulier, pill, pill avec padding et lien.
- Les huit variantes de couleur sont reprÃ©sentÃ©es ; Light reste absent du groupe outline conformÃ©ment Ã  la rÃ©fÃ©rence. Les ancres de dÃ©monstration mÃ¨nent Ã  la section locale plutÃ´t quâ€™Ã  `#`.
- **PASS** : tests ciblÃ©s (5/5), suite web (110/110), lint, build de production, protection HTTP, 39 variantes visibles et six largeurs sans dÃ©bordement. Les badges liens disposent dâ€™ancres valides vers la section locale.
- DÃ©tails : [TASK-MIG-026-uikit-badges.md](./TASK-MIG-026-uikit-badges.md).

## Lot migrÃ© â€” AccordÃ©on

- `/uikits/accordions` reprend la vue active identique des Ã©ditions Angular compact/large : trois panneaux exclusifs, premier panneau ouvert et onglets Example/Code.
- Navigation par clavier et Ã©tats ARIA ont Ã©tÃ© ajoutÃ©s. Le panneau Â« Disabled Â» du snippet TypeScript est absent de lâ€™HTML rÃ©ellement rendu ; lâ€™Ã©cart est documentÃ© et le code affichÃ© est un exemple React correspondant Ã  la vue active.
- Les descriptions latines Gull sont remplacÃ©es par de courts textes neutres, sans donnÃ©es mÃ©tier.
- **PASS** : tests ciblÃ©s (3/3), suite web (109/109), lint, build de production, redirection anonyme et interactions navigateur contrÃ´lÃ©es avec Ã©tats ARIA.
- **PASS** : six largeurs (360, 390, 768, 1024, 1440, 1920 px) sans dÃ©bordement.
- **PASS** : interaction navigateur authentifiÃ©e, navigation clavier et responsive aux six largeurs vÃ©rifiÃ©s ; les textes de dÃ©monstration Gull et son snippet Angular dÃ©synchronisÃ© sont remplacÃ©s. DÃ©tails : [TASK-MIG-025-uikit-accordions.md](./TASK-MIG-025-uikit-accordions.md).

## Lot migrÃ© â€” Popovers

- `/uikits/popover` reprend les deux rÃ©fÃ©rences Angular compact et large : quatre placements, contenu JSX enrichi, survol/focus et commandes manuelles.
- Les popovers exposent leur Ã©tat ARIA, se ferment avec Escape, et les exemples automatiques se ferment au clic extÃ©rieur. Les panneaux gauche/droite se repositionnent sous leur dÃ©clencheur aux largeurs infÃ©rieures Ã  1280 px.
- **PASS** : tests ciblÃ©s (9/9), lint, build de production, contrÃ´le de protection HTTP et 24 mesures navigateur avec panneaux ouverts aux six largeurs, sans dÃ©bordement.
- **PASS** : clic, survol, fermeture Escape et commande manuelle vÃ©rifiÃ©s par interactions navigateur authentifiÃ©es ; responsive aux six largeurs. DÃ©tails : [TASK-MIG-023-uikit-popover.md](./TASK-MIG-023-uikit-popover.md).

## Lot migrÃ© â€” Boutons de chargement

- `/uikits/buttons-loading` reprend les deux groupes Gull (custom et Ladda), leurs huit couleurs et lâ€™Ã©tat temporaire de trois secondes par bouton.
- Le bouton en cours est dÃ©sactivÃ©, expose `aria-busy` et annonce son chargement avec texte et spinner ; les minuteries sont nettoyÃ©es au dÃ©montage.
- **PASS** : tests ciblÃ©s (10/10), suite web (108/108), lint, build de production, redirection anonyme, comportement de chargement et retour Ã  lâ€™Ã©tat normal en production, six largeurs sans dÃ©bordement.
- **PASS** : clic navigateur authentifiÃ©, Ã©tat dÃ©sactivÃ© avec aria-busy/spinner, retour aprÃ¨s trois secondes et responsive aux six largeurs vÃ©rifiÃ©s. DÃ©tails : [TASK-MIG-024-uikit-loading-buttons.md](./TASK-MIG-024-uikit-loading-buttons.md).

## Lot vÃ©rifiÃ© â€” Validation des formulaires

- `/forms/validation` reprend les deux prÃ©sentations de validation HTML Gull, avec six champs requis et un accord obligatoire.
- Les deux Ã©ditions Angular consultÃ©es nâ€™ont pas de route Forms `validation` ; la confirmation diffÃ©rÃ©e fictive de leurs formulaires `basic` nâ€™est pas rÃ©utilisÃ©e.
- Les erreurs sont annoncÃ©es et les entrÃ©es vides reÃ§oivent le focus ; aucune donnÃ©e nâ€™est envoyÃ©e ou enregistrÃ©e.
- **PASS** : deux tests ciblÃ©s, 103 tests de la suite web, lint et build de production.
- **PASS** : lâ€™accÃ¨s anonyme redirige vers la connexion.
- **PASS** : parcours authentifiÃ© invalid/valid/reset sans requÃªte dâ€™Ã©criture et vÃ©rification responsive sans dÃ©bordement aux six largeurs. ParitÃ© pixel-perfect non revendiquÃ©e. DÃ©tails : [TASK-MIG-021-form-validation.md](./TASK-MIG-021-form-validation.md).

## Lot vÃ©rifiÃ© â€” Dashboard V1

- `/dashboard/v1` reprend quatre cartes KPI et sept panneaux depuis `dashboard.v1.html`, avec des Ã©tats vides plutÃ´t que des valeurs mÃ©tier Gull.
- Les commandes Â« options Â» inertes ont Ã©tÃ© retirÃ©es ; aucune interaction fictive nâ€™est proposÃ©e pour les panneaux.
- **PASS** : tests ciblÃ©s, suite web, lint et build ; navigation authentifiÃ©e, hiÃ©rarchie comparÃ©e Ã  la rÃ©fÃ©rence Ã  1440 px et responsive sans dÃ©bordement aux six largeurs.
- La route reste sans source de donnÃ©es mÃ©tier et aucune paritÃ© pixel-perfect nâ€™est revendiquÃ©e. DÃ©tails : [TASK-MIG-002-dashboard-v1.md](./TASK-MIG-002-dashboard-v1.md).

## Lot vÃ©rifiÃ© â€” Dashboard V2

- `/dashboard/v2` reprend les six cartes de mesures et les dix panneaux de la rÃ©fÃ©rence Gull, sans importer ses comptes, notifications, noms ou lignes de produits dâ€™exemple.
- Les trois cartes iconographiques sans libellÃ© dans Gull sont explicitement signalÃ©es comme mesures non libellÃ©es ; tableaux et panneaux de donnÃ©es restent vides jusquâ€™Ã  connexion de sources rÃ©elles. Les actions de dÃ©monstration inertes ne sont pas reprises.
- **PASS** : tests ciblÃ©s, 104 tests web, lint, build, parcours authentifiÃ©, comparaison structurelle Ã  1440 px et mesures responsives sans dÃ©bordement aux six largeurs.
- Les sources mÃ©tier et la paritÃ© pixel-perfect restent hors pÃ©rimÃ¨tre ; V3/V4 demeurent Ã  valider dans leurs lots. DÃ©tails : [TASK-MIG-004-dashboards-v2-v4.md](./TASK-MIG-004-dashboards-v2-v4.md).

## Lot vÃ©rifiÃ© â€” Dashboard V3

- `/dashboard/v3` reprend les quatre cartes numÃ©riques non libellÃ©es, lâ€™Ã©tat rÃ©seau et ses quatre catÃ©gories, les notifications, le graphique, le panneau de paiement, les deux taux de complÃ©tion et le panneau Developers.
- Les valeurs, profils, prix et Ã©vÃ©nements de dÃ©monstration sont retirÃ©s. Le formulaire de paiement est dÃ©sactivÃ© au niveau du `fieldset` et du bouton ; aucune donnÃ©e de carte nâ€™est acceptÃ©e ni transmise.
- **PASS** : tests structurels, suite web, lint, build, accÃ¨s authentifiÃ© et mesures responsives sans dÃ©bordement aux six largeurs.
- Les sources de donnÃ©es rÃ©elles et la paritÃ© pixel-perfect restent Ã  dÃ©finir. DÃ©tails : [TASK-MIG-004-dashboards-v2-v4.md](./TASK-MIG-004-dashboards-v2-v4.md).

## Lot en cours â€” Dashboard V4

- `/dashboard/v4` reprend les quatre indicateurs et les huit panneaux de la rÃ©fÃ©rence HTML, sans donnÃ©es personnelles, montants ni lignes de dÃ©monstration ; les tableaux et graphiques restent en Ã©tat vide.
- Les rÃ©fÃ©rences Angular compact et large ont Ã©tÃ© comparÃ©es : le contenu des dashboards V3/V4 est identique entre Ã©ditions, tandis que le choix du shell est propre au routage/layout.
- **PASS** : test structurel ciblÃ©, suite web (106 tests), lint, build de production, redirection anonyme et accÃ¨s authentifiÃ© avec le compte local configurÃ© dans `.env`.
- **PASS** : 8 panneaux et absence de donnÃ©es de dÃ©monstration ou de contrÃ´les de saisie de paiement vÃ©rifiÃ©s ; aucune largeur excÃ©dentaire aux six viewports (360, 390, 768, 1024, 1440, 1920 px).
- Les sources de donnÃ©es mÃ©tier restent Ã  connecter et la paritÃ© pixel-perfect nâ€™est pas revendiquÃ©e. DÃ©tails : [TASK-MIG-004-dashboards-v2-v4.md](./TASK-MIG-004-dashboards-v2-v4.md).

## Lot vÃ©rifiÃ© â€” Finance SYSCOHADA

- `/finance` reprend la structure historique de finance/comptabilitÃ© : quatre indicateurs vides, bilan synthÃ©tique et compte de rÃ©sultat.
- Aucun montant de dÃ©monstration de la rÃ©fÃ©rence historique nâ€™est affichÃ©. La route reste protÃ©gÃ©e et aucune source comptable ni mutation nâ€™est connectÃ©e.
- La recherche dans Gull Angular compact/large nâ€™a trouvÃ© aucune route ou composant Finance ; la vue historique Next.js reste la seule rÃ©fÃ©rence identifiÃ©e pour cet Ã©cran.
- **PASS** : tests web (106), lint, build, navigation authentifiÃ©e, Ã©tat vide et six largeurs (360, 390, 768, 1024, 1440 et 1920 px) sans dÃ©bordement horizontal du document. Le tableau Ã©troit dÃ©file dans son propre conteneur.
- Source de donnÃ©es et modÃ¨les comptables restent Ã  dÃ©finir. DÃ©tails : [TASK-MIG-022-finance-dashboard.md](./TASK-MIG-022-finance-dashboard.md).

## Lot vÃ©rifiÃ© â€” Shell global

- Le shell desktop LIBRARY suit la rÃ©fÃ©rence Gull large ; les Ã©ditions Angular compact et large ont Ã©tÃ© consultÃ©es, et la variante compacte est explicitement conservÃ©e comme Ã©cart de layout non disponible comme mode de bascule.
- **PASS** : drawer mobile et son Ã©tat ARIA, recherche clavier/souris, autofocus, boucle Tab/Shift+Tab, fermeture Escape avec restitution du focus, navigation depuis les rÃ©sultats avec focus sur le contenu principal.
- **PASS** : 6 viewports (360, 390, 768, 1024, 1440, 1920 px) sans dÃ©bordement ; suite web (106 tests), lint et build de production.
- Lâ€™audit WCAG exhaustif et la paritÃ© pixel-perfect restent Ã  faire. DÃ©tails : [TASK-MIG-003-global-layout.md](./TASK-MIG-003-global-layout.md).

## Lot rÃ©cemment migrÃ© â€” Formulaires de base

- `/forms/basic` reprend les champs des sources Angular compact/large identiques et est recoupÃ© Ã  `form.basic.html` : champs de base/arrondis, switches, cases Ã  cocher et boutons radio.
- Le champ carte bancaire est volontairement omis ; le faux succÃ¨s toastr du contrÃ´leur Gull nâ€™est pas repris. La validation dâ€™exemple reste dans le navigateur et ne transmet ni nâ€™enregistre aucune donnÃ©e.
- La route est protÃ©gÃ©e par le layout serveur et accessible dans le menu Gestion.
- **PASS** : 53 tests, lint, build, redirection anonyme, validation/effacement locaux et aucun envoi rÃ©seau ; six largeurs (360, 390, 768, 1024, 1440, 1920 px) sans dÃ©bordement horizontal. DÃ©tails dans [TASK-MIG-014-basic-forms.md](./TASK-MIG-014-basic-forms.md).

## Lot rÃ©cemment migrÃ© â€” Groupes de champs

- `/forms/input-groups` reprend les groupes des sources Angular compact/large identiques, recoupÃ©es Ã  lâ€™export HTML historique : prÃ©fixes/suffixes, zone de texte et sÃ©lection locale de fichiers.
- Aucun envoi de formulaire ou tÃ©lÃ©versement nâ€™est connectÃ© ; dÃ©tails et validations Ã  consigner dans [TASK-MIG-015-input-groups.md](./TASK-MIG-015-input-groups.md).
- **PASS** : 55 tests, lint, build, redirection anonyme, sÃ©lection locale dâ€™un fichier sans requÃªte de mutation et six largeurs (360, 390, 768, 1024, 1440, 1920 px) sans dÃ©bordement horizontal.

## Lot rÃ©cemment migrÃ© â€” Dispositions de formulaires

- `/forms/layouts` reprend les quatre vues horizontale, verticale, libellÃ©s Ã  gauche et panneau dÃ©roulant, recoupÃ©es aux templates Angular Gull identiques compact/large et Ã  lâ€™export HTML historique.
- Lâ€™exemple Gull de connexion est neutralisÃ© : les champs dâ€™identifiants sont remplacÃ©s par des exemples non sensibles et les actions restent locales.
- **PASS** : 57 tests, lint, build, redirection anonyme, divulgation du panneau et confirmation locale sans requÃªte de mutation ; six largeurs (360, 390, 768, 1024, 1440, 1920 px) sans dÃ©bordement horizontal. DÃ©tails dans [TASK-MIG-016-form-layouts.md](./TASK-MIG-016-form-layouts.md).

## Lot rÃ©cemment migrÃ© â€” Saisie de tags

- `/forms/tags` reprend les sources Angular compact/large identiques : saisie de tags et autocomplÃ©tion via `datalist` natif, plus les variantes HTML historiques sensibles Ã  la casse et Ã  mots rÃ©servÃ©s.
- Lâ€™autocomplÃ©tion couvre localement les 243 paires nom/code du `CountryDB` Gull, paritÃ© exhaustive vÃ©rifiÃ©e entre les Ã©ditions ; la coquille `Suridisplay` (`SR`) est corrigÃ©e en `Suriname` uniquement dans LIBRARY. Lâ€™API Gull `/api/countries` nâ€™est pas connectÃ©e.
- Les ajouts/suppressions sont locaux et non persistants.
- **PASS** : paritÃ© des sources Angular compact/large, tests ciblÃ©s, suite, lint et build ; les interactions prÃ©cÃ©dentes dâ€™ajout/retrait/doublon/casse/mot rÃ©servÃ© restent locales.
- **PASS** : validation navigateur authentifiÃ©e aux six largeurs ; ajout par virgule, refus du doublon insensible Ã  la casse et suppression vÃ©rifiÃ©s. **PARTIAL** pour le service API Gull non connectÃ© et lâ€™absence de persistance des tags. DÃ©tails : [TASK-MIG-017-tag-inputs.md](./TASK-MIG-017-tag-inputs.md).
- AprÃ¨s migration du catalogue complet : validation navigateur authentifiÃ©e des 243 options, premiÃ¨re et derniÃ¨re entrÃ©e, ajout de `Zimbabwe` comme tag ; tag long `United States Minor Outlying Islands` visible sans dÃ©bordement aux six largeurs CSS â€” **PASS**.
- **PASS** : validation ciblÃ©e et navigateur de la correction `Suridisplay` â†’ `Suriname` pour le code `SR` ; 243 options restent rendues et `TEMPLATE/` nâ€™est pas modifiÃ©.

## Lot rÃ©cemment migrÃ© â€” Assistant Ã  Ã©tapes

- `/forms/wizard` reprend les quatre Ã©tapes, les choix locaux dâ€™entreprise, les quatre thÃ¨mes et les commandes des sources Angular compact/large identiques.
- Les champs personnels et financiers Gull sont omis ; le parcours reste local, sans soumission ni persistance. DÃ©tails : [TASK-MIG-018-form-wizard.md](./TASK-MIG-018-form-wizard.md).
- **PASS** : suite complÃ¨te (128/128), lint et build ; la protection et le parcours de navigation antÃ©rieurs ont Ã©tÃ© vÃ©rifiÃ©s.
- **PASS** : thÃ¨me `arrows`, contrÃ´les dâ€™entreprise, accÃ¨s Ã  la derniÃ¨re Ã©tape, confirmation locale, rÃ©initialisation et responsive authentifiÃ© aux six largeurs vÃ©rifiÃ©s. Les omissions personnelles/financiÃ¨res restent intentionnelles.

## Lot vÃ©rifiÃ© â€” Catalogue dâ€™icÃ´nes

- `/icons` migre une sÃ©lection filtrable des icÃ´nes Gull vers Lucide React, la bibliothÃ¨que dÃ©jÃ  utilisÃ©e dans LIBRARY.
- Les polices dâ€™icÃ´nes Gull et Font Awesome ne sont pas chargÃ©es ; la route reste un catalogue de composants Lucide React propre au runtime LIBRARY.
- **PASS** : suite web (106 tests), lint, build de production, protection de la route, recherche Â« shoppingcart Â» retournant `ShoppingCart`, filtre Communication affichant quatre icÃ´nes et responsive sans dÃ©bordement aux viewports 360, 390, 768, 1024, 1440 et 1920 px. DÃ©tails : [TASK-MIG-019-icons.md](./TASK-MIG-019-icons.md).

## Lot vÃ©rifiÃ© â€” Factures

- `/invoice` et `/invoice/[id]` sont migrÃ©s vers des Ã©crans authentifiÃ©s, paginÃ©s, filtrÃ©s et protÃ©gÃ©s par le propriÃ©taire du compte.
- Le flux couvre crÃ©ation, calcul de sous-total/taxe/total, validation Zod et la mise Ã  jour du statut de facture sans importer de donnÃ©es dÃ©monstratives Gull.
- **PASS** : intÃ©gration PostgreSQL/HTTP (crÃ©ation et totaux, doublons par propriÃ©taire, recherche/filtre, mise Ã  jour du statut, validation et refus non-propriÃ©taire), tests ciblÃ©s 10/10, suite web 106/106, lint et build.
- **PASS** navigateur authentifiÃ© : crÃ©ation de facture avec articles, vÃ©rification des totaux, dÃ©tail/impression, changement de statut et recherche ; liste, crÃ©ation et dÃ©tail sans dÃ©bordement aux six largeurs 360, 390, 768, 1024, 1440 et 1920 px. DonnÃ©e QA supprimÃ©e.
- Export PDF, e-mail, suppression, paiement et numÃ©rotation automatique restent hors pÃ©rimÃ¨tre ; dÃ©tails : [TASK-MIG-009-invoices.md](./TASK-MIG-009-invoices.md).

## Lots rÃ©cemment migrÃ©s â€” Contacts et graphiques

- `/contacts` reprend la liste et lâ€™ajout depuis `contact-list.html` avec persistance PostgreSQL, recherche, statut, pagination et isolement par propriÃ©taire ; `/contacts/grid` et `/contacts/[id]` ont Ã©galement des vues owner-scoped confirmÃ©es par les tests dâ€™intÃ©gration.
- **PASS** : 47 tests, lint, build de production, gÃ©nÃ©ration Prisma, migration PostgreSQL, intÃ©gration HTTP/DB, parcours navigateur dâ€™ajout et persistance aprÃ¨s rechargement, six largeurs responsives (360, 390, 768, 1024, 1440, 1920 px).
- La grille Gull est reliÃ©e Ã  la liste des contacts rÃ©els ; la fiche dÃ©tail est authentifiÃ©e et limitÃ©e au propriÃ©taire du contact. Aucun nom, adresse, image ou activitÃ© de dÃ©monstration Gull nâ€™est utilisÃ©. La matrice passe ces deux routes de Â« en cours Â» Ã  Â« migrÃ©es, partielles Â» : seules les actions de dÃ©monstration sans contrat restent exclues.
- **PASS** : `npm test` (48 tests), `npm run lint`, `npm run build` et `npm run test:contacts-integration` ; lâ€™intÃ©gration prouve le dÃ©tail authentifiÃ©, lâ€™accÃ¨s refusÃ© sans session et lâ€™absence dâ€™accÃ¨s aux contacts dâ€™un autre propriÃ©taire.
- **PASS** : parcours navigateur authentifiÃ© et mesures sans dÃ©bordement aux six largeurs (360, 390, 768, 1024, 1440 et 1920 px) pour les deux variantes ; paritÃ© visuelle pixel-perfect non revendiquÃ©e.
- La chronologie, les rÃ©seaux sociaux et lâ€™onglet de modification du template ne sont pas repris : aucun contrat ou champ mÃ©tier correspondant nâ€™existe.
- Lots : [TASK-MIG-010-contacts.md](./TASK-MIG-010-contacts.md) et [TASK-MIG-011-contacts-views.md](./TASK-MIG-011-contacts-views.md).

## Lot suivant â€” Graphiques Apex

- `/charts/apex-line` reprend huit panneaux de `charts.apexLineCharts.html` et `/charts/apex-radar` les trois panneaux de `charts.apexRadarCharts.html` ; les deux routes sont protÃ©gÃ©es et accessibles depuis Rapports.
- Aucun graphique ne reprend les sÃ©ries statiques ni lâ€™action Update alÃ©atoire des scripts Gull : aucun contrat mÃ©tier de donnÃ©es chart n'est dÃ©fini.
- **PASS** : `npm test` (51 tests), lint, build production, redirection anonyme, rendu navigateur authentifiÃ© des trois panneaux et mesures responsives aux six largeurs sans dÃ©bordement.
- Le lot reste **PARTIAL** tant que la source mÃ©tier chart nâ€™est pas dÃ©finie. DÃ©tails : [TASK-MIG-012-apex-line-charts.md](./TASK-MIG-012-apex-line-charts.md) et [TASK-MIG-013-apex-radar-charts.md](./TASK-MIG-013-apex-radar-charts.md).

## Derniers ajustements â€” Formulaires et compatibilitÃ© des routes

- `/forms/input-mask` reprend maintenant les trois motifs ISBN, le tÃ©lÃ©phone et la date Gull ; les formats locaux sont conservÃ©s. Le champ MasterCard et lâ€™envoi fictif du contrÃ´leur sont omis ; les masques ne prÃ©tendent pas valider mÃ©tier les numÃ©ros ou dates. **PASS** : formatage et responsive authentifiÃ©s aux six largeurs. DÃ©tails : [TASK-MIG-035-form-input-mask-gull.md](./TASK-MIG-035-form-input-mask-gull.md).
- `/forms/img-cropper` est rÃ©fÃ©rencÃ© aux sources Angular compact/large identiques (`ngx-img-cropper` en modale), en plus du prototype historique. LIBRARY garde lâ€™aperÃ§u local, zoom/rotation, reset et suppression, rend le cadre carrÃ© redimensionnable par poignÃ©e et curseur clavier, et gÃ©nÃ¨re un PNG carrÃ© 100 Ã— 100 localement. Les limites mÃ©tier de la sortie et les masques sans validation expliquent le statut partiel.
- Les anciennes URL `/forms/input-group`, `/forms/tag-input`, `/icons/iconsmind` et `/invoice/edit/[id]` redirigent vers leurs routes canoniques ; les alias restent sous protection serveur.
- **PASS** : suite web actuelle (`npm test`, 128/128 tests), lint, build production. ContrÃ´le additionnel de la matrice : 56 routes, compteurs cohÃ©rents.
- Les dÃ©tails dâ€™interaction et les limites des formulaires sont dÃ©crits dans [TASK-MIG-020-form-input-polish.md](./TASK-MIG-020-form-input-polish.md).

## Lot poursuivi â€” Table pleine hauteur

- `/tables` nâ€™affiche plus les commandes, clients et montants statiques du prototype historique ; Ã©tat vide, recherche et export inactifs jusquâ€™Ã  connexion dâ€™une source mÃ©tier.
- `/tables/full` est maintenant rattachÃ© aux sources Angular compact/large identiques : colonnes Thumbnail, Title, Category et Description, zone dÃ©filante Ã  hauteur de fenÃªtre.
- `/tables/filter` et `/tables/paging` sont Ã©galement rattachÃ©s Ã  leurs sources Angular compact/large : recherche et pagination restent dÃ©sactivÃ©es faute de source produit ; les colonnes, lâ€™Ã©chelle de page et la hauteur Gull sont conservÃ©es.
- `/tables/list` reprend la bascule interactive grille/liste et son Ã©tat accessible. Aucun produit de dÃ©monstration nâ€™est affichÃ© ; sÃ©lection et pagination restent indisponibles sans source mÃ©tier.
- Les donnÃ©es retournÃ©es par le service Gull ne sont pas simulÃ©es ; la table garde un Ã©tat vide jusquâ€™Ã  connexion dâ€™une source mÃ©tier. Le plein Ã©cran reste local.
- **PASS** : tests ciblÃ©s pour le retrait des fausses lignes de `/tables` et la paritÃ© source des quatre variantes, suite complÃ¨te (130/130), lint et build production.
- **PASS** : validation navigateur authentifiÃ©e de `/tables`, `/tables/filter`, `/tables/full`, `/tables/list` et `/tables/paging` aux six largeurs 360, 390, 768, 1024, 1440 et 1920 px ; aucun dÃ©bordement horizontal. Recherche/export/pagination restent neutralisÃ©s sans source mÃ©tier ; bascule grille/liste et entrÃ©e/sortie plein Ã©cran contrÃ´lÃ©es.
- Le parcours plein Ã©cran a rÃ©vÃ©lÃ© un recouvrement par lâ€™en-tÃªte global ; la couche a Ã©tÃ© remontÃ©e au-dessus de celui-ci et son bouton de sortie vÃ©rifiÃ© aprÃ¨s correction. **PASS** : suite complÃ¨te 130/130, lint et build production. Le lot reste **PARTIAL** uniquement pour les fonctionnalitÃ©s dÃ©pendantes dâ€™une source mÃ©tier rÃ©elle. DÃ©tails : [TASK-MIG-036-data-tables.md](./TASK-MIG-036-data-tables.md).

## Validation technique actualisÃ©e
- Reprise du lot Profil et des formulaires : `node --test apps/web/profile-migration.test.mjs apps/web/forms-input-mask-image-cropper-migration.test.mjs` â€” **PASS**, 9/9 tests ; le profil est depuis vÃ©rifiÃ© en session authentifiÃ©e aux six largeurs, avec navigation clavier.
- La matrice de migration contient 56 routes ; son test confirme les compteurs cohÃ©rents, 56 migrÃ©es et 0 en cours. Plusieurs migrations restent explicitement partielles pour des validations visuelles ou des contrats mÃ©tier manquants.
- Corrections de validation : le flat config ESLint a Ã©tÃ© rendu exÃ©cutable avec la version ESLint installÃ©e et la page Dashboard V3 ne transmet plus de gestionnaire d'Ã©vÃ©nement depuis un Server Component.
- `npm run lint` depuis la racine : **PASS** avec le plugin officiel Next.js Core Web Vitals. L'ancien config Next 14 / plugin React Hooks incompatible a Ã©tÃ© remplacÃ© par le flat config Next.js 16 ; la rÃ¨gle `<img>` a aussi Ã©tÃ© corrigÃ©e avec `next/image`.
- `npm run build` depuis la racine : **PASS** (build Next.js optimisÃ©, gÃ©nÃ©ration des pages terminÃ©e).
- `npm test` depuis la racine : **PASS**, 130 tests rÃ©ussis, 0 Ã©chouÃ© au dernier lancement.
- Build production vÃ©rifiÃ© dans le navigateur : `/login` rend le formulaire et les messages, `/dashboard/v1` sans session redirige vers `/login?reason=unauthenticated`. Mesures de largeur document aux viewports 360, 390, 768, 1024, 1440, 1920 : Ã©galitÃ© exacte aux six tailles.
- POST sans Origin vers login et logout : **403** dans les deux cas, avant accÃ¨s Ã  la base.
- `npm run db:generate` : **PASS**, aprÃ¨s alignement de Prisma CLI/Client sur 6.19.3 et installation de Prisma CLI Ã  la racine du workspace afin qu'il se rÃ©solve Ã  cÃ´tÃ© du client hoistÃ©.
- `npm run db:migrate` : **PASS** ; la migration initiale a Ã©tÃ© appliquÃ©e Ã  PostgreSQL local.
- `npm run test:auth-integration` : **PASS** sur PostgreSQL local, incluant la limitation au 11e essai invalide, le contrÃ´le Origin, la taille de corps, la connexion, le cookie, l'accÃ¨s protÃ©gÃ©, l'expiration et la rÃ©vocation.
- Les anciens parcours navigateur et contrÃ´les responsive V4 documentÃ©s ci-dessous prÃ©cÃ¨dent le rÃ©alignement rÃ©cent de `/dashboard/v4` et ne valident pas son Ã©tat actuel. La validation courante de V4 reste en attente.
- Les prÃ©cÃ©dentes comparaisons des dashboards V1-V3 indiquaient une hiÃ©rarchie gÃ©nÃ©rale reprise et des donnÃ©es de dÃ©monstration remplacÃ©es par des placeholders ; aucune paritÃ© pixel-perfect n'est revendiquÃ©e. V4 devra Ãªtre vÃ©rifiÃ©e sÃ©parÃ©ment aprÃ¨s son rÃ©alignement.
- Certaines ressources et initialisations graphiques historiques signalent des erreurs dans les rÃ©fÃ©rences HTML locales ; l'inspection ne valide pas leur runtime.
- Migration des sessions Gull : `/login` reprend la mise en page de `signin.html` avec les photographies/logo copiÃ©s dans les assets de lâ€™application. `/forgot-password`, `/register` et `/others/404` sont ajoutÃ©es ; les liens historiques `/sessions/*` redirigent vers les routes cibles. La rÃ©initialisation et lâ€™inscription restent dÃ©sactivÃ©es explicitement. Voir [TASK-MIG-005-sessions.md](./TASK-MIG-005-sessions.md).
- Audit du build production pour ces quatre vues : **PASS**, 24/24 mesures responsive Ã  360, 390, 768, 1024, 1440 et 1920 px ; aliases navigateur dirigÃ©s vers les cibles.
- Migration du calendrier Gull : `/calendar` reprend les vues mois/semaine/jour et la palette de modÃ¨les, avec Ã©vÃ©nements PostgreSQL privÃ©s par compte via les API protÃ©gÃ©es. Les gestes natifs de dÃ©placement et de redimensionnement Pointer Events conservent lâ€™heure locale ; le formulaire reste lâ€™alternative clavier et rÃ¨gle lâ€™heure prÃ©cisÃ©ment. Les Ã©vÃ©nements multi-jours apparaissent Ã  chaque date chevauchÃ©e, y compris au chargement dâ€™une pÃ©riode qui commence aprÃ¨s leur dÃ©but. IntÃ©gration HTTP/DB **PASS**, isolation propriÃ©taire et bornes de pÃ©riode vÃ©rifiÃ©es ; le navigateur authentifiÃ© confirme extension/rÃ©duction par poignÃ©e et responsive aux six largeurs. Voir [TASK-MIG-006-calendar.md](./TASK-MIG-006-calendar.md).
- Migration du chat Gull : `/chat` propose une liste de membres actifs (identifiant/nom seulement), des conversations privÃ©es persistantes et paginÃ©es, ainsi que lâ€™envoi texte protÃ©gÃ©. La rÃ©gion ARIA `log` a Ã©tÃ© vÃ©rifiÃ©e au navigateur : affichage des 50 derniers messages, chargement des 2 prÃ©cÃ©dents avec ancre prÃ©servÃ©e, puis dÃ©filement au message envoyÃ©. Tests, intÃ©gration PostgreSQL, build et lint **PASS** ; six largeurs responsives sans dÃ©bordement. Les donnÃ©es QA ont Ã©tÃ© supprimÃ©es. PiÃ¨ces jointes, reÃ§us de lecture, prÃ©sence rÃ©elle et temps rÃ©el restent exclus faute de contrat Gull mÃ©tier. Voir [TASK-MIG-007-chat.md](./TASK-MIG-007-chat.md).
- Migration de lâ€™inbox Gull : `/inbox` offre les dossiers RÃ©ception/EnvoyÃ©s, la rÃ©daction, la rÃ©ponse et la lecture persistante des messages PostgreSQL. Tests, lint, build, intÃ©grations Inbox/chat/calendrier, parcours navigateur authentifiÃ© et six largeurs responsives sont **PASS** ; donnÃ©es temporaires supprimÃ©es. Voir [TASK-MIG-008-inbox.md](./TASK-MIG-008-inbox.md).
- Migration contacts : `npm test` (47/47), lint/build, Prisma generate/migrate, `npm run test:contacts-integration`, ajout navigateur, persistance aprÃ¨s rechargement et responsive 6/6 largeurs â€” **PASS** ; utilisateur et contact temporaires supprimÃ©s.
- Migration des contacts Gull : le lot `/contacts` reprend la liste et le formulaire dâ€™ajout avec recherche, filtre et pagination serveur, API protÃ©gÃ©e et persistance PostgreSQL isolÃ©e par propriÃ©taire ; ses vues dÃ©tail et grille sont suivies sÃ©parÃ©ment dans [TASK-MIG-011-contacts-views.md](./TASK-MIG-011-contacts-views.md).
- Variantes contacts : les routes Gull `/contact-page` et `/contact-detail` sont reliÃ©es respectivement Ã  `/contacts/grid` et `/contacts/[id]`. La fiche ne montre que les champs persistÃ©s du propriÃ©taire ; les Ã©lÃ©ments sociaux et de timeline sans contrat sont exclus. Tests, intÃ©gration HTTP/DB et responsive navigateur sont **PASS**. Voir [TASK-MIG-011-contacts-views.md](./TASK-MIG-011-contacts-views.md).

## Avancement
- `TASK-MIG-000` : `PARTIAL` â€” la matrice initiale des routes est crÃ©Ã©e Ã  partir du route map historique ; l'inventaire exhaustif des interactions et assets par Ã©cran reste Ã  faire.
- `TASK-MIG-001` : `PARTIAL` â€” structure et responsive de V1 vÃ©rifiÃ©s en navigateur ; donnÃ©es mÃ©tier, interactions et paritÃ© visuelle exacte restent ouvertes.
- `TASK-MIG-004` : `PARTIAL` â€” V2-V4 ont Ã©tÃ© vÃ©rifiÃ©s en navigateur et responsivement ; restent les sources mÃ©tier et une comparaison visuelle plus dÃ©taillÃ©e.
- `TASK-MIG-005` : `PARTIAL` â€” les vues de session sont migrÃ©es et responsives ; rÃ©initialisation, inscription publique et OAuth ne sont pas activÃ©s par choix de sÃ©curitÃ©.
- `TASK-MIG-006` : `PARTIAL` â€” calendrier persistant, CRUD, dÃ©placement/redimensionnement Ã  la journÃ©e, Ã©vÃ©nements multi-jours, isolation utilisateur et responsive vÃ©rifiÃ©s ; rÃ©glage horaire prÃ©cis via formulaire clavier et paritÃ© pixel-perfect restent hors pÃ©rimÃ¨tre.
- `TASK-MIG-007` : `PARTIAL` â€” messagerie texte persistante, pagination, ancrage vÃ©rifiÃ© du dÃ©filement, annonces accessibles, isolation des conversations et responsive validÃ©s ; piÃ¨ces jointes, prÃ©sence rÃ©elle, reÃ§us de lecture et temps rÃ©el restent hors pÃ©rimÃ¨tre faute de contrat.
- `TASK-MIG-008` : `DONE` â€” inbox persistante et protÃ©gÃ©e, tests dâ€™intÃ©gration, parcours navigateur et responsive validÃ©s.
- `TASK-001` : `PARTIAL` â€” connexion scrypt, sessions PostgreSQL, limite atomique par e-mail et limite par IP configurable via en-tÃªte dâ€™un proxy de confiance sont implÃ©mentÃ©es et testÃ©es ; la configuration rÃ©seau de dÃ©ploiement, les autorisations mÃ©tier par opÃ©ration et lâ€™audit des secrets restent Ã  faire. Un script interactif permet de provisionner le premier administrateur. Voir [TASK-001-authentication.md](../tasks/TASK-001-authentication.md).

## Preuves de validation
- 2026-10-31 â€” PrÃ©paration production : ajout du workflow CI `.github/workflows/quality.yml` (PostgreSQL, migrations `deploy`, serveur Next de production, six suites d'intÃ©gration, tests unitaires, lint, audit haut et build) et de `npm run db:deploy`. `deepmerge-ts` est forcÃ© en 8.x pour corriger l'avis haut de Prisma 6 ; l'ESLint Next est une dÃ©pendance de dÃ©veloppement. **PASS local** : installation propre `npm ci`, `npm test` 135/135, lint, build (68 routes), six suites d'intÃ©gration PostgreSQL, migration deploy (aucune migration en attente), audit runtime (0 vulnÃ©rabilitÃ©), test des logs sans secrets, tests USER/ADMIN sur calendrier, contacts, factures, chat et messagerie, analyse YAML CI et `git diff --check`. L'audit complet conserve 6 vulnÃ©rabilitÃ©s modÃ©rÃ©es en dÃ©veloppement. Le workflow CI distant n'a pas encore Ã©tÃ© exÃ©cutÃ©. Reste Ã  valider le proxy/limiteur global, la collecte des logs et la cible de dÃ©ploiement ; voir [security-baseline.md](../security/security-baseline.md).
- DerniÃ¨re validation globale : `npm test` â€” 129/129 tests passÃ©s ; `npm run lint` et `npm run build` â€” **PASS**.
- ContrÃ´le route matrix : 56 entrÃ©es dÃ©clarÃ©es, 56 routes rÃ©pertoriÃ©es, tous les chemins `source_reference` et `target_reference` pointent vers des fichiers prÃ©sents. Les anciennes mÃ©triques historiques de cette section restent les rÃ©sultats de leurs lots respectifs.
- VÃ©rification du ZIP : intÃ©gritÃ© Ã  exÃ©cuter aprÃ¨s gÃ©nÃ©ration.
- Build Next.js et lint : exÃ©cutÃ©s comme indiquÃ© dans Â« Validation technique actualisÃ©e Â».
- IntÃ©gration auth/PostgreSQL : `npm run test:auth-integration` â€” PASS avec nettoyage des donnÃ©es gÃ©nÃ©rÃ©es.
- Audit navigateur : 4 routes protÃ©gÃ©es accessibles avec session temporaire et 24/24 mesures responsive sans dÃ©bordement.
- Revue visuelle Ã  1440 px : captures des quatre rÃ©fÃ©rences Gull et des quatre cibles ; reprise structurelle constatÃ©e, sans revendication de paritÃ© pixel-perfect.
- Migration sessions : `npm test` (26/26), lint/build et inspection navigateur aux six largeurs â€” PASS ; les fonctionnalitÃ©s non disponibles restent explicitement informatives.
- Migration calendrier : Prisma generate/migrate, `npm run test:calendar-integration`, lint/build, CRUD navigateur et responsive 6/6 largeurs â€” PASS ; le test emploie un secret temporaire non commitÃ© et supprime ses donnÃ©es.
- Migration chat : Prisma generate/migrate, `npm run test:chat-integration`, test calendrier de rÃ©gression, lint/build, Ã©change navigateur persistant et responsive 6/6 largeurs â€” PASS ; comptes et messages dâ€™audit supprimÃ©s.
- Migration inbox : `npm test` (39/39), lint/build, Prisma generate/migrate, `npm run test:inbox-integration`, tests de rÃ©gression chat/calendrier, lecture/rÃ©ponse persistantes en navigateur et responsive 6/6 largeurs â€” PASS ; utilisateurs et messages dâ€™audit supprimÃ©s.
- Migration contacts : liste, dÃ©tail et grille utilisent les donnÃ©es du compte authentifiÃ©. Tests, lint, build, contrÃ´le HTTP/PostgreSQL du dÃ©tail et responsive navigateur sont documentÃ©s dans [TASK-MIG-010-contacts.md](./TASK-MIG-010-contacts.md) et [TASK-MIG-011-contacts-views.md](./TASK-MIG-011-contacts-views.md).

## Ã‰carts connus
- Les donnÃ©es du dashboard ne sont pas connectÃ©es Ã  une API ; aucun chiffre de dÃ©monstration n'est prÃ©sentÃ© comme rÃ©el.
- Les routes protÃ©gÃ©es exigent maintenant une session serveur valide. Aucun compte n'est fourni par dÃ©faut ; crÃ©er l'administrateur initial via le script documentÃ©.
- Le rate limiting global/par IP, l'autorisation par opÃ©ration et la confiance dans les en-tÃªtes du proxy de dÃ©ploiement restent ouverts.
- La matrice couvre maintenant 66 routes aprÃ¨s ajout de dix pages ApexCharts HTML distinctes. Les 66 ont des rÃ©fÃ©rences source et cible existantes, sans route en cours ; les pages charts restent partielles faute de contrat de donnÃ©es mÃ©tier.
- La fidÃ©litÃ© visuelle pixel-perfect n'est pas revendiquÃ©e ; les captures montrent des diffÃ©rences volontaires (donnÃ©es et graphiques remplacÃ©s par des placeholders).

## Prochaine sÃ©quence recommandÃ©e
1. DÃ©finir les contrats et modÃ¨les mÃ©tier avant de connecter les graphiques, widgets, dashboards et Finance ; conserver les Ã©tats vides tant quâ€™aucune source rÃ©elle nâ€™existe.
2. Effectuer les validations navigateur visuelles/responsives encore en attente, notamment pour les dashboards, tableaux, tags, Iconsmind et les formulaires concernÃ©s ; ne conserver **PARTIAL/BLOCKED** que lorsquâ€™un Ã©cart rÃ©el reste ouvert.
3. DÃ©finir les contrats mÃ©tier manquants avant dâ€™activer des donnÃ©es ou interactions pour les graphiques, widgets, dashboards, Finance, piÃ¨ces jointes, prÃ©sence et autres vues sociales.
4. Continuer les Ã©carts documentÃ©s du calendrier et du chat sans importer de donnÃ©es de dÃ©monstration ; les limites de portÃ©e des factures sont consignÃ©es avec leurs preuves.
5. Traiter sÃ©parÃ©ment les points de sÃ©curitÃ© opÃ©rationnelle documentÃ©s : configuration de confiance du proxy, limitation globale/par IP et autorisations serveur par opÃ©ration.

## Lot MIG-039 â€” ApexCharts HTML
- Lâ€™audit des sources Gull HTML a identifiÃ© dix pages ApexCharts supplÃ©mentaires absentes de la matrice (aires, barres, bulles, chandeliers, colonnes, mixtes, circulaires, radiales, dispersion et sparklines). Chacune dispose maintenant de sa route dÃ©diÃ©e, de son entrÃ©e de navigation et de son inventaire de panneaux Gull.
- Les valeurs dâ€™exemple et scripts alÃ©atoires ne sont pas repris ; chaque graphique prÃ©sente un Ã©tat vide accessible dans lâ€™attente dâ€™une source mÃ©tier. Les routes sont protÃ©gÃ©es par le layout serveur.
- `node --test apps/web/apex-html-migration.test.mjs apps/web/legacy-route-aliases.test.mjs` : **PASS**, 7/7. Suite aprÃ¨s MIG-039/040 : `npm test` **PASS**, 138/138 ; lint et `git diff --check` **PASS**.
- Build Docker final des 69 routes : **PASS**, Prisma/OpenSSL sans avertissement et export image rÃ©ussi. HEALTHCHECK interne `/api/health` avec variables factices : **PASS**. Revue visuelle authentifiÃ©e et vÃ©rification responsive aux six largeurs non effectuÃ©es ; les dix fiches restent `PARTIAL`.
- DÃ©tails : [TASK-MIG-039-apex-html-charts.md](./TASK-MIG-039-apex-html-charts.md).

## Lot MIG-040 â€” autres graphiques HTML
- Trois pages HTML de bibliothÃ¨ques chart distinctes ont Ã©tÃ© ajoutÃ©es Ã  la matrice : Chart.js (10 panneaux), ECharts (17) et Toast UI (2). Chaque Ã©cran dispose de sa route protÃ©gÃ©e et dâ€™un Ã©tat sans donnÃ©es ; aucune sÃ©rie fictive ou bibliothÃ¨que historique nâ€™est exÃ©cutÃ©e.
- Test ciblÃ© : `node --test apps/web/other-chart-html-migration.test.mjs apps/web/legacy-route-aliases.test.mjs` â€” **PASS**, 7/7. Suite complÃ¨te 138/138, lint, build Docker 69 routes et HEALTHCHECK â€” **PASS**. Revue visuelle authentifiÃ©e et six largeurs restent Ã  vÃ©rifier.
- Matrice : 69 entrÃ©es distinctes ; les rÃ©fÃ©rences des 69 sources/cibles sont contrÃ´lÃ©es par test. Lâ€™inventaire dâ€™autres HTML autonomes doit encore Ãªtre rapprochÃ© avant toute conclusion sur le catalogue complet.
- DÃ©tails : [TASK-MIG-040-other-chart-html.md](./TASK-MIG-040-other-chart-html.md).

## Lot MIG-041 â€” Ã©crans produits et commande
- Quatre sources HTML distinctes sont dÃ©sormais reprÃ©sentÃ©es : catalogue, fiche produit, panier et checkout ; les routes sont `/products`, `/product/[id]`, `/cart` et `/checkout`.
- Les quantitÃ©s, prix, totaux et formulaires de paiement fictifs Gull sont supprimÃ©s. Le checkout ne collecte aucune donnÃ©e personnelle ou bancaire tant que les contrats de commande/livraison/paiement ne sont pas dÃ©finis.
- La matrice compte 73 routes aprÃ¨s ce lot. Les pages sont protÃ©gÃ©es par le layout serveur et reprennent les sections de la rÃ©fÃ©rence sans runtime Gull.
- Tests ciblÃ©s et aliases : **PASS**, 8/8 ; suite web : **PASS**, 140/140 ; lint : **PASS** ; `git diff --check` : **PASS** (avertissements de conversion LF/CRLF). Build production et revue visuelle de ce lot non exÃ©cutÃ©s.
- DÃ©tails : [TASK-MIG-041-product-pages.md](./TASK-MIG-041-product-pages.md).

## Audit de couverture HTML â€” suite
- Le rÃ©pertoire `TEMPLATE/gull/html/src/` contient 102 fichiers `.html`. Un rapprochement exact par nom de fichier avec les `source_reference` de la matrice en retrouve 46 et laisse 56 noms non rÃ©fÃ©rencÃ©s directement.
- Ce rapprochement nominal est un signal dâ€™audit, pas un dÃ©compte de routes manquantes : certaines pages peuvent correspondre Ã  des Ã©crans dÃ©jÃ  mappÃ©s via lâ€™Ã©dition Angular ou les sources historiques. La prochaine sÃ©quence doit examiner titres, sections et interactions de ces 56 fichiers pour distinguer doublons, variantes de layout, utilitaires et vÃ©ritables Ã©crans autonomes.
- La matrice de 73 routes ne reprÃ©sente donc pas encore une couverture exhaustive prouvÃ©e de Gull. Ne pas marquer le projet Â« prÃªt pour production Â» sur la seule base de cette matrice.

## Lot MIG-042 â€” rÃ©fÃ©rences Bootstrap statiques
- Quatre pages de rÃ©fÃ©rence auparavant non reprises sont dÃ©sormais distinctes : typographie, couleurs, display et flex. Les Ã©chantillons restent statiques et ne sont pas des donnÃ©es mÃ©tier.
- Test ciblÃ© : **PASS**, 7/7 ; suite globale : **PASS**, 141/141 ; lint et `git diff --check` : **PASS** (avertissements LF/CRLF). Build production et revue visuelle non exÃ©cutÃ©s ; les quatre routes sont marquÃ©es en validation pending.
- La matrice compte 77 routes, dont 4 en validation pending ; cela ne clÃ´t pas les 56 correspondances HTML restant Ã  trier.
- DÃ©tails : [TASK-MIG-042-bootstrap-reference-pages.md](./TASK-MIG-042-bootstrap-reference-pages.md).

## Lot MIG-043 â€” onglets HTML
- Les dÃ©monstrations Gull `tabs.html` et `bootstrap-tab.html` disposent maintenant de routes sÃ©parÃ©es (`/uikits/tabs` et `/uikits/bootstrap-tabs`). Les variantes classiques, menu, pilules/icÃ´nes et navigation Bootstrap sont reprÃ©sentÃ©es par des interactions locales clavier/ARIA.
- Tests ciblÃ©s : **PASS**, 7/7 ; suite : **PASS**, 142/142 ; lint et diff-check : **PASS**. Build de production et contrÃ´les navigateur visuels/responsive restent Ã  faire. Les deux routes sont validation pending.
- Matrice : 79 routes, 6 validation pending (MIG-042 et MIG-043). DÃ©tails : [TASK-MIG-043-tabs.md](./TASK-MIG-043-tabs.md).

## Lot MIG-044 â€” listes et pagination HTML
- `lists.html` et `pagination.html` disposent maintenant de pages UI Kit distinctes. Les exemples nâ€™utilisent que des libellÃ©s gÃ©nÃ©riques ; les contrÃ´les de pagination illustrent un Ã©tat local sans prÃ©tendre reflÃ©ter un jeu de donnÃ©es mÃ©tier.
- Tests ciblÃ©s : **PASS**, 7/7 ; suite : **PASS**, 143/143 ; lint et diff-check : **PASS**. Audit visuel responsive et build production encore requis.
- Matrice : 81 routes, 8 validation pending. DÃ©tails : [TASK-MIG-044-lists-pagination.md](./TASK-MIG-044-lists-pagination.md).

## Lot MIG-045 â€” carrousel HTML
- La rÃ©fÃ©rence Gull inclut huit configurations de carrousel. La cible `/uikits/carousel` prÃ©sente les contrÃ´les, indicateurs, lÃ©gendes, intervalle, pause au survol, boucle et clavier dans huit exemples sÃ©parÃ©s.
- Les images dâ€™articles du catalogue fictif ont Ã©tÃ© Ã©cartÃ©es. Tests ciblÃ©s : **PASS**, 7/7 ; suite web : **PASS**, 144/144 ; lint et diff-check : **PASS**. Revue navigateur authentifiÃ©e/responsive et build de production restent Ã  faire.
- Matrice : 82 routes, 9 validation pending. DÃ©tails : [TASK-MIG-045-carousel.md](./TASK-MIG-045-carousel.md).

## Lot MIG-046 â€” notifications toast
- Les rÃ©fÃ©rences `bootstrap.toast.html` et `toastr.html` ont des routes sÃ©parÃ©es pour les toast persistants/temporaires, types, positions, timers, progression et effacement. Les notifications restent locales et nâ€™importent aucun runtime historique.
- Tests ciblÃ©s : **PASS**, 7/7 ; suite : **PASS**, 145/145 ; lint et diff-check : **PASS**. ContrÃ´le navigateur/rÃ©duit-motion et build production encore en attente.
- Matrice : 84 routes, 11 validation pending. DÃ©tails : [TASK-MIG-046-toast-notifications.md](./TASK-MIG-046-toast-notifications.md).

## Lot MIG-047 â€” menus dÃ©roulants HTML
- La page Gull `dropdown.html` a maintenant une route dÃ©diÃ©e avec menus bas, alignements, dropup et Ã©tats dâ€™items. Les commandes restent locales ; lâ€™ouverture native `<details>/<summary>` est utilisable au clavier.
- Tests ciblÃ©s : **PASS**, 7/7 ; suite courante : **PASS**, 147/147 ; lint et diff-check : **PASS**. Revue navigateur responsive et build de production restent Ã  effectuer.
- Matrice : 85 routes, 12 validation pending. DÃ©tails : [TASK-MIG-047-dropdowns.md](./TASK-MIG-047-dropdowns.md).

## Lot MIG-048 â€” info-bulles HTML
- `tooltip.html` a une route dÃ©diÃ©e avec quatre positions, styles, triggers et fermeture Escape. Le contenu reste en texte, sans HTML injectÃ© ; le layout protÃ¨ge lâ€™Ã©cran.
- Tests Tooltip/Dropdown : **PASS**, 8/8 ; suite : **PASS**, 147/147 ; lint et diff-check : **PASS**. Revue navigateur responsive et build production restent Ã  faire.
- Matrice : 86 routes, 13 validation pending. DÃ©tails : [TASK-MIG-048-tooltips.md](./TASK-MIG-048-tooltips.md).

## Lot MIG-049 â€” sÃ©lection de fichiers HTML
- La page `upload.html` reproduit six configurations Gull (unique, multiple, dÃ©clencheur bouton, limites, formats image, retrait/aperÃ§u) avec sÃ©lection locale seulement. Les rÃ¨gles de Dropzone sont reprises comme valeurs de dÃ©monstration ; aucune API de stockage nâ€™est appelÃ©e.
- Tests ciblÃ©s : **PASS**, 7/7 ; suite aprÃ¨s MIG-050 : **PASS**, 149/149 ; lint et diff-check : **PASS**. Audit navigateur et vÃ©rification responsive nÃ©cessaires.
- Matrice : 87 routes, 14 validation pending. DÃ©tails : [TASK-MIG-049-upload.md](./TASK-MIG-049-upload.md).

## Lot MIG-050 â€” parcours guidÃ© HTML
- Le parcours Hopscotch de Gull est remplacÃ© par un guide local de trois Ã©tapes avec prÃ©cÃ©dent, suivant, terminer/fermer et extrait de configuration, sans charger Hopscotch ou jQuery.
- Tests ciblÃ©s Tour/Upload/FAQ : **PASS**, 8/8 ; suite aprÃ¨s MIG-051 : **PASS**, 150/150 ; lint et diff-check : **PASS**. Validation navigateur encore Ã  rÃ©aliser.
- Matrice : 88 routes, 15 validation pending. DÃ©tails : [TASK-MIG-050-tour.md](./TASK-MIG-050-tour.md).

## Lot MIG-051 â€” FAQ HTML
- `faq.html` a maintenant sa page `/uikits/faq` avec recherche locale, catÃ©gories et trois disclosures. Le texte marketing et les profils de dÃ©monstration ne sont pas repris ; les rÃ©ponses signalent quâ€™un contenu dâ€™aide approuvÃ© reste Ã  dÃ©finir.
- Tests ciblÃ©s FAQ/Tour/Pricing : **PASS**, 8/8 ; suite aprÃ¨s MIG-052 : **PASS**, 151/151 ; lint et diff-check : **PASS**. Revue clavier/responsive reste Ã  effectuer.
- Matrice : 89 routes, 16 validation pending. DÃ©tails : [TASK-MIG-051-faq.md](./TASK-MIG-051-faq.md).

## Lot MIG-052 â€” grille tarifaire HTML
- `pricing-table.html` a une route protÃ©gÃ©e avec cartes et tableau comparatif. Prix et avantages Gull sont exclus ; les CTA sont dÃ©sactivÃ©s et explicitement Ã  configurer.
- Tests ciblÃ©s Pricing/FAQ : **PASS**, 8/8 ; suite : **PASS**, 151/151 ; lint et diff-check : **PASS**. Validation responsive et build de production Ã  effectuer.
- Matrice : 90 routes, 17 validation pending. DÃ©tails : [TASK-MIG-052-pricing-table.md](./TASK-MIG-052-pricing-table.md).
# Lot MIG-053 â€” traÃ§abilitÃ© des rÃ©fÃ©rences HTML Gull

- Rapprochement vÃ©rifiÃ© de cinq HTML sources (`accordion.html`, `badges.html`, `b4.borders.html`, `loaders.html`, `popover.html`) avec les routes UI Kit existantes, sans ajouter de routes ni toucher Ã  `TEMPLATE/`.
- Test de traÃ§abilitÃ© ajoutÃ© : `apps/web/html-reference-traceability.test.mjs`.
- ContrÃ´les : test de traÃ§abilitÃ© PASS (1/1), suite web PASS (152/152), lint PASS et `git diff --check` PASS. La validation visuelle responsive des lots antÃ©rieurs reste ouverte (PARTIAL).
- DÃ©tails : [TASK-MIG-053-html-reference-traceability.md](./TASK-MIG-053-html-reference-traceability.md).

## Lot MIG-054 â€” cartes mÃ©triques HTML

- La source autonome `card.metrics.html` correspond aux familles de mÃ©triques dÃ©jÃ  rendues Ã  `/uikits/cards-metrics`; sa rÃ©fÃ©rence est ajoutÃ©e et testÃ©e.
- Les variantes de groupes de champs de `input-groups.html` ne sont pas toutes couvertes par lâ€™Ã©cran courant et sont consignÃ©es comme travail restant.
- ContrÃ´le ciblÃ© : PASS 3/3 avec MIG-053; suite web PASS 152/152 et lint PASS. Aucun statut de validation visuelle nâ€™est modifiÃ©. DÃ©tails : [TASK-MIG-054-card-metrics-html-reference.md](./TASK-MIG-054-card-metrics-html-reference.md).
- Inventaire au nom de fichier (recalcul aprÃ¨s MIG-066) : 83/102 HTML de la racine `TEMPLATE/gull/html/src/` ont une rÃ©fÃ©rence exacte dans la matrice, 19 restent Ã  classifier. Ce rapprochement mÃ©canique nâ€™indique pas Ã  lui seul le nombre de migrations manquantes ; les vues dans les quatre sous-rÃ©pertoires layout sont des variantes de shell et doivent Ãªtre comparÃ©es sÃ©parÃ©ment.

## Lot MIG-055 â€” variantes HTML des groupes de champs

- `/forms/input-groups` couvre maintenant les variantes cases/radios, icÃ´nes en addon et dans les champs, boutons illustratifs, disclosure de menu et tailles petite/standard/grande. Le formulaire reste local, sans soumission ni upload.
- RÃ©fÃ©rence `input-groups.html` et test de couverture ajoutÃ©s. Tests ciblÃ©s PASS 2/2, suite web PASS 152/152, lint PASS.
- Validation visuelle responsive navigateur non rÃ©alisÃ©e : statut PARTIAL jusquâ€™aux six largeurs. DÃ©tails : [TASK-MIG-055-input-groups-html-variants.md](./TASK-MIG-055-input-groups-html-variants.md).

## Lot MIG-056 â€” Ã©chelles de couleurs Gull

- Lâ€™audit distingue `colors-example.html` (dix familles Ã— neuf nuances) de `b4.colors.html` (couleurs sÃ©mantiques). Les deux rÃ©fÃ©rences sont couvertes sur la route `/uikits/colors` existante ; aucun nouvel Ã©cran nâ€™a Ã©tÃ© ajoutÃ©.
- Les dix familles Ã— neuf nuances reprennent les valeurs hexadÃ©cimales de la palette CSS Gull. La matrice et le test de traÃ§abilitÃ© incluent dÃ©sormais la source HTML complÃ©mentaire.
- Tests ciblÃ©s PASS 2/2, suite web PASS 152/152, lint PASS, build PASS (101 pages) et diff-check PASS (avertissements LF/CRLF uniquement). Lâ€™audit statique confirme les rÃ¨gles de grille responsive et les libellÃ©s hors des aplats.
- Revue navigateur authentifiÃ©e aux six largeurs non effectuÃ©e : garder la route en validation pending et ce lot PARTIAL jusquâ€™Ã  preuve visuelle.
- DÃ©tails : [TASK-MIG-056-color-scales.md](./TASK-MIG-056-color-scales.md).

## Lot MIG-057 â€” barres de progression HTML

- Lâ€™audit des HTML non rÃ©fÃ©rencÃ©s identifie `progressbar.html` comme composant distinct des loaders dÃ©jÃ  migrÃ©s : variations de couleur, libellÃ©s, segments, rayures et largeur fixe.
- `/uikits/progress` ajoute ces styles avec valeurs purement illustratives, rÃ´les ARIA, protection serveur et respect de `prefers-reduced-motion`.
- Tests ciblÃ©s PASS 7/7, suite web PASS 153/153, lint PASS, build PASS (102 pages) et diff-check PASS (avertissements LF/CRLF uniquement).
- Revue navigateur responsive aux six largeurs non effectuÃ©e : conserver PARTIAL jusquâ€™aux contrÃ´les visuels rÃ©els.
- DÃ©tails : [TASK-MIG-057-progress-bars.md](./TASK-MIG-057-progress-bars.md).

## Lot MIG-058 — sliders Gull

- La source `nouislider.html` et son script config sont migrés vers la route protégée `/uikits/sliders` sous la forme de familles natives accessibles : plages à deux et quatre poignées, bornes, échelle non linéaire, pas, huit variantes de repères, six variantes bipoignées en couleur, trois formes/cinq tailles et vingt contrôles verticaux.
- Le thème `lite-purple` est repris pour les couleurs, poignées et tailles. Les interactions locales restent non persistées et aucun runtime noUiSlider/jQuery n'est introduit.
- Test ciblé 1/1, ESLint sur les fichiers du lot et build production 117 routes : PASS. Playwright authentifié vérifie le clavier, bornes, valeurs annoncées, survol, familles source et absence de débordement aux six largeurs; assertions `ok 1`. Captures source/cible à 360/1440 inspectées.
- Le runner Playwright ne termine pas après `ok 1`; sortie de commande PARTIAL. Les gestes connectés/fixed drag, pips graphiques denses, positionnement des tooltips et comparaison des shells layout1–4 restent des écarts. Statut matrix : `migrated-partial-native-slider-interaction-variants-pending`.
- Détails : [TASK-MIG-058-sliders.md](./TASK-MIG-058-sliders.md).
## Lot MIG-059 â€” panneaux repliables HTML

- `collapsible.html` est rapprochÃ©e de `/uikits/accordions`, Ã©tendue avec disclosures natifs indÃ©pendants et imbriquÃ©s, styles de carte et marqueurs de contrÃ´le Ã  gauche/droite.
- Aucune route doublon ni runtime Bootstrap ajoutÃ©. Tests ciblÃ©s PASS 3/3, suite web PASS 154/154, lint PASS et build PASS (103 pages).
- ContrÃ´le visuel responsive du nouveau contenu non effectuÃ©; route conservÃ©e PARTIAL.
- DÃ©tails : [TASK-MIG-059-collapsible-variants.md](./TASK-MIG-059-collapsible-variants.md).

## Lot MIG-060 â€” audit de provenance HTML des formulaires

- Ajout de `image.cropper.html` comme rÃ©fÃ©rence complÃ©mentaire Ã  `/forms/img-cropper`, aprÃ¨s comparaison de lâ€™Ã©cran et du traitement local dans la cible.
- `multi-column-forms.html` reste sans correspondance : ses grilles 2/3 colonnes manquent dans `/forms/layouts`. `default-form.html` nâ€™est pas attribuÃ© Ã  `/forms/basic`, dont le pÃ©rimÃ¨tre de dÃ©monstration nâ€™est pas une reprise prÃ©cise de cette page.
- La revue visuelle navigateur de la nouvelle rÃ©fÃ©rence cropper reste Ã  effectuer.
- DÃ©tails : [TASK-MIG-060-html-form-provenance.md](./TASK-MIG-060-html-form-provenance.md).

## Lot MIG-061 â€” provenance HTML des boutons

- `blank-2.html`, page Gull de variantes de boutons, est ajoutÃ©e comme rÃ©fÃ©rence complÃ©mentaire Ã  `/uikits/buttons`.
- Correspondance vÃ©rifiÃ©e par test de traÃ§abilitÃ© ; cela ne valide pas une paritÃ© visuelle complÃ¨te.
- DÃ©tails : [TASK-MIG-061-html-buttons-audit.md](./TASK-MIG-061-html-buttons-audit.md).

## Lot MIG-062 â€” provenance HTML du profil et du 404

- `user.profile.html` est rapprochÃ©e du profil authentifiÃ© `/pages/profile` sur la structure des onglets ; les donnÃ©es statiques Gull sont remplacÃ©es par le compte de session.
- `not.found.html` est rapprochÃ©e de `/others/404` sur lâ€™Ã©tat 404, avec lien de retour adaptÃ© au flux public LIBRARY.
- Tests de provenance structurelle ajoutÃ©s ; revue visuelle navigateur encore nÃ©cessaire pour ces rÃ©fÃ©rences.
- DÃ©tails : [TASK-MIG-062-html-profile-404-provenance.md](./TASK-MIG-062-html-profile-404-provenance.md).

## Lot MIG-063 â€” formulaires Gull Ã  plusieurs colonnes

- `/forms/layouts` comprend dÃ©sormais les quatre grilles de `multi-column-forms.html` : 2/3 colonnes et variantes horizontales, avec adaptation responsive et actions locales.
- Tests complets 157/157, lint et build de production passent. Le statut reste en validation visuelle pendante pour ce nouvel ajout.
- Les totaux de matrice sont 92 routes, 71 terminÃ©es et 21 en validation pendante.
- DÃ©tails : [TASK-MIG-063-multi-column-forms.md](./TASK-MIG-063-multi-column-forms.md).

## Lot MIG-064 â€” variantes de formulaires HTML par dÃ©faut

- `/forms/basic` reprend les dispositions simple, horizontale et sÃ©parÃ©e de `default-form.html`, plus les cases de prÃ©fÃ©rence de communication.
- Les valeurs dâ€™abonnement et de titulaire restent omises ; aucun traitement mÃ©tier financier nâ€™est connectÃ©.
- Tests complets 157/157 et lint passent. Build aprÃ¨s ce lot et revue visuelle responsive restent Ã  confirmer.
- Totaux actuels : 92 routes, 70 terminÃ©es, 22 en validation pendante. Inventaire racine : 81 rÃ©fÃ©rences sur 102 HTML.
- DÃ©tails : [TASK-MIG-064-default-form-layouts.md](./TASK-MIG-064-default-form-layouts.md).

## Lot MIG-065 â€” dialogues de type SweetAlert

- `/uikits/alerts` inclut dÃ©sormais les exemples de dialogues de `sweet.alerts.html` avec lâ€™Ã©lÃ©ment natif `<dialog>` : confirmations et saisies locales, Ã©tats de rÃ©sultat et fermeture temporisÃ©e.
- Aucun HTML arbitraire ni asset externe nâ€™est injectÃ© ; aucune suppression rÃ©elle ni donnÃ©e saisie nâ€™est transmise.
- Test ciblÃ© 5/5, suite complÃ¨te 157/157, lint et build de production passent. VÃ©rification navigateur aprÃ¨s le lot reste Ã  faire.
- Totaux actuels : 92 routes, 69 terminÃ©es, 23 en validation pendante. Inventaire racine : 82 rÃ©fÃ©rences sur 102 HTML.
- DÃ©tails : [TASK-MIG-065-sweet-alerts.md](./TASK-MIG-065-sweet-alerts.md).

## Lot MIG-066 â€” barres dâ€™action des formulaires

- `basic-action-bar.html` est rattachÃ©e Ã  `/forms/layouts` aprÃ¨s vÃ©rification du contenu formulaire.
- Six variantes sont disponibles avec actions uniquement locales ; le lien sans destination de la source est omis.
- Test ciblÃ© et lint passent. Suite complÃ¨te, build et revue visuelle responsive de ce nouvel ajout restent Ã  valider.
- Totaux : 92 routes, 69 terminÃ©es, 23 en validation pendante. RÃ©fÃ©rences HTML racine : 83/102.
- DÃ©tails : [TASK-MIG-066-basic-action-bars.md](./TASK-MIG-066-basic-action-bars.md).

## Lot MIG-067 â€” disposition des HTML racine restants

- Les 19 fichiers racine sans rÃ©fÃ©rence sont classÃ©s par shell, Ã©cran fonctionnel sans contrat, ou candidat Ã  une comparaison de route existante.
- Aucune route/runtime artificielle nâ€™est crÃ©Ã©e ; les Ã©crans mÃ©tier restent liÃ©s Ã  la prÃ©sence de contrats rÃ©els et les variantes de widgets/calendrier Ã  une comparaison prÃ©cise.
- DÃ©tails : [TASK-MIG-067-root-html-dispositions.md](./TASK-MIG-067-root-html-dispositions.md).

## Lot MIG-068 â€” structure Gull de `/widgets/app`

- Comparaison des variantes racine et `layout1` : mÃªmes sections App, projets, liste de travail, messages et widgets connexes.
- Le composant gÃ©nÃ©rique est remplacÃ© par la structure Gull ; les lignes fictives et chiffres de dÃ©monstration sont retirÃ©s au profit dâ€™Ã©tats vides accessibles.
- Test ciblÃ© 2/2, suite complÃ¨te 157/157, lint et build de production PASS.
- Matrice passÃ©e Ã  validation pendante pour le contrÃ´le visuel. Inventaire racine : 84/102 HTML rÃ©fÃ©rencÃ©s ; 18 restent Ã  classifier.
- DÃ©tails : [TASK-MIG-068-widget-app-structure.md](./TASK-MIG-068-widget-app-structure.md).

## Lot MIG-069 â€” seconde page HTML du calendrier

- `calendar-two.html` est ajoutÃ©e comme rÃ©fÃ©rence complÃ©mentaire de `/calendar` aprÃ¨s comparaison des modÃ¨les dâ€™Ã©vÃ©nement, du titre et du formulaire de crÃ©ation.
- Les interactions de la cible sont dÃ©jÃ  persistantes et limitÃ©es au propriÃ©taire ; la revue visuelle de cette variante reste en attente.
- Test ciblÃ© 5/5 et lint passent. Totaux : 92 routes, 67 terminÃ©es, 25 en validation pendante ; inventaire HTML racine 85/102.
- DÃ©tails : [TASK-MIG-069-calendar-two-provenance.md](./TASK-MIG-069-calendar-two-provenance.md).

## Lot MIG-070 â€” styles de tableaux HTML

- CrÃ©ation de `/tables/styles`, Ã©cran sÃ©parÃ© de `/tables`, pour les 18 variantes de prÃ©sentation de `tables.html`.
- Lignes de commandes fictives retirÃ©es, Ã©tat vide conservÃ© ; nouvelle page protÃ©gÃ©e et liÃ©e dans la navigation.
- Test ciblÃ© de galerie 1/1, suite complÃ¨te 158/158, lint et build passent. Totaux : 93 routes, 67 terminÃ©es, 26 en validation pendante ; HTML racine rÃ©fÃ©rencÃ©s 86/102.
- DÃ©tails : [TASK-MIG-070-table-styles.md](./TASK-MIG-070-table-styles.md).

## Lot MIG-071 â€” liste ToDo

- `/todo` reprend lâ€™Ã©cran `toDo.html` et son comportement documentÃ© dans `todo.script.js` : ajout, bascule terminÃ©/Ã  faire, suppression et stockage `localStorage`.
- Les libellÃ©s ajoutÃ©s sâ€™affichent comme texte React ; la liste initiale est vide et les actions sont accessibles au clavier.
- Le stockage reste local au navigateur, comme la source. Aucune persistance cÃ´tÃ© serveur ni synchronisation de compte nâ€™est revendiquÃ©e.
- Tests ciblÃ©s 7/7, suite 159/159, lint, build 105 routes et `git diff --check` : PASS. Revue visuelle responsive : pending.
- Statut PARTIAL : aucune validation visuelle authentifiÃ©e nâ€™est revendiquÃ©e.
- Totaux : 94 routes, 67 terminÃ©es, 27 en validation pendante ; inventaire racine : 87/102.
- DÃ©tails : [TASK-MIG-071-todo.md](./TASK-MIG-071-todo.md).

## Lot MIG-072 â€” listes de widgets

- Ajout de `/widgets/list`, route sÃ©parÃ©e de `/widgets/app` et `/uikits/lists`, pour les familles de widgets de `widget-list.html`.
- Les lignes, profils et mesures de dÃ©monstration sont retirÃ©s ; les neuf groupes principaux affichent des Ã©tats vides et les actions de dÃ©mo non implÃ©mentÃ©es sont omises.
- Tests ciblÃ©s 7/7, suite 160/160, lint et build de 106 routes : PASS. `git diff --check` : PASS (avertissements LFâ†’CRLF de Git sur les changements prÃ©existants).
- VÃ©rification responsive visuelle navigateur : non effectuÃ©e ; statut PARTIAL jusquâ€™Ã  cette comparaison.
- Totaux : 95 routes, 67 terminÃ©es, 28 en validation pendante ; inventaire racine : 88/102.
- DÃ©tails : [TASK-MIG-072-widget-lists.md](./TASK-MIG-072-widget-lists.md).

## Lot MIG-073 â€” Ã©crans Task Manager

- CrÃ©ation de deux routes distinctes : `/tasks/board` et `/tasks/list`, suivant les deux Ã©crans Gull et leurs colonnes.
- Les cartes/tables de dÃ©monstration et opÃ©rations inactives sont retirÃ©es. Les sources nâ€™offrent pas de CRUD ; le contrat de modÃ¨le et dâ€™affectation reste ouvert.
- Tests ciblÃ©s 7/7, suite 161/161, lint, build de 108 routes et diff-check : PASS.
- Revue visuelle responsive non effectuÃ©e. Statut PARTIAL tant que lâ€™UI nâ€™est pas comparÃ©e en navigateur et que les donnÃ©es mÃ©tier ne sont pas dÃ©finies.
- Totaux : 97 routes, 67 terminÃ©es, 30 en validation pendante ; inventaire racine : 90/102.
- DÃ©tails : [TASK-MIG-073-task-manager-views.md](./TASK-MIG-073-task-manager-views.md).

## Lot MIG-074 â€” cartes de widgets

- `/widgets/card` reprend la galerie distincte de `widget-card.html`, sans la confondre avec `/uikits/cards-widget`.
- Les cartes profil, mÃ©tÃ©o, chronologie et formulaire restent vides/inactives jusquâ€™Ã  connexion de sources rÃ©elles.
- Tests ciblÃ©s 7/7, suite 162/162, lint, build de 109 routes et diff-check : PASS. Revue visuelle responsive toujours ouverte.
- Statut PARTIAL jusquâ€™Ã  la comparaison navigateur aux largeurs cibles.
- Totaux : 98 routes, 67 terminÃ©es, 31 en validation pendante ; inventaire racine : 91/102.
- DÃ©tails : [TASK-MIG-074-widget-cards.md](./TASK-MIG-074-widget-cards.md).

## Lot MIG-075 â€” recherche de destinations

- `/search` remplace les rÃ©sultats Vue.js fictifs par un filtre utilisable sur le catalogue statique des destinations LIBRARY.
- Les rÃ©sultats et compteurs sont calculÃ©s Ã  partir des titres, chemins et descriptions de navigation. Aucune recherche dans les contacts, factures ou autres donnÃ©es mÃ©tier nâ€™est revendiquÃ©e.
- Tests ciblÃ©s 7/7, suite 163/163, lint, build de 110 routes et diff-check : PASS ; revue visuelle responsive Ã  effectuer.
- Statut PARTIAL : lâ€™index de navigation fonctionne, mais la comparaison navigateur aux largeurs cibles nâ€™a pas Ã©tÃ© exÃ©cutÃ©e.
- Totaux : 99 routes, 67 terminÃ©es, 32 en validation pendante ; inventaire racine : 92/102.
- DÃ©tails : [TASK-MIG-075-search-results.md](./TASK-MIG-075-search-results.md).

## Lot MIG-076 â€” widgets mÃ©tÃ©o

- `/widgets/weather` reprend les six variantes de `weather-card.html` dans une page distincte.
- Les localisations, tempÃ©ratures et prÃ©visions dâ€™exemple sont supprimÃ©es ; chaque carte indique quâ€™aucun fournisseur mÃ©tÃ©o nâ€™est connectÃ©.
- Tests ciblÃ©s 7/7, suite 164/164, lint, build de 111 routes et diff-check : PASS ; revue visuelle responsive Ã  effectuer.
- Statut PARTIAL jusquâ€™Ã  la comparaison navigateur aux largeurs cibles.
- Totaux : 100 routes, 67 terminÃ©es, 33 en validation pendante ; inventaire racine : 93/102.
- DÃ©tails : [TASK-MIG-076-weather-widgets.md](./TASK-MIG-076-weather-widgets.md).

## Lot MIG-077 â€” statistiques de widgets

- `/widgets/statistics` ajoute une galerie dÃ©diÃ©e de quatre familles dâ€™indicateurs issues de `widgets-statistics.html`.
- Chiffres, pourcentages et sÃ©ries fictives sont remplacÃ©s par des Ã©tats vides ; aucune source dâ€™analytics nâ€™est inventÃ©e.
- Tests ciblÃ©s 7/7, suite 165/165, lint, build de 112 routes et diff-check : PASS ; revue visuelle responsive Ã  effectuer.
- Statut PARTIAL jusquâ€™Ã  vÃ©rification visuelle du rendu aux largeurs cibles.
- Totaux : 101 routes, 67 terminÃ©es, 34 en validation pendante ; inventaire racine : 94/102.
- DÃ©tails : [TASK-MIG-077-widget-statistics.md](./TASK-MIG-077-widget-statistics.md).

## Lot MIG-078 â€” Ã©diteurs de texte

- `/editor` reprend les variantes Snow, Bubble et Full avec des zones Ã©ditables et commandes natives.
- Le contenu de dÃ©monstration, le runtime Quill, les embeds et les options dâ€™enregistrement sont exclus ; le collage est limitÃ© au texte brut.
- Tests ciblÃ©s 7/7, suite 166/166, lint, build de 113 routes et diff-check : PASS.
- Formatage rÃ©el, collage en navigateur et revue responsive : non vÃ©rifiÃ©s ; statut PARTIAL.
- Totaux : 102 routes, 67 terminÃ©es, 35 en validation pendante ; inventaire racine : 95/102.
- DÃ©tails : [TASK-MIG-078-rich-text-editor.md](./TASK-MIG-078-rich-text-editor.md).

## Lot MIG-079 â€” correspondances Font Awesome

- `icon.fontawesome.html` est rattachÃ© Ã  `/icons` avec 17 correspondances sÃ©mantiques Lucide.
- La police et le CSS Font Awesome ne sont pas intÃ©grÃ©s ; les glyphes non couverts restent hors cible. La page indique explicitement quâ€™il ne sâ€™agit pas dâ€™un catalogue exhaustif.
- Tests ciblÃ©s 9/9, suite 167/167, lint, build de 113 routes et diff-check : PASS.
- Aucune police tierce nâ€™est copiÃ©e ; revue visuelle des Ã©quivalences : pending.
- Inventaire racine : 96/102 rÃ©fÃ©rencÃ©s ; 6 restent non classifiÃ©s.
- DÃ©tails : [TASK-MIG-079-fontawesome-equivalents.md](./TASK-MIG-079-fontawesome-equivalents.md).

## Lot MIG-080 â€” variantes de shell de la page vide

- Les sources `blank.html` et `blank.sidebar.compact.html` sont rattachÃ©es Ã  `/uikits/blank` : elles partagent le mÃªme contenu dans les shells latÃ©ral large et compact.
- `blank-rtl.html` et `blank.horizontal-bar.html` restent sans cible, car elles demandent des dispositions globales RTL et barre horizontale.
- Inventaire recalculÃ© : 98/102 fichiers HTML autonomes sont rÃ©fÃ©rencÃ©s; quatre restent Ã  classifier/dÃ©cider. Matrice : 102 routes, 67 terminÃ©es, 35 en validation pendante.
- ContrÃ´les : en cours; paritÃ© visuelle des shells : en attente.
- DÃ©tails : [TASK-MIG-080-blank-shell-variants.md](./TASK-MIG-080-blank-shell-variants.md).

## Lot MIG-081 — pages d’entrée marketing

- index.html et landing.html sont confirmées comme deux variantes commerciales de présentation du template Gull, avec aperçus de démos, liens de documentation externes et appels à l’achat.
- Elles restent dans TEMPLATE/ comme références et n’ont pas de route LIBRARY : ce ne sont pas des parcours métier de l’application.
- Aucun changement runtime; classification documentaire validée par comparaison des deux sources. Les deux autres HTML non rattachés sont les shells RTL et barre horizontale, en attente d’une décision de shell.
- Détails : [TASK-MIG-081-marketing-entry-disposition.md](./TASK-MIG-081-marketing-entry-disposition.md).

## Lot MIG-082 - navigation horizontale

- AppShell propose un mode horizontal partage avec navigation groupee, selection de route et barre de modules defilante sur petits ecrans.
- Source blank.horizontal-bar.html rattachee a /uikits/blank; blank-rtl.html reste la seule variante racine de shell sans cible.
- Tests 168/168, lint, build 113 routes et diff-check PASS; revue visuelle responsive en attente. Statut PARTIAL.
- Details : [TASK-MIG-082-horizontal-shell.md](./TASK-MIG-082-horizontal-shell.md).

## Lot MIG-083 - provenance layout3

- Les 82/82 fichiers layout3 sont rattaches a une route cible; 59 correspondances viennent des sources racine uniques, 21 ont ete revues par contenu et deux routes distinctes sont ajoutees par MIG-084 et MIG-085.
- Aucun contenu n est duplique en nouvelle route. Le test verifie existence, shell horizontal et unicite de chaque attribution.
- Tests cibles 10/10; suite globale 171/171, lint PASS, build 115 routes PASS, diff-check PASS. La revue visuelle reste en attente. Statut PARTIAL.
- Inventaire des HTML racine : 99/102 references; les trois fichiers sans reference sont blank-rtl.html, index.html et landing.html. Les deux derniers sont classes hors perimetre marketing.
- Details : [TASK-MIG-083-layout3-provenance.md](./TASK-MIG-083-layout3-provenance.md).

## Lot MIG-084 - Board UI Kit

- `/uikits/board` reste distinct de Task Manager et conserve les quatre colonnes source, y compris la seconde Review. Les cartes fictives, comptes et actions sans contrat sont retirés au profit d'états vides.
- Le thème Gull est injecté uniquement dans le navigateur de revue, car le HTML layout3 référence `src/dist-assets` absent du dépôt. Les captures stylées source/cible à 360/1440 ont été inspectées; Playwright valide les états sûrs et la géométrie aux six largeurs. Le runner ne termine pas après `ok 1` (commande PARTIAL).
- Test ciblé 2/2, suite 232/232, lint, build 117 routes et diff-check : PASS après l'ajout; Playwright `ok 1`, sortie PARTIAL car le runner Windows ne termine pas. Le statut reste `migrated-partial-empty-board-no-data-contract`.
- Détails : [TASK-MIG-084-board-page.md](./TASK-MIG-084-board-page.md).

## Lot MIG-085 - arborescences

- Nouvelle route protegee /uikits/tree reprend l exemple HTML Gull avec developpement, reduction et selection locale. Les chargements AJAX/lazy restent indisponibles sans fournisseur et aucune requete n est envoyee.
- Tests cibles 2/2, suite 171/171, lint, build 115 routes et diff-check PASS. Revue visuelle responsive en attente; statut PARTIAL.
- Matrice : 104 routes, 67 terminees, 37 en validation pendante; inventaire racine 99/102 et layout3 82/82 reference.
- Details : [TASK-MIG-085-jstree.md](./TASK-MIG-085-jstree.md).

## Lot MIG-086 - provenance layout4 vertical

- Les 93 fichiers HTML de layout4 sont rattaches aux routes d ecran existantes; les variantes dashboard1-4 sont mappees aux dashboards v1-v4.
- Le shell source sidebar-full est l equivalent du panneau large de la cible. Aucun nouveau comportement runtime n est requis; ecart de largeur source/cible: 240 px contre 260 px.
- Test cible layout4 et traçabilite combinee: 11/11 PASS; suite complete 172/172, lint PASS, build 115 routes PASS, diff-check PASS (avertissements LF/CRLF uniquement). Controle visuel responsive reste ouvert. Statut PARTIAL.
- Matrice: 104 routes, 67 terminees, 37 validation pendante; HTML racine 99/102, layout3 82/82, layout4 93/93.
- Details : [TASK-MIG-086-layout4-vertical-provenance.md](./TASK-MIG-086-layout4-vertical-provenance.md).

## Lot MIG-087 - provenance layout1/layout2

- 186 pages HTML sont rattachees aux routes d ecran existantes : 93 editions large (layout1) et 93 compactes (layout2).
- Les wrappers Gull confirment les deux shells deja disponibles dans AppShell. Ce rapprochement ne remplace pas une revue visuelle page par page.
- Tests ciblés 4/4, suite complète 173/173, lint PASS, build 115 routes PASS, diff-check PASS (avertissements LF/CRLF uniquement). Statut PARTIAL en attendant la revue responsive.
- Details : [TASK-MIG-087-layout1-layout2-provenance.md](./TASK-MIG-087-layout1-layout2-provenance.md).

## Lot MIG-088 - shell RTL

- La source `blank-rtl.html` est maintenant rattachée à `/uikits/blank`. `AppShell` expose un bouton de direction RTL/LTR et inverse la position du shell large/compact ainsi que les panneaux de navigation.
- La source ne charge pas sa feuille Bootstrap RTL dédiée (elle est commentée); la cible migre donc le sens et le placement du shell sans prétendre à une parité de tous les styles historiques.
- Tests ciblés 9/9, suite 174/174, lint PASS, build 115 routes PASS et diff-check PASS (avertissements LF/CRLF uniquement). Revue responsive visuelle encore nécessaire; statut PARTIAL.
- Inventaire HTML racine : 100/102 référencés; index.html et landing.html restent classés marketing hors périmètre.
- Details : [TASK-MIG-088-rtl-shell.md](./TASK-MIG-088-rtl-shell.md).

- Inventaire editions: layout1 93/93, layout2 93/93, layout3 82/82, layout4 93/93 references; HTML racine 99/102.

- Limite MIG-088 : le skill computer-use requiert node_repl, absent des outils exposes ici; comparaison visuelle en attente.

## Lot MIG-089 - actualisation des preuves globales

- Les 38 lignes en validation pendante portent maintenant la preuve courante de la suite 174/174, du lint et du build 115 routes.
- Les statuts restent pendants tant que les revues responsive, données/API ou contrats métier concernés ne sont pas fermés.
- JSON de matrice valide et diff-check PASS. Détails : [TASK-MIG-089-validation-evidence-refresh.md](./TASK-MIG-089-validation-evidence-refresh.md).
- Playwright local est absent du projet et le skill computer-use requiert node_repl, non expose dans cette session; revue visuelle en attente.

## Lot MIG-090 - commandes de l'editeur riche

- La variante Full de `/editor` ajoute les commandes d'exposant, d'indice et de retrait manquantes par rapport a la barre Gull.
- La matrice rattache maintenant ces commandes aux preuves MIG-090 (test cible 1/1, suite 174/174, lint et build 115 routes).
- Les fonctions externes (liens, fichiers, images, video, formules) restent inactives. Statut PARTIAL jusqu'a validation navigateur.
- Details : [TASK-MIG-090-editor-controls.md](./TASK-MIG-090-editor-controls.md).

## Lot MIG-091 - coherence des preuves de validation

- Dix lignes de la matrice conservaient un ancien marqueur tests/lint/build « pending » malgre les preuves globales fraiches de MIG-089. Ces marqueurs sont remplaces; les limites responsive, navigateur et donnees restent ouvertes.
- Aucun statut de route n'est change. La matrice parse avec 104 routes, zero marqueur obsolete subsiste; test de tracabilite 3/3 et diff-check PASS. Details : [TASK-MIG-091-validation-token-cleanup.md](./TASK-MIG-091-validation-token-cleanup.md).

## Lot MIG-092 - etat du stockage ToDo

- `/todo` indique maintenant si les taches sont chargees, conservees localement ou non persistables; les ecritures impossibles et donnees illisibles ne sont plus presentees comme sauvegardees.
- Test cible 1/1, suite 174/174, lint et build 115 routes PASS. Revue navigateur responsive encore requise; statut PARTIAL.
- Details : [TASK-MIG-092-todo-storage-feedback.md](./TASK-MIG-092-todo-storage-feedback.md).

## Lot MIG-093 - disclosures du tableau Task Manager

- `/tasks/board` rend Search Task, Tasks et Team pliables avec boutons clavier et attributs ARIA coherents; les exemples d'actions, assigners et statistiques fictifs restent omis.
- La vue `/tasks/list` reste distincte. Modele et affectations de taches toujours non definis. Test cible 1/1, suite 174/174, lint et build 115 routes PASS.
- Details : [TASK-MIG-093-task-board-disclosures.md](./TASK-MIG-093-task-board-disclosures.md).

## Lot MIG-094 - validation des selections Upload

- `/uikits/upload` applique maintenant la limite Gull de 1 Mo a la variante multiple et limite explicitement la variante unique a un fichier.
- Les refus et limites sont annonces; choisir un fichier invalide ne retire plus la selection unique valide precedente. Test cible 1/1, suite 174/174, lint et build 115 routes PASS.
- Aucun fichier n'est envoye. Revue navigateur clavier/depot/aperçu toujours requise; statut PARTIAL.
- Details : [TASK-MIG-094-upload-validation-feedback.md](./TASK-MIG-094-upload-validation-feedback.md).

## Lot MIG-095 - demos jsTree distinctes

- `/uikits/tree` separe maintenant les sept demos de la source HTML : HTML, inline data, format JSON, AJAX, lazy loading, callback et interactions.
- Les structures locales utilisent le jeu neutre Gull; AJAX/lazy restent sans fournisseur et sans requete. Test cible 2/2, suite 174/174, lint et build 115 routes PASS.
- Revue responsive/clavier en navigateur encore requise; statut PARTIAL. Details : [TASK-MIG-095-tree-source-sections.md](./TASK-MIG-095-tree-source-sections.md).

## Lot MIG-096 - onglet Bootstrap desactive

- L'onglet « Désactivé » de `/uikits/bootstrap-tabs` ne peut plus être activé; il est annoncé à l'accessibilité et ignoré par la navigation fléchée, Home et End.
- Les deux routes d'onglets restent distinctes. Test ciblé 1/1, suite 174/174, lint et build 115 routes PASS.
- Revue navigateur clavier/responsive toujours requise; statut PARTIAL. Details : [TASK-MIG-096-tabs-disabled-keyboard.md](./TASK-MIG-096-tabs-disabled-keyboard.md).

## Lot MIG-097 - listes d'exemple independantes

- Sur `/uikits/lists`, l'etat de selection de la liste interactive ne modifie plus la coloration de la liste simple; les deux exemples sont independants comme dans Gull.
- Test cible 1/1, suite 174/174, lint et build 115 routes PASS. La revue navigateur responsive/clavier reste ouverte; statut PARTIAL.
- Details : [TASK-MIG-097-independent-list-state.md](./TASK-MIG-097-independent-list-state.md).

## Lot MIG-098 - pause accessible du carrousel

- Les variantes temporisees de `/uikits/carousel` s'arretent sous `prefers-reduced-motion` et pendant la navigation clavier dans le carrousel; une indication expose l'etat.
- Test cible 1/1, suite 174/174, lint et build 115 routes PASS le 2026-11-05. Revue navigateur du timer, du mouvement reduit et du focus encore requise; statut PARTIAL.
- Details : [TASK-MIG-098-carousel-motion-pause.md](./TASK-MIG-098-carousel-motion-pause.md).

## Lot MIG-099 - contenu variable des modales

- /uikits/modals expose trois déclencheurs neutres vers le même dialogue, qui affiche le choix transmis, reprenant l'interaction de contenu variable de Gull sans données fictives de destinataire.
- Test ciblé 7/7, suite 174/174, lint, build 115 routes, matrice JSON et diffcheck : PASS. Revue visuelle authentifiée non effectuée; statut PARTIAL.
- Détails : [TASK-MIG-099-modal-variable-content.md](./TASK-MIG-099-modal-variable-content.md).

## Lot MIG-100 - détails directionnels du shell RTL

- Le marqueur de notification et deux contrôles du menu de compte suivent maintenant les bords logiques quand la direction RTL est active.
- Test ciblé 1/1, suite 174/174, lint et build 115 routes : PASS. Matrice JSON et diffcheck : PASS. Revue clavier/visuelle authentifiée indisponible; statut PARTIAL.
- Détails : [TASK-MIG-100-rtl-logical-controls.md](./TASK-MIG-100-rtl-logical-controls.md).

## Lot MIG-101 - ancrages logiques du shell RTL

- Les panneaux de menu, les deux variantes de barre latérale et la réserve de largeur du contenu utilisent maintenant les bords logiques CSS pour LTR/RTL.
- Test ciblé 1/1, suite 174/174, lint et build 115 routes : PASS. Matrice JSON et diffcheck : PASS. Revue navigateur visuelle/clavier indisponible; statut PARTIAL.
- Détails : [TASK-MIG-101-rtl-logical-shell-edges.md](./TASK-MIG-101-rtl-logical-shell-edges.md).

## Lot MIG-102 - alignements RTL du shell et des groupes de champs

- Le rail compact, les libellés de recherche/compte et les bordures du sélecteur de fichier utilisent des alignements/bords logiques.
- Tests ciblés 3/3, suite 174/174, lint et build 115 routes : PASS. Matrice JSON et diffcheck : PASS. Revue navigateur visuelle/clavier indisponible; statut PARTIAL.
- Détails : [TASK-MIG-102-logical-rtl-form-edges.md](./TASK-MIG-102-logical-rtl-form-edges.md).

## Lot MIG-103 - navigation RTL de l’assistant à étapes

- Les boutons des thèmes classique et flèches suivent l’axe logique; le trait du thème flèches passe au bord de début en RTL.
- Test ciblé 2/2, suite 174/174, lint et build 115 routes : PASS. Matrice JSON et diffcheck : PASS. Revue visuelle/clavier indisponible; statut PARTIAL.
- Détails : [TASK-MIG-103-wizard-rtl-navigation.md](./TASK-MIG-103-wizard-rtl-navigation.md).

## Lot MIG-104 - addon utilisateur en formulaire RTL

- L’addon @ de /forms/validation utilise l’arrondi et la bordure logiques de début; il suit la direction RTL.
- Test ciblé 2/2, suite 174/174, lint et build 115 routes : PASS. Matrice JSON et diffcheck : PASS. Revue navigateur visuelle/clavier indisponible; statut PARTIAL.
- Détails : [TASK-MIG-104-validation-addon-rtl.md](./TASK-MIG-104-validation-addon-rtl.md).

## Lot MIG-105 - états séparés des arbres de démonstration

- Les exemples HTML et inline data de /uikits/tree possèdent maintenant des sélections indépendantes; le bouton Interaction and events cible l’arbre HTML uniquement.
- Test ciblé 2/2, suite 174/174, lint et build 115 routes : PASS. Matrice JSON et diffcheck : PASS. Revue navigateur visuelle/clavier non effectuée; statut PARTIAL.
- Détails : [TASK-MIG-105-independent-tree-state.md](./TASK-MIG-105-independent-tree-state.md).

## Lot MIG-106 - variantes de boutons menus Gull

- /uikits/dropdowns ajoute un bouton partagé et un menu à déclencheur icône seul, deux familles distinctes de dropdown.html; les actions restent locales et accessibles.
- Test ciblé 1/1, suite 174/174, lint et build 115 routes : PASS. Matrice JSON et diffcheck : PASS. Revue navigateur clavier/responsive non effectuée; statut PARTIAL.
- Détails : [TASK-MIG-106-dropdown-button-variants.md](./TASK-MIG-106-dropdown-button-variants.md).

## Lot MIG-107 - états de boutons menus colorés

- /uikits/dropdowns ajoute les six états colorés de Gull et un menu d’actions locales avec retour annoncé.
- Test ciblé 1/1, suite 174/174, lint et build 115 routes : PASS. Matrice JSON et diffcheck : PASS. Revue navigateur clavier/responsive non effectuée; statut PARTIAL.
- Détails : [TASK-MIG-107-dropdown-color-states.md](./TASK-MIG-107-dropdown-color-states.md).

## Lot MIG-108 - options iconifiées des menus Gull

- /uikits/dropdowns ajoute le menu Gull avec trois icônes Lucide décoratives et libellés accessibles; chaque choix reste local.
- Test ciblé 1/1, suite 174/174, lint et build 115 routes : PASS. Matrice JSON et diffcheck : PASS. Revue navigateur clavier/responsive non effectuée; statut PARTIAL.
- Détails : [TASK-MIG-108-dropdown-icon-options.md](./TASK-MIG-108-dropdown-icon-options.md).

## Lot MIG-109 - retraits Toastr avec et sans animation

- /uikits/toastr distingue le retrait immédiat de Gull et l'effacement avec fondu de sortie; les délais sont nettoyés au démontage.
- Test ciblé 1/1, suite 174/174, lint et build 115 routes : PASS. `git diff --check` : PASS. Revue navigateur visuelle/clavier/responsive non effectuée; statut PARTIAL.
- Détails : [TASK-MIG-109-toastr-removal-animations.md](./TASK-MIG-109-toastr-removal-animations.md).

## Lot MIG-110 - délai réel des infobulles Gull

- `/uikits/tooltips` applique le délai Gull de 1 seconde au survol et au focus, et annule l’ouverture au départ, au flou ou à Échap.
- Test ciblé 1/1, suite 174/174, lint et build 115 routes : PASS. Matrice JSON et `git diff --check` : PASS. Revue navigateur visuelle/clavier/responsive non effectuée; statut PARTIAL.
- Détails : [TASK-MIG-110-tooltip-delay.md](./TASK-MIG-110-tooltip-delay.md).

## Lot MIG-111 - persistance de la liste de tâches Gull

- `/tasks/list` utilise maintenant des tâches réellement persistées et limitées au compte connecté, avec filtres, pagination, mise à jour de statut/priorité et suppression confirmée. Les données fictives Gull restent exclues.
- Migration Prisma locale additive appliquée à `library` sur localhost. Les affectations d’équipe restent partielles.
- Test ciblé 2/2, suite 176/176, lint et build 116 routes : PASS. Matrice JSON et diffcheck : PASS; revue navigateur visuelle clavier/responsive en attente.
- Détails : [TASK-MIG-111-task-list-persistence.md](./TASK-MIG-111-task-list-persistence.md).

## Lot MIG-112 - vue de cartes Task Manager

- `/tasks/board` lit maintenant les tâches personnelles persistées et prend en charge les filtres Gull all/active/closed et priorité, la recherche, la pagination et l’édition de statut/priorité.
- Test ciblé 3/3, suite 177/177, lint et build 116 routes : PASS. Matrice JSON et diffcheck : PASS. Revue navigateur visuelle/clavier/responsive non effectuée; statut PARTIAL.
- Les affectations d’équipe et les données de cartes Gull fictives restent exclues.
- Détails : [TASK-MIG-112-task-card-view.md](./TASK-MIG-112-task-card-view.md).

## Lot MIG-113 - édition de description Task Manager

- `/tasks/list` et `/tasks/board` permettent maintenant d’éditer la description d’une tâche persistée. Le PATCH vérifie la session, le propriétaire et la longueur via Zod.
- Test ciblé 3/3, suite 177/177, lint, build 116 routes, matrice JSON et `git diff --check` : PASS. Revue navigateur responsive/clavier en attente; lot PARTIAL sur ce critère visuel.
- Détails : [TASK-MIG-113-task-description-edit.md](./TASK-MIG-113-task-description-edit.md).

## Lot MIG-114 - lignes par page de la liste Task Manager

- `/tasks/list` reproduit le choix Gull de 15/25/50/75/100 lignes; le serveur continue de valider taille et offset et de limiter les résultats au propriétaire.
- Test ciblé 3/3, suite 177/177, lint, build 116 routes, matrice JSON et `git diff --check` : PASS. Revue navigateur responsive en attente; lot PARTIAL sur ce critère visuel.
- Détails : [TASK-MIG-114-task-list-page-size.md](./TASK-MIG-114-task-list-page-size.md).

## Lot MIG-115 - compteur filtré de la liste Task Manager

- `/api/tasks` renvoie le total filtré dans la même transaction `RepeatableRead` que la page propriétaire; `/tasks/list` affiche la plage et le nombre total dans sa pagination.
- Test ciblé 3/3, suite 177/177, lint, build 116 routes, matrice JSON et `git diff --check` : PASS. Revue navigateur responsive en attente; lot PARTIAL sur ce critère visuel.
- Détails : [TASK-MIG-115-task-list-result-count.md](./TASK-MIG-115-task-list-result-count.md).

## Lot MIG-116 - filtres de date du Task Manager

- `/tasks/board` implémente les cinq plages de Gull sur `updatedAt`, avec périodes UTC/semaine ISO et validation Zod côté API.
- Tests ciblés (périodes et migration) 6/6, suite complète 179/179, lint, build 116 routes, matrice JSON et `git diff --check` : PASS. Revue navigateur responsive en attente; lot PARTIAL sur ce critère visuel.
- Détails : [TASK-MIG-116-task-board-date-filter.md](./TASK-MIG-116-task-board-date-filter.md).

## Lot MIG-117 - suppression de tâche depuis une carte

- `/tasks/board` permet de supprimer une carte après confirmation accessible et utilise l’API protégée par session, origine et propriétaire.
- Tests ciblés 4/4, suite 179/179, lint, build 116 routes, matrice JSON et `git diff --check` : PASS. Revue navigateur responsive clavier en attente; lot PARTIAL sur ce critère visuel.
- Détails : [TASK-MIG-117-task-board-delete.md](./TASK-MIG-117-task-board-delete.md).

## Lot MIG-118 - clavier du parcours guidé

- `/uikits/tour` déplace le focus vers l’étape active, ferme le parcours sur Échap et rend le focus au bouton de départ.
- Test ciblé 1/1, suite 179/179, lint, build 116 routes, matrice JSON et `git diff --check` : PASS. Vérification clavier/responsive navigateur en attente; lot PARTIAL sur ce critère.
- Détails : [TASK-MIG-118-tour-keyboard-focus.md](./TASK-MIG-118-tour-keyboard-focus.md).

## Lot MIG-119 - annonces accessibles du carrousel

- `/uikits/carousel` annonce maintenant les changements manuels de diapositive dans une région de statut; les changements automatiques restent silencieux.
- Test ciblé 1/1, suite 179/179, lint, build 116 routes : PASS. La revue avec lecteur d’écran et aux six largeurs reste PARTIAL.
- Détails : [TASK-MIG-119-carousel-announcements.md](./TASK-MIG-119-carousel-announcements.md).
## Lot MIG-120 - navigation clavier jsTree

- `/uikits/tree` permet de parcourir au clavier les nœuds visibles avec Flèche haut/bas et Début/Fin; la sélection suit le focus et chaque arbre garde son état.
- Test ciblé 1/1, suite 179/179, lint et build 116 routes : PASS. Revue navigateur clavier/responsive : PARTIAL.
- Détails : [TASK-MIG-120-tree-keyboard-navigation.md](./TASK-MIG-120-tree-keyboard-navigation.md).
## Lot MIG-121 - déclencheurs combinés des info-bulles

- `/uikits/tooltips` garde l’aide ouverte tant que le survol ou le focus reste actif dans la variante combinée; le délai, les déclencheurs simples et Échap sont conservés.
- Test ciblé 1/1, suite 179/179, lint et build 116 routes : PASS. Revue navigateur clavier/responsive : PARTIAL.
- Détails : [TASK-MIG-121-tooltip-combined-triggers.md](./TASK-MIG-121-tooltip-combined-triggers.md).
## Lot MIG-122 - fermeture des menus déroulants

- `/uikits/dropdowns` ferme maintenant les menus ouverts sur Échap ou clic extérieur. Échap et le choix d’une option rendent le focus au déclencheur; aucune action métier n’est ajoutée.
- Test ciblé 1/1, suite 179/179, lint et build 116 routes : PASS. Revue navigateur clavier/responsive : PARTIAL.
- Détails : [TASK-MIG-122-dropdown-dismissal.md](./TASK-MIG-122-dropdown-dismissal.md).
## Lot MIG-123 - coexistence des déclencheurs popover

- `/uikits/popover` conserve le panneau ouvert tant que le survol ou le focus reste actif; il se ferme lorsque les deux états cessent.
- Test ciblé 1/1, suite 179/179, lint, build 116 routes, matrice JSON et `git diff --check` : PASS. Revue navigateur transition et responsive : PARTIAL; l’outil n’a pas pu identifier l’URL Chrome avec certitude.
- Détails : [TASK-MIG-123-popover-hover-focus.md](./TASK-MIG-123-popover-hover-focus.md).

## Lot MIG-124 - menu déroulant des onglets Gull

- `/uikits/tabs` sépare Favoris/Archives dans un menu dédié; les onglets de premier niveau conservent leur navigation fléchée. Le menu ferme sur Échap, clic extérieur ou sélection, avec retour du focus après sélection/Échap.
- Test ciblé 1/1, suite 179/179, lint et build 116 routes : PASS. Revue navigateur clavier/responsive : PARTIAL.
- Détails : [TASK-MIG-124-tabs-dropdown-variant.md](./TASK-MIG-124-tabs-dropdown-variant.md).

## Lot MIG-125 - menu des onglets Bootstrap

- La route `/uikits/bootstrap-tabs` reprend les choix du menu Gull dans les sections « Adjusted Tabs » et « Pills ». Le panneau local utilise désormais le libellé de l’option choisie; l’onglet désactivé reste protégé.
- Détails : [TASK-MIG-125-bootstrap-tabs-dropdown.md](./TASK-MIG-125-bootstrap-tabs-dropdown.md).
- Contrôles automatisés : ciblé 1/1, suite 179/179, ESLint, build (116 routes), JSON et `git diff --check` PASS.
- Revue navigateur clavier et responsive : PARTIAL, URL de l’onglet Chrome non déterminable par l’outil de contrôle UI.
- Statut : PARTIAL jusqu’à la revue visuelle réelle.

## Lot MIG-126 - icônes des onglets Gull

- Les variantes d’onglets avec icônes et en pilules utilisent maintenant le composant Lucide `Home`, correspondant au glyphe `i-Home1` des deux sections Gull. L’icône décorative reste masquée aux lecteurs d’écran.
- Détails : [TASK-MIG-126-tabs-icons.md](./TASK-MIG-126-tabs-icons.md).
- Contrôles automatisés : ciblé 1/1, suite 179/179, ESLint, build (116 routes), JSON et `git diff --check` PASS.
- Revue navigateur visuelle et responsive : PARTIAL, URL de l’onglet Chrome non déterminable par l’outil de contrôle UI.
- Statut : PARTIAL jusqu’à la revue visuelle réelle.

## Lot MIG-127 - pilules Bootstrap et largeur répartie

- `/uikits/bootstrap-tabs` expose maintenant les groupes Gull « Pills », « Pill Icon Tabs », « Adjusted Tabs » et « Adjusted Pills » comme variantes distinctes. Les formes pill, icônes décoratives et largeur répartie sont représentées; les menus et l’onglet désactivé gardent leur comportement local accessible.
- Détails : [TASK-MIG-127-bootstrap-tabs-pills.md](./TASK-MIG-127-bootstrap-tabs-pills.md).
- Contrôles automatisés : ciblé 1/1, suite 179/179, ESLint, build (116 routes), JSON et `git diff --check` PASS.
- Revue navigateur clavier et responsive : PARTIAL, URL de l’onglet Chrome non déterminable par l’outil de contrôle UI.
- Statut : PARTIAL jusqu’à la revue visuelle réelle.

## Lot MIG-128 - parcours clavier des menus d’onglets

- Les menus des deux routes déplacent maintenant le focus dans leurs choix à l’ouverture. Les flèches haut/bas parcourent les options en boucle, Home/End rejoignent les extrémités, et Échap ou une sortie de focus ferme le menu.
- Détails : [TASK-MIG-128-tabs-menu-keyboard.md](./TASK-MIG-128-tabs-menu-keyboard.md).
- Contrôles automatisés : ciblé 1/1, suite 179/179, ESLint, build (116 routes), JSON et `git diff --check` PASS.
- Revue navigateur clavier et responsive : PARTIAL, URL de l’onglet Chrome non déterminable par l’outil de contrôle UI.
- Statut : PARTIAL jusqu’à la revue clavier réelle.

## Lot MIG-129 - icônes des menus d’onglets Bootstrap

- Les déclencheurs Gull des « Adjusted Tabs » et « Pill Icon Tabs » ont maintenant leurs glyphes Lucide `Download` et `Gift`, avec sémantique décorative. Les autres menus restent textuels.
- Détails : [TASK-MIG-129-tabs-dropdown-icons.md](./TASK-MIG-129-tabs-dropdown-icons.md).
- Contrôles automatisés : ciblé 1/1, suite 179/179, ESLint, build (116 routes), JSON et `git diff --check` PASS.
- Revue navigateur visuelle et responsive : PARTIAL, URL de l’onglet Chrome non déterminable par l’outil de contrôle UI.
- Statut : PARTIAL jusqu’à la revue visuelle réelle.

## Lot MIG-130 - sémantique ARIA entre onglets et menus

- Les actions de menu conservent maintenant leur nature distincte : l’onglet actif reste sélectionné, son panneau conserve son association ARIA, et le choix de menu est annoncé dans un statut séparé.
- Détails : [TASK-MIG-130-tabs-menu-tab-semantics.md](./TASK-MIG-130-tabs-menu-tab-semantics.md).
- Contrôles automatisés : ciblé 1/1, suite 179/179, ESLint, build (116 routes), JSON et `git diff --check` PASS.
- Revue navigateur clavier et responsive : PARTIAL, URL de l’onglet Chrome non déterminable par l’outil de contrôle UI.
- Statut : PARTIAL jusqu’à la revue clavier réelle.

## Lot MIG-205 - panier persistant et revue de commande

- `/cart` et `/checkout` affichent maintenant les lignes persistantes du compte connecté; l’ajout, l’incrément, la mise à jour et la suppression sont protégés par session, origine, validation Zod et contrôle de propriété des produits.
- Le récapitulatif conserve les données réelles du catalogue. Le contrat actuel ne définit ni prix/devise/livraison ni paiement; aucun total ou achat fictif n’est présenté.
- PostgreSQL local résolu : le port 5432 était utilisé par le conteneur d’un autre projet. LIBRARY utilise 127.0.0.1:5433; le service est sain et `20261111180000_cart_items` a été appliquée par `npm run db:deploy`.
- Tests ciblés 6/6 et suite web 231/231 : PASS; ESLint et build 117 routes : PASS. Playwright a validé le parcours complet et les six largeurs (1/1); le runner Windows est resté actif après `ok 1`, donc son code final est PARTIAL. Revue visuelle manuelle encore en attente.
- Détails : [TASK-MIG-205-product-cart-checkout.md](./TASK-MIG-205-product-cart-checkout.md).
- Audit frais des sources et de la matrice : [SOURCE-MANIFEST-AUDIT-2026-11-17.md](./SOURCE-MANIFEST-AUDIT-2026-11-17.md).

## Lot MIG-206 - radar Apex : revue et ajustement visuel

- Les trois panneaux utilisent les factures owner-scoped. Le tableau accessible se trouve sous le radar agrandi, ce qui corrige la compression desktop.
- Captures Gull/cible inspectees a 360 et 1440 px. Structure des cinq editions : 4/4 PASS; suite 232/232, ESLint et build (117 routes) PASS.
- Playwright authentifie : assertions 1/1 OK aux six largeurs, trois tableaux et aucun debordement; fixtures nettoyees. Runner Windows interrompu apres assertion (PARTIAL).
- Les shells visuels Gull layout1/2/3/4 restent a examiner; route partielle. Details : [TASK-MIG-206-apex-radar-data-backed-panels.md](./TASK-MIG-206-apex-radar-data-backed-panels.md).

## Lot MIG-207 - catalogue et fiche produit responsive

- Parcours authentifié produit réel vérifié de `/products` à `/product/[id]`, puis ajout panier. Les deux routes ont passé les mesures Playwright sans débordement à 360, 390, 768, 1024, 1440 et 1920 px; captures mobile inspectées.
- Données E2E supprimées et absence de produits temporaires vérifiée. Le runner Windows est resté actif après `ok 1`; sortie PARTIAL.
- Les routes restent partielles sur l’absence de contrats prix, média/avis et commerce, ainsi que la comparaison pixel par pixel avec les sources Gull.
- Détails : [TASK-MIG-207-product-catalog-detail-responsive.md](./TASK-MIG-207-product-catalog-detail-responsive.md).

## Lot MIG-208 - passe responsive des routes en attente

- Passe Playwright authentifiée sur les 36 routes statiques restantes marquées `ui-structure-migrated-validation-pending` : HTTP 200 et aucun débordement horizontal aux six largeurs exigées. Assertions 1/1 PASS; comparaison visuelle et interactions dédiées restent à vérifier par lot.
- La passe a isolé un débordement de 714 px sur `/uikits/tree` aux largeurs 360 et 390 px. `min-w-0` sur sa grille et ses sept cartes corrige l’écart; la passe complète des 36 routes a ensuite réussi.
- Suite 232/232, ESLint, build 117 routes : PASS. Runner Windows resté actif après `ok 1`, sortie PARTIAL. Les 36 statuts globaux restent donc en validation-pending pour les preuves spécifiques restantes.
- Détails : [TASK-MIG-208-responsive-smoke-ui-routes.md](./TASK-MIG-208-responsive-smoke-ui-routes.md).

## Lot MIG-209 - fidelite visuelle des barres de progression

- /uikits/progress reprend les valeurs sans label, les cinq groupes segmentes et les variantes source. Les 49 barres sont verifiees dans les cinq editions Gull et la cible.
- Test cible 7/7, suite 232/232, ESLint, build production 117 routes : PASS. Playwright a verifie les 34 routes encore ouvertes a l'execution aux six largeurs et le detail Progress; captures source/cible a 360 et 1440 examinees. Runner interrompu apres assertions (PARTIAL).
- /uikits/progress est marque valide pour le contenu et le responsive; quatre shells complets restent suivis par les lots de layout. Details : [TASK-MIG-209-progress-visual-fidelity.md](./TASK-MIG-209-progress-visual-fidelity.md).

## Lot MIG-210 - couverture typographique Gull

- `/uikits/typography` expose maintenant les cinq familles de la source : Headings, General, Text, Link et Divider, avec les tailles de titres, textes en ligne, citations, couleurs d’état et exemples de liens.
- Les cinq sources HTML ont les mêmes cinq familles, deux citations et trois tailles d’affichage; tests web 232/232, ESLint et build production (117 routes) PASS.
- Playwright authentifié confirme la route aux six largeurs, sans overflow; les captures du contenu source/cible à 360 et 1440 px ont été inspectées. Le runner reste PARTIAL après interruption post-assertion.
- La revue visuelle complète des shells layout1/2/3/4 reste ouverte; la route est marquée partielle. Détails : [TASK-MIG-210-typography-content-fidelity.md](./TASK-MIG-210-typography-content-fidelity.md).

## Lot MIG-211 - fidélité des couleurs Gull

- `/uikits/colors` couvre les exemples texte/liens/fonds de `b4.colors.html`, les valeurs exactes du thème `lite-purple` et les dix échelles Gull de 100 à 900.
- Le test ciblé, la suite (232/232), ESLint et le build (117 routes) passent. Chromium vérifie les exemples couleur et le responsive aux six largeurs; les captures de contenu source/cible à 360 et 1440 px ont été inspectées.
- Le runner Windows reste actif après les assertions `ok 1` et a été interrompu (sortie PARTIAL). Les shells Gull layout1/2/3/4 restent à revoir; la route est donc partielle.
- Détails : [TASK-MIG-211-colors-theme-fidelity.md](./TASK-MIG-211-colors-theme-fidelity.md). L’audit de couverture à jour est [SOURCE-MANIFEST-AUDIT-2026-11-17.md](./SOURCE-MANIFEST-AUDIT-2026-11-17.md).

## Lot MIG-212 - utilitaires d’affichage Gull

- `/uikits/display` reprend les deux panneaux source, les exemples inline/block, les 12 associations d’états responsives, les neuf utilitaires print et les snippets correspondants.
- Suite web 232/232, ESLint et build production 117 routes : PASS. La passe Chromium authentifiée a réussi sur les 33 routes encore pending au démarrage et les contrôles spécifiques Display; aucun overflow aux six largeurs. Captures source/cible à 360/1440 inspectées.
- Le runner Windows est resté actif après `ok 1`, puis interrompu (sortie PARTIAL). Cette page n’a pas de variant HTML layout1/2/3/4 connu; statut `migrated-responsive-visual-validated-static-display`.
- Détails : [TASK-MIG-212-display-utilities-fidelity.md](./TASK-MIG-212-display-utilities-fidelity.md).

## Lot MIG-213 - utilitaires flex Gull

- `/uikits/flex` expose les exemples de conteneurs `d-flex`/`d-inline-flex`, les 10 classes de display responsive, les quatre directions et 20 variantes, ainsi que les démonstrations d’impression.
- Suite 232/232, ESLint et build production 117 routes : PASS. Chromium a contrôlé les 31 routes alors pending ainsi que Flex aux six largeurs; captures source/cible inspectées à 360/1440. Runner Windows interrompu après `ok 1` (PARTIAL).
- `/uikits/flex` est marqué `migrated-responsive-visual-validated-static-flex`; cela ne certifie pas le shell global pixel-perfect.
- Détails : [TASK-MIG-213-flex-utilities-fidelity.md](./TASK-MIG-213-flex-utilities-fidelity.md).
