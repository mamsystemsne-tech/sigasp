# Module Sync

Ce module implémente le moteur de synchronisation offline.

Architecture :

Electron
 ↓
SQLite
 ↓
Sync Queue
 ↓
Fastify
 ↓
PostgreSQL

Tables principales :
- device_registry
- sync_queue
- sync_batches
- sync_conflicts
- sync_history
- sync_logs

Ce module prend en charge :

- l'enregistrement des appareils terrain (`device_registry`)
- la synchronisation par lot côté serveur (`sync_batches`)
- la gestion des conflits (`sync_conflicts`)
- l'historique des opérations fiables (`sync_history`)
- la journalisation du traitement de synchronisation (`sync_logs`)
