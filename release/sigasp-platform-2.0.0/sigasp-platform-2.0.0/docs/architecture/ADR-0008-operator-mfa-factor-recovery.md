# ADR-0008 — Récupération opérateur d'un facteur MFA

Statut : accepté; double contrôle implémenté par migration `202611170001`.

## Contexte

Un utilisateur dont le facteur TOTP et les codes de secours sont perdus ne
peut pas désactiver son facteur avec le parcours normal. Le reset de mot de
passe n'est pas un contournement MFA. Une intervention doit éviter qu'un
administrateur puisse retirer le facteur d'un compte sans contrôle renforcé
ou rétrograder discrètement un rôle soumis à MFA.

## Décision

- La route `POST /auth/users/:userId/mfa/recovery-requests` est protégée par
  `users:mfa:recover`, attribuée uniquement à `ORG_ADMIN`. Elle demande mot
  de passe courant, step-up TOTP/code de secours à usage unique et référence
  opérateur. Elle crée une demande à durée de vie de 30 minutes sans retirer
  le facteur de la cible.
- Un second `ORG_ADMIN` distinct ayant son MFA actif consulte
  `GET /auth/mfa/recovery-requests`, puis approuve via
  `POST /auth/mfa/recovery-requests/:requestId/approve`. L'approbation vérifie
  le mot de passe, un second step-up MFA à usage unique et la même référence.
  Auto-approbation et approbation répétée sont refusées.
- La cible doit être un utilisateur actif du même tenant, avoir un facteur
  activé et porter au moins un rôle toujours soumis à la politique MFA du
  tenant. Une cible hors politique est refusée : un reset ne doit pas
  transformer un MFA facultatif en accès mot de passe seul.
- La demande et son approbation sont tenant-scoped et auditées. Dans la même
  transaction d'approbation, l'état cible est revalidé, le facteur et les codes
  de secours sont supprimés, les sessions/refresh tokens et clés API sont
  révoqués, et l'identité des deux administrateurs est inscrite dans l'audit.
  Aucune étape ne renvoie le secret ou les codes de récupération de la cible.
- Le prochain login de la cible impose un nouvel enrôlement restreint jusqu'à
  la confirmation TOTP, puisque son rôle demeure soumis à la politique.
- L'organisation vérifie l'identité de la personne par une procédure
  hors bande avant l'intervention. La référence de dossier permet la
  traçabilité, mais ne constitue pas elle-même une preuve d'identité.

## Conséquences

La récupération exige un second administrateur MFA actif, mais n'automatise pas
la vérification d'identité hors bande : le dossier et sa référence assurent la
traçabilité, pas la preuve. Le premier administrateur perdu ne peut donc pas se
débloquer seul; le support opérationnel doit prévoir un canal supervisé pour
les tenants sans second administrateur. Les demandes expirent après 30 minutes;
elles peuvent être renouvelées ensuite. Le login relit l'état MFA après
verrouillage du facteur afin que des sessions concurrentes à un reset ne
reçoivent pas un état obsolète.

## Retour arrière

La migration est forward-only dans les environnements partagés. Le retrait
de `users:mfa:recover` suspend le parcours sans supprimer les tables MFA, les
demandes historiques ni les traces d'audit. Le `down` de
`202611170001_mfa_recovery_approval.js` est réservé aux bases jetables.
