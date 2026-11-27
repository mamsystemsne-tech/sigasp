# TASK-MIG-004 — Dashboards Gull V2, V3 et V4

## Objectif
Migrer la structure et la hiérarchie visuelle des trois dashboards HTML Gull dans des routes Next.js dédiées, en utilisant `TEMPLATE/gull/html/src/dashboard.v2.html`, `dashboard.v3.html` et `dashboard.v4.html` comme références canoniques.

## Références Angular et variantes de layout
- Les deux éditions `TEMPLATE/gull/Gull-layout-sidebar-compact/` et `TEMPLATE/gull/Gull-layout-sidebar-large/` sont consultées en complément des références HTML.
- Les composants Angular des dashboards V3 et V4 sont identiques entre éditions ; le routage et le shell déterminent la variante compacte ou large. L’écart de layout identifié dans les fichiers comparés est propre au shell, pas au contenu du dashboard.
- La matrice conserve `Gull-layout-sidebar-large` comme référence de layout principale historique et liste les deux éditions dans `source_layout_variants`. Avant tout lot touchant le shell ou la navigation, vérifier explicitement les deux variantes ; ne pas porter le runtime Angular.

## Livré
- `/dashboard/v2` : résumé mensuel, nouveaux utilisateurs, ventes totales, auteurs, distribution géographique, contacts, notifications, best sellers et derniers logs.
- `/dashboard/v3` : métriques réseau, sauvegardes, bases de données, stockage, téléchargements, notifications, graphique en colonnes et panneau de formulaire de paiement désactivé.
- `/dashboard/v4` : quatre indicateurs Gull, synthèse financière, ventes par pays, datatable, utilisateurs, statistiques de ventes, nouveaux utilisateurs et ventes.
- Navigation latérale mise à jour pour relier les quatre versions de dashboard.
- Matrice de migration actualisée et tests structurels ajoutés.

## Intégrité des données
Les chiffres de démonstration visibles dans les HTML Gull sont considérés comme des exemples de template et ne sont pas copiés comme données réelles. Les tableaux et graphiques utilisent des états vides explicites tant que les sources métier ne sont pas connectées. Le formulaire de paiement est désactivé et ne traite aucun paiement.

## Validation
- `/dashboard/v2` a été ajusté après comparaison avec sa source HTML : les six cartes (dont trois cartes sans libellé dans la source), le graphique Sales, le résumé mensuel, les deux tableaux, les auteurs, les pays, les amis, les notifications, Best Sellers et Latest Log sont représentés sans lignes fictives.
- Les boutons Gull d’exemple et actions non connectées ne sont pas repris. Les tables disposent d’un wrapper de défilement local sur les écrans étroits.
- **PASS V2** : suite web (104 tests), tests de dashboard ciblés, lint, build, accès authentifié, hiérarchie comparée à 1440 px et responsive sans débordement aux six largeurs.
- **PASS V3** : quatre indicateurs sans libellé source inventé, état vide pour les métriques et profils de démonstration, sections réseau/notifications/graphe/paiement/développeurs reprises. Saisie de paiement entièrement désactivée.
- **PASS V3** : tests structurels ciblés, suite web, lint, build, parcours authentifié et responsive sans débordement aux six largeurs.
- V4 suit les sections de la référence canonique `TEMPLATE/gull/html/src/dashboard.v4.html`. Les montants, lignes utilisateur/entreprise/vente et champs de carte de démonstration sont remplacés par des états vides ; aucune entrée d’information personnelle ou bancaire n’est proposée.
- **PASS V4** : test structurel ciblé, suite web (106 tests), lint, build de production, redirection anonyme vers la connexion et parcours authentifié avec le compte local configuré dans `.env`.
- **PASS V4 responsive** : 8 panneaux présents, aucun contenu de démonstration ni contrôle de saisie dans le contenu principal ; aucune largeur de document excédentaire aux viewports 360, 390, 768, 1024, 1440 et 1920 px (6/6).
- Tests Node.js : `npm test --workspace @library/web` — PASS, 106 tests au dernier lancement.
- `npm run lint --workspace @library/web` et `npm run build --workspace @library/web` — PASS.
- Les anciens contrôles navigateur V4 précèdent le réalignement récent et ne sont pas utilisés comme preuve ; le contrôle courant documenté ci-dessus a été effectué après ce réalignement.
- Les audits antérieurs V2/V3 ont utilisé un compte ADMIN temporaire supprimé ensuite. Le contrôle V4 courant a utilisé le compte ADMIN local configuré dans `.env`. Les routes protégées n'ont pas été contournées et aucune valeur secrète n'a été consignée.
- Statut : `PARTIAL — V2, V3 et V4 vérifiés au navigateur ; structures et responsive validés ; sources métier et parité visuelle exacte en attente`.

### Exécution des tests structurels

Commande : `npm test --workspace @library/web`.
Résultat au dernier lancement : **106 tests passés, 0 échec**. Ces tests vérifient l'existence des pages, la correspondance des sources Gull, la navigation, la matrice de routes, l'absence de chiffres de démonstration présentés comme données réelles et les fondations du projet. Ils ne remplacent pas l'intégration métier ni une validation de parité pixel-perfect.
