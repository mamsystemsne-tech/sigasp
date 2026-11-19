/**
 * Module utilitaire partagé : pgTenant.js.
 *
 * Contient des fonctions et des services réutilisables dans l'ensemble de
 * l'application backend.
 */

const { isPgClient } = require('./dbClientHelper');

function normalizeAppContext(context = {}) {
  // Normalise les noms de propriétés pour l'application via set_config.
  return {
    tenant_id: context.tenantId ?? context.tenant_id ?? '',
    organization_id: context.organizationId ?? context.organization_id ?? '',
    refresh_token_hash: context.refreshTokenHash ?? context.refresh_token_hash ?? '',
    api_key_hash: context.apiKeyHash ?? context.api_key_hash ?? '',
    auth_email: context.authEmail ?? context.auth_email ?? '',
    is_platform_admin: context.isPlatformAdmin || context.is_platform_admin ? 'true' : ''
  };
}

async function setAppContext(executor, context) {
  // Définit les variables de session PostgreSQL pour le contexte applicatif.
  if (!executor || !isPgClient(executor)) return;
  const normalized = normalizeAppContext(context);
  const sql = `SELECT set_config('app.tenant_id', ?, true), set_config('app.organization_id', ?, true), set_config('app.refresh_token_hash', ?, true), set_config('app.api_key_hash', ?, true), set_config('app.auth_email', ?, true), set_config('app.is_platform_admin', ?, true)`;
  await executor.raw(sql, [normalized.tenant_id, normalized.organization_id, normalized.refresh_token_hash, normalized.api_key_hash, normalized.auth_email, normalized.is_platform_admin]);
}

async function clearAppContext(executor) {
  if (!executor || !isPgClient(executor)) return;
  try {
    await executor.raw(`SELECT set_config('app.tenant_id', '', true), set_config('app.organization_id', '', true), set_config('app.refresh_token_hash', '', true), set_config('app.api_key_hash', '', true), set_config('app.auth_email', '', true), set_config('app.is_platform_admin', '', true)`);
  } catch (err) {
    // If the current transaction is aborted (Postgres 25P02), the local set_config will fail.
    // Fallback to a session-level clear so subsequent requests are not left with stale settings.
    try {
      await executor.raw(`SELECT set_config('app.tenant_id', '', false), set_config('app.organization_id', '', false), set_config('app.refresh_token_hash', '', false), set_config('app.api_key_hash', '', false), set_config('app.auth_email', '', false), set_config('app.is_platform_admin', '', false)`);
    } catch (err2) {
      // Swallow errors to avoid masking original failures; higher-level code should handle logging.
    }
  }
}

async function setTenantContext(executor, context) {
  if (!context) {
    return clearAppContext(executor);
  }

  return setAppContext(executor, {
    tenantId: context.tenantId ?? context.tenant_id,
    organizationId: context.organizationId ?? context.organization_id,
    isPlatformAdmin: context.isPlatformAdmin ?? context.is_platform_admin
  });
}

module.exports = {
  setAppContext,
  clearAppContext,
  setTenantContext,
  clearTenantContext: clearAppContext
};
