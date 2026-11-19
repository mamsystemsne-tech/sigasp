# Documentation SIGASP

Ce dossier se lit comme la source de verite documentaire courante du projet.

## Documents actifs

Ces fichiers guident les choix techniques et fonctionnels actuels:

- [CONTEXT.md](CONTEXT.md): etat courant du projet, blocages connus et direction de travail.
- [CAHIER_DES_CHARGES.md](CAHIER_DES_CHARGES.md): perimetre produit et exigences courantes.
- [ARCHITECTURE.md](ARCHITECTURE.md): architecture cible et structure actuelle.
- [ROADMAP.md](ROADMAP.md): trajectoire active et avancement.
- [TODO.md](TODO.md): actions operationnelles immediates.
- [DECISIONS.md](DECISIONS.md): journal des decisions structurantes.
- [RBAC_MATRIX.md](RBAC_MATRIX.md): source documentaire RBAC, alignee sur le backend.
- [DEPLOYMENT_CHECKLIST.md](DEPLOYMENT_CHECKLIST.md): checklist courte avant deploiement.
- [DEPLOYMENT_CHECKLIST_ADVANCED.md](DEPLOYMENT_CHECKLIST_ADVANCED.md): checklist production detaillee.
- [DEPLOYMENT_RUNBOOK_POSTGRES.md](DEPLOYMENT_RUNBOOK_POSTGRES.md): runbook migrations PostgreSQL.
- [GUIDE_TEST_MANUEL.md](GUIDE_TEST_MANUEL.md): guide de tests manuels et E2E.
- [DATABASE.md](DATABASE.md): modele de donnees enterprise et conventions schema.
- [API.md](API.md): surface API active et standards de routes.
- [SECURITY.md](SECURITY.md): exigences securite.
- [DEPLOYMENT.md](DEPLOYMENT.md): synthese de deploiement.
- [CONTRIBUTING.md](CONTRIBUTING.md): regles de contribution.
- [CHANGELOG.md](CHANGELOG.md): changements documentes.
- [02_SIGASP_DESIGN_SYSTEM.md](02_SIGASP_DESIGN_SYSTEM.md): reference SDL, tokens, composants, templates et Storybook.
- [05_FRONTEND_ARCHITECTURE.md](05_FRONTEND_ARCHITECTURE.md): architecture frontend React/Electron et conventions UI.

## A corriger vite

Les points documentaires qui peuvent encore preter a confusion sont suivis dans:

- [A_CORRIGER_VITE.md](A_CORRIGER_VITE.md)

Ce registre doit rester court. Des qu'un point est traite, le document corrige devient actif ou le contenu est archive.

## Archives

Les anciens audits, roadmaps paralleles, rapports de phase, livrables et specifications historiques sont ranges dans:

- [archive/README.md](archive/README.md)

Un document archive est une preuve historique, pas une source de verite courante. En cas de contradiction, l'ordre de priorite est:

1. [AGENTS.md](../AGENTS.md)
2. [CONTEXT.md](CONTEXT.md)
3. [DECISIONS.md](DECISIONS.md)
4. [CAHIER_DES_CHARGES.md](CAHIER_DES_CHARGES.md)
5. [ARCHITECTURE.md](ARCHITECTURE.md)
6. [ROADMAP.md](ROADMAP.md)

## Regles de maintenance

- Ajouter une decision dans [DECISIONS.md](DECISIONS.md) pour tout choix touchant architecture, securite, multi-tenant, RBAC, offline, donnees ou deploiement.
- Ne pas creer une nouvelle roadmap si [ROADMAP.md](ROADMAP.md) peut etre mise a jour.
- Ne pas creer un nouveau cahier des charges si [CAHIER_DES_CHARGES.md](CAHIER_DES_CHARGES.md) peut etre enrichi.
- Placer les rapports dates, comptes rendus et documents de livraison dans `docs/archive/`.
- Mettre a jour cet index lorsqu'un document devient actif ou archive.
