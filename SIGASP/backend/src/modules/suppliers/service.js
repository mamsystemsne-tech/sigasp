/**
 * Service layer for suppliers.
 *
 * Implémente la logique métier, les validations cross-entité, et les règles
 * d’intégrité. Le service orchestre les appels vers le repository et
 * transforme les payloads selon les besoins métier.
 */

const { z } = require("../../common/schemas");
const { createError } = require("../../common/errors");
const { getTenantContext } = require("../../common/tenant");
const { validate } = require("../../common/validation");

const supplierSchema = z.object({
  code: z.string().min(4),
  name: z.string().min(2),
  email: z.string().email().optional().nullable(),
  phone: z.string().optional().nullable(),
  address: z.string().optional().nullable()
});

const supplierUpdateSchema = supplierSchema.partial();

function buildSuppliersService({ suppliersRepository }) {
  function normalizeCode(code) {
    return String(code || "").trim().toUpperCase();
  }

  function validateSupplierCode(code) {
    if (!/^SUP-[A-Z0-9]{3,10}$/.test(code)) {
      throw createError("Le code fournisseur doit suivre le format SUP-XXXX", 400);
    }
  }

  return {
/**
 * Liste les enregistrements du module Suppliers.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Suppliers.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    list(organizationId, executor) {
      return suppliersRepository.list(organizationId, executor);
    },

/**
 * Retourne un enregistrement du module Suppliers par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Suppliers par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
    async getById(id, organizationId, executor) {
      const supplier = await suppliersRepository.findById(id, organizationId, executor);

      if (!supplier) {
        throw createError("Fournisseur introuvable", 404);
      }

      return supplier;
    },

/**
 * Crée un nouvel enregistrement dans le module Suppliers.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Suppliers.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
    async create(payload, organizationContext, executor) {
      const { organizationId, tenantId } = getTenantContext(organizationContext);
      const input = validate(supplierSchema, payload);
      input.code = normalizeCode(input.code);
      validateSupplierCode(input.code);
      const existing = await suppliersRepository.findByCode(input.code, organizationId, executor);

      if (existing) {
        throw createError("Code fournisseur deja utilise", 409);
      }

      return suppliersRepository.create({ ...input, organizationId, tenantId }, executor);
    },

/**
 * Met à jour un enregistrement existant du module Suppliers.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
/**
 * Met à jour un enregistrement existant du module Suppliers.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
    async update(id, organizationId, payload, executor) {
      const input = validate(supplierUpdateSchema, payload);
      const current = await suppliersRepository.findById(id, organizationId, executor);

      if (!current) {
        throw createError("Fournisseur introuvable", 404);
      }

      if (input.code !== undefined) {
        input.code = normalizeCode(input.code);
        validateSupplierCode(input.code);
        const existing = await suppliersRepository.findByCode(input.code, organizationId, executor);

        if (existing && Number(existing.id) !== Number(id)) {
          throw createError("Code fournisseur deja utilise", 409);
        }
      }

      return suppliersRepository.update(id, organizationId, input, executor);
    },

/**
 * Supprime ou marque comme supprimé un enregistrement du module Suppliers.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
/**
 * Supprime ou marque comme supprimé un enregistrement du module Suppliers.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
    async remove(id, organizationId, executor) {
      const current = await suppliersRepository.findById(id, organizationId, executor);

      if (!current) {
        throw createError("Fournisseur introuvable", 404);
      }

      await suppliersRepository.remove(id, organizationId, executor);
      return { deleted: true };
    }
  };
}

module.exports = buildSuppliersService;
