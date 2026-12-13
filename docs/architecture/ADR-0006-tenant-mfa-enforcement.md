# ADR-0006 — Politique MFA par rôle et tenant

Statut : accepté.

## Contexte

Le MFA TOTP était activable par utilisateur, sans moyen de l'exiger pour les
rôles sensibles d'un tenant. Une activation obligatoire qui refuse tout login
sans facteur laisserait les comptes non enrôlés sans moyen d'enrôler leur
facteur.

## Décision

- Une ligne tenant-scoped `auth_mfa_policies` porte la liste des rôles soumis
  au MFA. Une ligne absente ou une liste vide conserve le comportement
  optionnel.
- Seul `ORG_ADMIN`, via la permission `auth:mfa:manage`, peut lire et modifier
  la politique. Les changements sont audités et la table applique RLS forcée.
- La politique et l'état du facteur sont relus lors de chaque authentification,
  y compris pour les sessions existantes. Un compte concerné sans facteur
  reçoit une session de 30 minutes qui ne peut appeler que les routes
  d'enrôlement et d'activation. La confirmation TOTP lève la restriction.
- Les rôles acceptés sont ceux du catalogue applicatif Auth/RBAC.
- Le Web peut consulter la politique via `GET /auth/mfa/policy` sous
  `auth:mfa:manage`; il reste strictement en lecture et n'affiche aucun
  formulaire de modification.

## Conséquences

Une politique peut imposer progressivement le MFA sans bloquer l'enrôlement.
La perte de l'appareil nécessite un code de secours ou une procédure opérateur
dédiée pour remplacer le facteur; la récupération de mot de passe seule ne
contourne ni ne réinitialise le MFA. Le reset opérateur contrôlé est décrit
dans [ADR-0008](ADR-0008-operator-mfa-factor-recovery.md).

## Retour arrière

La migration est forward-only en environnement partagé. La suppression de la
politique n'est permise que dans une base de test jetable; en exploitation,
revenir à une liste de rôles vide conserve le schéma et désactive l'obligation.
