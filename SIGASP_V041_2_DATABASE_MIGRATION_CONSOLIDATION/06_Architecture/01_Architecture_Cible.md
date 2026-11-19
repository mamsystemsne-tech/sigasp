# Architecture cible
Frontend → API → services métier → PostgreSQL.
Services transverses : Workflow, Audit, Notification, Offline/Sync, Import/Export, Intégration.
Les transactions stock sont atomiques et doivent maintenir mouvement, ledger, stock et audit de façon cohérente.
