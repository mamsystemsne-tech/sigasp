# A corriger vite

Ce registre liste uniquement les documents ou conventions qui peuvent encore induire une mauvaise decision. Il ne remplace pas [TODO.md](TODO.md), qui suit les travaux produit et techniques.

## Statut actuel

### Corrige

- Le corpus documentaire a ete separe entre documents actifs et archives.
- Les rapports d'audit historiques, anciennes roadmaps, livrables Phase 5.1 et specifications remplacees ont ete deplaces dans [archive/](archive/).
- Le prompt maitre a ete aligne sur Fastify au lieu d'Express.
- [CONTEXT.md](CONTEXT.md) a ete aligne avec la cible SaaS multi-tenant enterprise.

### A surveiller

- Les procedures de deploiement mentionnent encore le compte seed `admin@sigasp.local / Admin123!`. Il doit rester strictement limite au developpement, aux tests ou aux demonstrations controlees.
- Les runbooks PostgreSQL doivent privilegier un role applicatif non-owner pour l'application en production, sans `BYPASSRLS`.
- Les archives peuvent contenir d'anciens chiffres de tests, d'anciens statuts de modules ou d'anciennes hypotheses single-tenant. Elles ne doivent pas etre citees comme etat courant.

## Regle de sortie

Un item sort de ce fichier quand:

- le document source est corrige, ou
- le document est archive, ou
- une decision explicite dans [DECISIONS.md](DECISIONS.md) tranche le sujet.
