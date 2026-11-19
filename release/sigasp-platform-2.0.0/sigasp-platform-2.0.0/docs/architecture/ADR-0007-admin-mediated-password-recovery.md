# ADR-0007 — Récupération de mot de passe administrée

Statut : accepté.

## Contexte

Le projet ne dispose pas encore d'un fournisseur d'e-mail transactionnel ni
d'un parcours vérifié de récupération autonome. Un reset par e-mail non
configuré ou une réponse publique révélant l'existence d'un compte exposerait
les utilisateurs à une récupération non fiable.

## Décision

- Seul un `ORG_ADMIN` disposant de `users:recover` peut émettre un jeton, après
  revalidation de son propre mot de passe. L'endpoint n'est pas public; un
  compte cible absent ou inactif renvoie `USER_NOT_FOUND` à l'administrateur
  authentifié seulement.
- L'administrateur doit vérifier l'identité de la personne et transmettre le
  jeton par un canal hors bande approuvé. Cette remise n'est pas automatisée
  par l'application.
- Le jeton contient 256 bits d'aléa, n'est stocké qu'en SHA-256, expire après
  15 minutes et est consommable une seule fois. L'émission invalide les jetons
  précédents du compte.
- L'endpoint public de complétion est limité à cinq tentatives par IP et par
  fenêtre de 15 minutes. La consommation met à jour le mot de passe, marque le
  jeton utilisé, révoque les sessions et écrit l'audit dans une transaction.
- Le facteur MFA existant est conservé. La récupération de mot de passe ne
  remplace pas un facteur perdu; cela exige un code de secours ou une
  procédure opérationnelle dédiée. Le reset MFA administré est défini
  séparément dans [ADR-0008](ADR-0008-operator-mfa-factor-recovery.md).

## Conséquences

L'approche permet une récupération contrôlée sans dépendance d'e-mail, mais
nécessite une vérification d'identité et une remise hors bande maîtrisées par
l'organisation. Le token n'est révélé qu'à l'administrateur émetteur; les
réponses d'émission doivent être protégées comme un secret. L'automatisation
de distribution, la récupération MFA et un parcours opérateur de remplacement
de facteur restent à concevoir avant une exploitation autonome.

## Retour arrière

La migration est forward-only en environnement partagé. La désactivation du
flux passe par le retrait de l'accès à `users:recover`; elle ne nécessite pas
de supprimer les jetons ou leur table.
