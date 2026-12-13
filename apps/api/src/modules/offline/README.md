# Domaine Offline

## Contrats HTTP

Toutes les routes sont sous `/api/v1` et exigent un access token.

| Méthode | Route | Permission |
|---|---|---|
| `POST` | `/offline/devices` | `offline:devices:manage` (`ORG_ADMIN`) |
| `GET` | `/offline/devices` | `offline:sync` |
| `POST` | `/offline/devices/:id/revoke` | `offline:devices:manage` (`ORG_ADMIN`) |
| `POST` | `/offline/sync` | `offline:sync` et permission du domaine de chaque commande |
| `GET` | `/offline/outbox?deviceId=&after=&pageSize=` | `offline:sync` |
| `POST` | `/offline/outbox/ack` | `offline:sync` |

Le document OpenAPI décrit les six opérations, leurs schémas de requête et de
réponse, leurs paramètres, la sécurité Bearer et les erreurs HTTP.

Un appareil est enregistré par `ORG_ADMIN`, lié à son compte et identifié par
un UUID fourni par le client. Sa révocation est un tombstone irréversible.
Les commandes de synchronisation sont bornées à 100 opérations par lot; chaque
opération porte un UUID stable et une séquence entière strictement ordonnée par
appareil.

## Commandes prises en charge

Le format est `{ batchId, deviceId, clientVersion, operations }`. Chaque
opération contient `{ operationId, sequence, commandType, payload }`. Le
serveur n'accepte pas de nom de table ou SQL fourni par le client et ne permet
pas de mutation générique. Les commandes append-only actuellement disponibles
sont :

| `commandType` | Permission de domaine | Service métier |
|---|---|---|
| `stock.movement.record` | `stock:create` | Mouvement Stock |
| `procurement.request.create` | `procurement:requests:create` | Demande Procurement |
| `finance.payment.create` | `finance:payments:create` | Paiement Finance |

`operationId` est injecté comme clé d'idempotence du service métier; si le
payload fournit sa propre `idempotencyKey`, elle doit être identique. Un rejeu
exact retourne le résultat mémorisé. Réutiliser un identifiant de lot ou
d'opération avec un contenu différent est un conflit. Un lot n'est terminé que
lorsque ses commandes sont terminales; les erreurs métier sont renvoyées
explicitement par opération.

L'API réserve les séquences dans PostgreSQL et ne traite que la prochaine
séquence du terminal. Les opérations sont appliquées dans l'ordre et chacune
appelle son service de domaine transactionnel. L'état de l'inbox, l'audit et
l'événement outbox sont enregistrés ensuite dans une transaction tenant-local.
Si le processus tombe entre ces transactions, la commande est rejouée avec la
même clé métier après expiration de son bail de deux minutes; les services
cibles imposent l'idempotence exacte, empêchant un double effet métier.
L'outbox conserve un résumé terminal (statut et identifiant métier) par appareil
jusqu'à son acquittement; la réponse détaillée est disponible au rejeu du lot,
après revérification des permissions des commandes.

Les contrôles de permission sont faits pour chaque commande : `offline:sync`
ne donne pas à lui seul un droit d'écriture Stock, Procurement ou Finance.
Les tables appareil, lot, opérations et outbox ont une RLS forcée et les
écritures d'appareil et de commande produisent un audit sans enregistrer le
payload dans les métadonnées d'audit.

## Limites de ce premier incrément

Les mises à jour/suppressions génériques, la fusion automatique d'enregistrements,
les snapshots de réplication, les versions optimistes par entité et les
tombstones des ressources métier ne sont pas pris en charge. Un conflit doit
être corrigé côté client puis soumis comme une nouvelle opération avec un nouvel
UUID et la prochaine séquence; aucun conflit n'est déclaré appliqué. Les
commandes de stock par lot, transferts, offres, réceptions et rapprochements
facture ne sont pas encore disponibles hors ligne.

La migration cible est `202611140008_offline_sync.js`. Les tables des
migrations historiques Offline restent des références d'analyse uniquement.

## Web batch sync (13 decembre 2026)
L'ecran Offline accepte un lot JSON fourni par le terminal et appelle `POST /offline/sync`. Chaque operation porte `operationId` UUID, `sequence`, `commandType` et `payload`; batch entre 1 et 100 operations, sequences contigues et ordonnees. Commandes: `stock.movement.record` (payload stock selon `createStockEntrySchema`), `procurement.request.create` (payload demande selon `createRequestSchema`) et `finance.payment.create` (payload paiement selon `createPaymentSchema`). Le serveur reste autorite pour la validation du schema, RBAC du domaine, transactions et idempotence; `idempotencyKey` est lie a `operationId`. Le client affiche les resultats par operation et rejoue le meme contenu si le batch est en traitement ou si la requete reseau echoue. Le brouillon est conserve uniquement en memoire navigateur. `GET /offline/devices` retourne `lastReservedSequence` (colonne existante) pour preparer le prochain numero; aucune migration n'a ete ajoutee.