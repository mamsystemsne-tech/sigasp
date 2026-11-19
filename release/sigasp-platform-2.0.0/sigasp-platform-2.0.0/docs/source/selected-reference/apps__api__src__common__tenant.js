/**
 * Module utilitaire partagé : tenant.js.
 *
 * Fournit le support multi-tenant en normalisant le contexte tenant/
 * organisation et en appliquant les colonnes tenant dans la persistence.
 */

/**
 * Normalise le contexte tenant/organisation.
 *
 * Accepte plusieurs formes d'entrée pour garantir une utilisation uniforme.
 *
 * @param {object|number|string|null} input Contexte ou identifiant.
 * @returns {{organizationId:any,tenantId:any}}
 */
function getTenantContext(input) {
  if (input && typeof input === "object") {
    const organizationId = input.organizationId ?? input.organization_id ?? null;
    const tenantId = input.tenantId ?? input.tenant_id ?? null;

    return {
      organizationId,
      tenantId
    };
  }

  return {
    organizationId: input ?? null,
    tenantId: null
  };
}

function withTenantColumns(payload, tenantId) {
  if (!tenantId) {
    return payload;
  }

  return {
    ...payload,
    tenant_id: tenantId
  };
}

module.exports = {
  getTenantContext,
  withTenantColumns
};
