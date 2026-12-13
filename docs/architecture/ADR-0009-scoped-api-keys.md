# ADR-0009 — Clés API tenant-scoped et à permissions limitées

Statut : accepté.

## Contexte

Le module source `api-keys` ne définit pas de contrat cible validé et son
implémentation historique ne peut servir de modèle de sécurité. SIGASP V2 a
besoin d'identifiants machine révocables sans réintroduire de secret persistant
en clair ni de permissions implicites.

## Décision

- Une clé est un bearer token de la forme
  `sgasp_<tenantUUID>.<keyUUID>.<secret>`. Le secret contient 256 bits aléatoires;
  seul le hash SHA-256 du token complet est stocké.
- Le secret n'est renvoyé qu'à la création. Les listes et lectures ne renvoient
  jamais le token ou son hash.
- `ORG_ADMIN` seul reçoit `api-keys:manage`. Créer ou révoquer une clé exige le
  mot de passe courant et un step-up MFA avec TOTP ou code de secours à usage
  unique. La permission est vérifiée de nouveau dans la transaction.
- Une clé porte de 1 à 20 permissions déjà détenues par son propriétaire et
  expire après 1 à 90 jours (30 par défaut). Les scopes `auth:*`, `users:*`,
  `api-keys:*` et `offline:devices:manage` sont interdits.
- À chaque requête, le tenant, la clé active/non expirée, le compte propriétaire
  actif, la politique MFA et les permissions actuelles sont relus. Les
  permissions effectives sont l'intersection des scopes de la clé avec celles
  du propriétaire; un changement RBAC s'applique donc immédiatement.
- La clé est révoquée explicitement, après récupération du mot de passe, et à
  la désactivation ou récupération opérateur du facteur MFA de son propriétaire.
  Les opérations de création/révocation sont auditées sans secret.
- `api_keys` est tenant-scoped avec RLS forcée. Toute lecture ou écriture métier
  utilise une transaction et le contexte `app.tenant_id`.
- Le répertoire Web sous `api-keys:manage` utilise uniquement la liste GET
  paginée des métadonnées. Le secret bearer et son hash ne sont ni retournés
  par cette lecture, ni affichés dans l'interface; création et révocation
  restent hors du périmètre Web consultatif.

## Conséquences

Une clé est un bearer secret : son détenteur peut exercer ses scopes jusqu'à
expiration ou révocation. Elle ne requiert pas un code MFA à chaque appel; le
MFA est vérifié lors de sa création/révocation et la politique d'enrôlement du
propriétaire reste appliquée. Les clients doivent conserver le secret à sa
création et prévoir rotation et stockage dans un gestionnaire de secrets.
Cette nouvelle API ne revendique pas la parité avec le module historique.

## Retour arrière

En environnement partagé, désactiver le parcours par RBAC et publier une
migration forward-only si nécessaire; ne pas supprimer une migration appliquée.
Le `down` de `202611160004_api_keys.js` ne s'exerce que sur une base jetable.

## Addendum Web Auth - creation/revocation de cles API (6 decembre 2026)
Par delegation explicite du demandeur, le repertoire Web n'est plus consultatif uniquement. Les controles conformes a la decision API sont exposes: ORG_ADMIN/api-keys:manage, scopes selectionnes depuis les permissions effectives, step-up mot de passe+MFA, duree 1-90 jours, secret montre une seule fois dans l'etat volatile puis efface lors de la fermeture, et step-up+confirmation avant revocation. Les routes et la migration existantes sont reutilisees. Les anciens paragraphes "hors perimetre Web" sont supersedes par cet addendum. E2E mock cible 1/1; PostgreSQL reel non execute.
