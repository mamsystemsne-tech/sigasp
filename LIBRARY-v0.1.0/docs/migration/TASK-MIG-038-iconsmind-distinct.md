# TASK-MIG-038 — Catalogue Iconsmind distinct

## Correspondance des références

| Source | Route cible | Usage |
|---|---|---|
| `TEMPLATE/gull/Gull-layout-sidebar-large/src/app/views/icons/iconsmind/iconsmind.component.html` et `.ts` | `/icons/iconsmind` | Source Angular principale : collection Iconsmind, usage `i-*` et liste de glyphes |
| `TEMPLATE/gull/html/src/icons.html` | `/icons/iconsmind` | Référence HTML générale de la page de galerie d’icônes |
| `TEMPLATE/gull/html/src/icon.feather-icon.html` | `/icons/iconsmind` | Référence HTML générale de l’usage d’icônes Feather ; ne contient pas Iconsmind |
| `TEMPLATE/apps/web/app/icons/iconsmind/page.jsx` | `/icons/iconsmind` | Ancienne redirection historique, remplacée par une page dédiée |

La route Angular `iconsmind` est distincte du catalogue Feather/général. La redirection vers `/icons` a été retirée pour préserver cette séparation. L’édition large est utilisée comme source principale ; aucune page HTML spécifique à Iconsmind n’existe dans l’archive HTML vérifiée.

## Migration et limites

- La page est dédiée et protégée ; elle expose les 605 noms de glyphes recensés dans les tableaux Angular large et compact, avec une recherche côté navigateur.
- Les 24 correspondances Lucide initiales sont conservées. Les 581 autres glyphes ont chacun une icône Lucide associée et le libellé « Substitution Lucide indicative » ; aucun marqueur générique n’est utilisé.
- Les associations sont statiques et importent seulement les composants Lucide effectivement utilisés. Le test vérifie que les clés sont exactement les 581 noms source non déjà adaptés, que chaque valeur résout une icône Lucide et que les 24 correspondances historiques restent séparées.
- Quatre anciens noms de la sélection initiale ne figuraient pas dans le tableau Gull (`Settings`, `File-Clipboard-Text`, `Trash`, `User`) ; ils sont remplacés par des identifiants présents dans la source (`Gear`, `File-Clipboard-File--Text`, `Delete-File`, `Add-User`).
- L’inventaire cible est un module de données statiques appartenant à `apps/web`, comparé par test aux deux éditions Gull. Aucun import runtime depuis `TEMPLATE/`.
- La police de glyphes et ses fichiers `.woff/.ttf/.svg/.eot` ne sont pas copiés : aucun fichier de licence ou attribution exploitable n’a été trouvé dans le répertoire Iconsmind contrôlé. La page avertit que les Lucide choisis ne sont pas des équivalents exacts.
- `TEMPLATE/gull/html/src/icons.html` et `icon.feather-icon.html` servent seulement de références générales de mise en page et d’usage. Aucun runtime Gull, Feather, Font Awesome ou import runtime depuis `TEMPLATE/` n’est ajouté.

## Validation

- `node --test apps\\web\\icons-migration.test.mjs apps\\web\\iconsmind-migration.test.mjs apps\\web\\legacy-route-aliases.test.mjs` depuis la racine : à exécuter pour cette reprise.
- `npm.cmd run lint` depuis `apps/web` : **PASS**.
- `npm.cmd run build` depuis `apps/web` : **PASS** ; Next.js génère `/icons/iconsmind` comme route dynamique.
- `npm.cmd test` depuis `apps/web` : **PASS**, 130/130 après correction d’une assertion UI kit qui attendait encore les anciens titres anglais des lots MIG-033.
- La protection serveur et la présence de la route dans la navigation/matrice sont couvertes par le test.
- **PASS** : validation navigateur authentifiée aux largeurs 360, 390, 768, 1024, 1440 et 1920 px, sans débordement horizontal ; recherche `Add-Cart` filtre le catalogue vers le résultat attendu.
- **PARTIAL** : les 605 identifiants ont un visuel Lucide, mais seuls 24 gardent leurs associations initiales et les 581 nouvelles associations sont des approximations sémantiques ; aucune parité de la police Iconsmind n’est revendiquée sans licence établie.

## Statut

`PARTIAL — route, inventaire et visuel Lucide pour les 605 noms validés ; 24 associations existantes conservées, 581 substitutions approximatives ; parité exacte de la police Iconsmind non revendiquée.`
