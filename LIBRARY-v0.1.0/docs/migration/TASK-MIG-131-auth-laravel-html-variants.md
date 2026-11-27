# MIG-131 — variantes HTML Laravel des écrans d’authentification

## Correspondance

- Sources Gull : `TEMPLATE/gull/html/src/signin.html`, `forgot.html` et `signup.html` (variantes Laravel + Bootstrap).
- Références déjà couvertes : `TEMPLATE/gull/html/src/sessions/signin.html`, `sessions/forgot.html` et `sessions/signup.html` (variantes de session Gull).
- Cibles : `/login`, `/forgot-password` et `/register`, dans `apps/web/app/(public)/`.

## Écart et disposition

- L’inventaire de la matrice ne référençait jusque-là que les variantes `sessions/`; les trois variantes Laravel racine restaient donc invisibles au contrôle de couverture.
- Les variantes racine décrivent les mêmes parcours d’authentification et de réinitialisation, mais leur présentation Gull et leurs boutons sociaux ne sont pas une parité attendue de l’authentification sécurisée LIBRARY.
- Les trois sources sont maintenant rattachées aux routes cibles correspondantes dans la matrice. L’inscription publique et l’authentification sociale restent désactivées; aucun écran Gull n’est annoncé comme reproduction visuelle exacte.
- `TEMPLATE/` n’a pas été modifié.

## Validation

- Lecture comparative des six sources HTML : les trois variantes Laravel racine et les trois variantes `sessions/` contiennent les parcours d’authentification correspondants.
- Matrice JSON : validation de syntaxe et vérification que les trois chemins racine figurent exactement une fois dans les références de source.
- Vérification exhaustive de `TEMPLATE/gull/html/src/` : les 467 fichiers HTML sont couverts par 465 références distinctes dans la matrice, sauf `index.html` et `landing.html`, explicitement exclus du périmètre applicatif par MIG-081. Toutes les références recensées existent.
- Suite runtime, lint et build : non relancés pour cette mise à jour documentaire de traçabilité.

## Statut

PASS pour la traçabilité de ces trois variantes. PARTIAL pour la parité visuelle Gull, l’authentification sociale et l’inscription publique, qui ne sont pas fournies dans la cible.
