# Audit des manifests Gull — 2026-11-11

## Sources vérifiées

Les documents de `TEMPLATE/docs/` restent des références historiques intactes. Le comptage et l’état du projet cible ont été établis depuis les fichiers présents sous `TEMPLATE/gull/`, `apps/` et `docs/migration/`, jusqu'aux lots MIG-204.

| Référence | État observé | Disposition |
| --- | --- | --- |
| `TEMPLATE/docs/SOURCE-MANIFEST.json` | Daté du 2026-09-04; décrit 551 fichiers larges, 549 compacts et 676 assets. Sa stack cible mentionne MUI, NestJS et Knex. | Historique; ne décrit pas la stack racine Next.js/Prisma actuelle. |
| `TEMPLATE/docs/ROUTE-MAP.json` | 29 entrées; aucune page source en attente. | Incomplet face aux 104 routes suivies dans `docs/migration/route-matrix.json`. |
| `TEMPLATE/docs/IMPLEMENTATION-INVENTORY.json` | Daté du 2026-10-18; 29 routes et services NestJS/Knex. | Historique; ne prouve pas l’état de l’application racine. |
| `TEMPLATE/docs/ASSET-MANIFEST.json` | `COPIED_TO_PROJECT`, sans date ni inventaire détaillé. | Ne correspond pas à un miroir complet dans la cible actuelle : `apps/web/public/gull-assets/` contient 9 fichiers. Les assets réellement utilisés restent référencés dans les composants racine; les autres ne sont pas considérés comme runtime nécessaires. |
| `TEMPLATE/docs/API-CONTRACTS.md` | Contrat historique Bearer et enveloppes NestJS. | Incompatible comme preuve du runtime actuel, qui utilise sessions serveur par cookie et Route Handlers Next.js. |
| `docs/migration/route-matrix.json` | 104 correspondances source/cible. | Référence courante, vérifiée avec les routes et fichiers du worktree. |

## Couverture source mesurée

- `TEMPLATE/gull/html/src/` contient 467 fichiers HTML.
- La matrice référence 465 de ces fichiers; les deux seuls non rattachés (`index.html`, `landing.html`) sont les pages marketing déjà exclues par MIG-081.
- Les 465 références recensées existent sur disque.
- Les cibles des 104 lignes de la matrice existent dans le worktree.
- Le build racine a généré 116 routes Next.js. Ce nombre comprend les pages et handlers applicatifs; il n’est pas interchangeable avec les 104 correspondances de migration.

## Écarts de validation ouverts

- 45 routes ont encore un marqueur de revue visuelle en attente dans la matrice courante (`visual...pending` dans la validation).
- 2 routes restent sans source métier après MIG-204 (`/cart` et `/checkout`); 24 routes portent un statut `migrated-partial-*` et gardent d’autres éléments en attente. Apex Candlestick résume maintenant les montants des factures créées par jour pour le compte connecté, sans réutiliser les prix de démonstration Gull. Apex Line alimente quatre panneaux sur huit, Apex Area quatre sur six, Apex Mix quatre sur quatre, Apex Scatter deux sur deux et Apex Bubble deux sur deux; Apex Pie/Donut cinq sur six, Apex Bar cinq sur six et Apex Column quatre sur cinq. Les dix panneaux Chart.js ont une source invoice-backed; ECharts en alimente seize sur dix-sept, le panneau par pays restant sans champ fiable. Dashboard V2 affiche ses factures payées récentes, son classement Latest/Month, ses contacts owner-scoped, ses messages reçus owner-scoped et les comptes récents réservés aux admins; Dashboard V4 expose aussi les comptes récents uniquement aux admins. Sales by Country attend un champ pays fiable. Les revues visuelles authentifiées des tableaux de bord et graphiques restent ouvertes.
- Ces statuts ne sont pas changés à partir des seuls manifests historiques. Une route n’est déclarée terminée qu’après les validations comportementales et visuelles requises.

- MIG-193 connecte aussi le second panneau Apex Bubble aux agregats journaliers owner-scoped, avec un rendu radial en degrade; les panels utilisent le meme contrat metier et aucune serie produit fictive n'est revendiquee.
- MIG-194 et MIG-195 connectent la tuile Income au total des factures payees et la table New Users au modele User, avec verification serveur du role ADMIN avant toute lecture globale.

## Limites

- L’inventaire vérifie la correspondance des HTML Gull, mais ne suffit pas à prouver la parité visuelle des variantes Angular, des assets, ni de toutes les interactions.
- La recherche de fichiers de licence/attribution dédiée dans `TEMPLATE/` n’a pas révélé de manifest exploitable pour les assets copiés. Aucun nouvel asset n’a été ajouté par cet audit.
