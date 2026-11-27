# TASK-MIG-019 — Catalogue d’icônes Gull vers LIBRARY

## Correspondance

| Référence Gull | Route LIBRARY | Résultat |
|---|---|---|
| `TEMPLATE/gull/html/src/icons.html` et `icon.feather-icon.html` | `/icons` | Catalogue filtrable d’icônes Lucide React |

## Structure et écarts

- Le catalogue reprend le rôle de galerie et d’exemple d’utilisation de la page Gull ; une sélection de 46 icônes Lucide est organisée en catégories.
- Recherche par nom et filtre de catégorie fonctionnent côté client.
- La police de glyphes Gull et Font Awesome ne sont pas incorporées ; Lucide React est déjà une dépendance runtime de LIBRARY.
- Aucun jeu tiers exhaustif n’est copié et aucune donnée métier n’est affichée.
- La route est protégée par le layout serveur partagé et activée dans la navigation Gestion.
- Les catégories affichées dans le filtre sont localisées en français. La route Iconsmind distincte n’est pas absorbée par ce catalogue ; voir [TASK-MIG-038](./TASK-MIG-038-iconsmind-distinct.md).

## Validation

- Tests structurels des références Gull, de Lucide, du filtrage, de la navigation, de la protection et de la preuve navigateur dans la matrice : **PASS**.
- Lint et build de production : **PASS** (`npm run lint --workspace @library/web`, `npm run build --workspace @library/web`).
- Accès anonyme redirigé vers `/login`, navigation vers `/icons` après authentification, recherche « shoppingcart » retournant `ShoppingCart`, filtre Communication affichant quatre icônes (Mail, MessageCircle, User, Users) et responsive sans débordement aux largeurs 360, 390, 768, 1024, 1440 et 1920 px : **PASS**.

## Statut

`PASS — catalogue Lucide filtrable, route protégée, validations automatisées et navigateur validées.`
