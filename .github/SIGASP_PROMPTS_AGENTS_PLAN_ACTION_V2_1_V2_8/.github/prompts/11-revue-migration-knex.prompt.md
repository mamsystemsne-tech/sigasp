# Prompt — Revue de migration Knex

Vérifie une migration comme un changement de données : nom unique, ordre, dépendances, transaction DDL, verrouillage, durée, volumétrie, index concurrent si nécessaire, backfill par lots, nullabilité transitoire, compatibilité code ancien/nouveau, RLS, grants, triggers, rollback et observabilité. Vérifie le schéma avant/après sur PostgreSQL jetable. Ne modifie jamais une migration déjà appliquée en environnement partagé. Produis un plan d’exploitation et de retour arrière réaliste.
