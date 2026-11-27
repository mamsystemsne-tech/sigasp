# Correction — LIB-SEC-001 / confiance du proxy IP

- Date : 2026-11-19
- Statut initial : `open`
- Statut courant : `BLOCKED`

## Décision et état

ADR-010 fixe la cible : reverse proxy public unique, terminaison TLS à l'edge, remplacement de `X-Forwarded-For` par une IP normalisée, et port applicatif inaccessible depuis Internet.

Le dépôt et l'environnement local ne contiennent aucune topologie de déploiement réelle ni configuration de proxy permettant de prouver ces contrôles. Le serveur local n'est donc pas une preuve de confiance réseau.

## Action refusée faute de preuve

Aucune valeur de `TRUSTED_CLIENT_IP_HEADER` ni configuration proxy n'a été activée ou simulée comme si elle était en production. La fermeture du port direct et le test proxy/direct restent à effectuer sur l'environnement de déploiement réel.

## Condition de clôture

Fournir la configuration d'hébergement/proxy et vérifier que l'accès direct au port Next.js est bloqué et que le proxy écrase les en-têtes IP entrants. Le finding reste `BLOCKED`; la décision ADR-010 ne constitue pas une preuve de déploiement.
