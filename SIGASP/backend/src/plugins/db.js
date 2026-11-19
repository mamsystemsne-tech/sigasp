/**
 * Plugin de base de données.
 *
 * Initialise la connexion Knex et expose un proxy tenant-aware sur
 * `fastify.db`. Gère également le contexte de requête via AsyncLocalStorage.
 */

const fp = require("fastify-plugin");
const { AsyncLocalStorage } = require("async_hooks");
const { closeDatabase, getDatabase } = require("../common/database");

async function dbPlugin(fastify) {
  const db = getDatabase();
  const requestContext = new AsyncLocalStorage();

  // Detecte si l'exécuteur Knex cible une base PostgreSQL.
  /**
   * Détecte si l’exécuteur Knex utilise PostgreSQL.
   *
   * La logique de contexte tenant est uniquement appliquée pour Postgres.
   */
  function isPostgres(executor = db) {
    return ["pg", "postgresql"].includes(executor.client?.config?.client);
  }

  /**
   * Lit le contexte tenant stocké dans AsyncLocalStorage pour la requête active.
   */
  function getTenantContext() {
    const request = requestContext.getStore()?.request;
    const tenantId = request?.user?.tenantId || request?.user?.tenant_id;
    const organizationId = request?.user?.organizationId || request?.user?.organization_id;

    if (!tenantId) {
      return null;
    }

    return { tenantId, organizationId };
  }

  // Use transaction-local settings via pgTenant helper (SET LOCAL / set_config(..., true))
  const { setTenantContext: pgSetTenantContext, clearTenantContext: pgClearTenantContext } = require('../common/pgTenant');

  /**
   * Applique le contexte tenant à la transaction PostgreSQL en cours.
   *
   * @param {object} executor Knex query builder ou transaction.
   * @param {object} context Contexte tenant/organisation.
   */
  async function setTenantContext(executor, context) {
    if (!isPostgres(executor)) return;
    return pgSetTenantContext(executor, context);
  }

  /**
   * Nettoie le contexte tenant PostgreSQL pour éviter les fuites de session.
   */
  async function clearTenantContext(executor) {
    if (!isPostgres(executor)) return;
    return pgClearTenantContext(executor);
  }

  // Créer un proxy qui préserve l'interface fonctionnelle de Knex
  const dbProxy = new Proxy(db, {
    apply(target, thisArg, args) {
      // Gestion du contexte tenant pour les appels db(tableName)
      if (args.length > 0) {
        const context = getTenantContext();
        if (context) {
          // Pour les appels db(tableName), nous devons définir le contexte avant
          // Mais comme c'est synchrone, nous utilisons une approche différente
          const queryBuilder = target.apply(thisArg, args);
          // Monkey patch pour définir le contexte avant l'exécution
          const originalThen = queryBuilder.then;
          queryBuilder.then = function(onFulfilled, onRejected) {
            return setTenantContext(target, context)
              .then(() => originalThen.call(
                this,
                async (result) => {
                  await clearTenantContext(target);
                  return onFulfilled ? onFulfilled(result) : result;
                },
                async (error) => {
                  await clearTenantContext(target);
                  return onRejected ? onRejected(error) : Promise.reject(error);
                }
              ));
          };
          return queryBuilder;
        }
      }
      return target.apply(thisArg, args);
    },

    get(target, prop) {
      if (prop === 'select' || prop === 'insert' || prop === 'update' || prop === 'del') {
        return async function(...args) {
          const context = getTenantContext();
          await setTenantContext(target, context);

          try {
            return await target[prop](...args);
          } finally {
            await clearTenantContext(target);
          }
        };
      }
      return target[prop];
    }
  });

  fastify.decorate("db", dbProxy);
  /**
   * Exécute une fonction dans un contexte tenant explicite.
   *
   * Utile pour les opérations de synchronisation ou les traitements batch
   * qui doivent conserver le tenant/organisation courant.
   */
  fastify.decorate("withTenantContext", async (actor, callback) => {
    const tenantId = actor?.tenantId || actor?.tenant_id;
    const organizationId = actor?.organizationId || actor?.organization_id;
    const isPlatformAdmin = actor?.isPlatformAdmin || actor?.is_platform_admin || false;

    return db.transaction(async (trx) => {
      await setTenantContext(trx, tenantId || organizationId || isPlatformAdmin ? { tenantId, organizationId, isPlatformAdmin } : null);
      try {
        return await callback(trx);
      } finally {
        await clearTenantContext(trx);
      }
    });
  });

  fastify.addHook("onRequest", (request, reply, done) => {
    requestContext.run({ request }, done);
  });

  fastify.addHook("onClose", async () => {
    await closeDatabase();
  });
}

module.exports = fp(dbPlugin);
