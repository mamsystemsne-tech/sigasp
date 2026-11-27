# TASK-MIG-032 — Cartes e-commerce Gull vers LIBRARY

## Correspondance

| Références Gull | Route cible |
|---|---|
| `TEMPLATE/gull/Gull-layout-sidebar-large/src/app/views/ui-kits/cards-ecommerce/cards-ecommerce.component.html` et `.ts` | `/uikits/cards-ecommerce` |
| `TEMPLATE/gull/Gull-layout-sidebar-compact/src/app/views/ui-kits/cards-ecommerce/cards-ecommerce.component.html` et `.ts` | `/uikits/cards-ecommerce` |

Les deux templates HTML sont identiques. Ils présentent trois formes : une carte Cloud centrée avec bouton d’achat, une carte image avec prix et action panier, et une carte vedette avec image, vendeur, prix, description et action panier. Le composant Angular source n’ajoute aucune logique métier.

## Migration

- La cible reprend les trois structures et proportions de colonnes Gull, adaptées aux petits écrans par empilement vertical.
- Les images `photo-long-3.jpg` et `photo-wide-1.jpg` proviennent des assets Gull. Le premier était déjà migré ; le second a été ajouté dans `apps/web/public/gull-assets/images/`. Les tests comparent chaque asset octet par octet à sa source Gull.
- Les noms/prix, le vendeur et la description fictifs sont remplacés par du texte neutre et des prix vides. Aucun contenu Gull de vente ou de catalogue n’est présenté comme réel.
- Les boutons d’achat et de panier sont désactivés et nommés explicitement. Aucun panier local, appel réseau ou persistance ne prétend réaliser une transaction.
- Titres, états indisponibles, prix et descriptions sont localisés en français ; les informations manquantes restent explicites et neutres.
- La route reste dans le layout protégé ; aucun code runtime n’est importé depuis `TEMPLATE/`.

## Validation

- Test dédié : égalité compacte/large, motifs source, images migrées, placeholders, actions désactivées, référence de route et protection serveur.
- Les titres, descriptions et états sans catalogue sont localisés en français ; les tests dédiés interdisent le retour des anciens libellés de vente en anglais.
- `node --test apps/web/cards-ecommerce-migration.test.mjs apps/web/ui-kit-remaining-pages.test.mjs apps/web/ui-kit-migration.test.mjs` : **PASS**, 14/14.
- `npm test --workspace @library/web` : **PASS**, 118/118.
- `npm run lint --workspace @library/web` et `npm run build --workspace @library/web` : **PASS**.
- Après localisation française : tests ciblés **PASS**, 14/14 ; suite web **PASS**, 134/134 ; lint, `git diff --check` et JSON de la matrice **PASS**. Les tests interdisent le retour des anciens libellés de vente en anglais.
- Validation visuelle authentifiée : **PASS** — route affichée aux six largeurs (360, 390, 768, 1024, 1440, 1920 px) sans débordement ; les deux images se chargent, les actions d’achat/panier restent désactivées.
- **PARTIAL** : le catalogue et le parcours de transaction ne sont pas connectés ; les boutons restent inactifs par choix de sécurité.

## Statut

`PARTIAL — source, assets et responsive authentifié validés ; la connexion à un vrai catalogue et à un parcours transactionnel reste hors périmètre.`
