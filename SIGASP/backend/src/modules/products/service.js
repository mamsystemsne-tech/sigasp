/**
 * Service layer for products.
 *
 * Implémente la logique métier, les validations cross-entité, et les règles
 * d’intégrité. Le service orchestre les appels vers le repository et
 * transforme les payloads selon les besoins métier.
 */

const { z } = require("../../common/schemas");
const { createError } = require("../../common/errors");
const { getTenantContext } = require("../../common/tenant");
const { validate } = require("../../common/validation");

const serviceCapabilitySchema = z.object({
  serviceCode: z.string().min(1),
  enabled: z.boolean().optional().default(true)
});

const manufacturerSchema = z.object({
  name: z.string().min(2),
  country: z.string().optional(),
  whoPrequalified: z.boolean().optional().default(false),
  certification: z.record(z.any()).optional().default({})
});

const productSchema = z.object({
  sku: z.string().min(8),
  name: z.string().min(2),
  description: z.string().optional().default(""),
  unit: z.string().min(1).optional().default("unit"),
  unitPrice: z.coerce.number().min(0).optional().default(0),
  reorderLevel: z.coerce.number().int().min(0).optional().default(0),
  productCode: z.string().optional(),
  categoryCode: z.string().optional(),
  productTypeCode: z.string().optional(),
  longDescription: z.string().optional(),
  shortDescription: z.string().optional(),
  unitOfMeasure: z.string().optional(),
  whoFamily: z.string().optional(),
  clic: z.string().optional(),
  manufacturerId: z.coerce.number().int().positive().optional(),
  manufacturerName: z.string().min(2).optional(),
  qualityCategory: z.string().optional(),
  metadata: z.record(z.any()).optional().default({}),
  dosage: z.string().optional(),
  pharmaceuticalForm: z.string().optional(),
  barcode: z.string().optional(),
  gtin: z.string().optional(),
  batchTracking: z.boolean().optional().default(false),
  expiryTracking: z.boolean().optional().default(false),
  coldChainRequired: z.boolean().optional().default(false),
  narcoticControlled: z.boolean().optional().default(false),
  minStockLevel: z.coerce.number().int().min(0).optional().default(0),
  maxStockLevel: z.coerce.number().int().min(0).optional().default(0),
  serviceCapabilities: z.array(serviceCapabilitySchema).optional(),
  channels: z.array(z.string().min(1)).optional()
});

const productUpdateSchema = productSchema.partial();

function buildProductsService({ productsRepository }) {
  function normalizeSku(sku) {
    return String(sku || "").trim().toUpperCase();
  }

  function validateSku(sku) {
    if (!/^PRD-[A-Z0-9]{2,8}-[0-9]{3,6}$/.test(sku)) {
      throw createError("Le SKU produit doit suivre le format PRD-XXXX-000", 400);
    }
  }

  function normalizeProduct(product) {
    if (!product) return product;

    const p = { ...product };

    // Parse metadata if stored as string (SQLite)
    if (p.metadata && typeof p.metadata === 'string') {
      try {
        p.metadata = JSON.parse(p.metadata);
      } catch (e) {
        p.metadata = {};
      }
    }

    // Normalize boolean-like fields (SQLite stores 0/1)
    const boolFields = ['batchTracking', 'expiryTracking', 'coldChainRequired', 'narcoticControlled'];
    for (const f of boolFields) {
      if (p[f] === 1 || p[f] === '1' || p[f] === true) p[f] = true;
      else p[f] = false;
    }

    return p;
  }

  function normalizeManufacturer(manufacturer) {
    if (!manufacturer) return manufacturer;
    const out = { ...manufacturer };

    if (out.certification && typeof out.certification === 'string') {
      try {
        out.certification = JSON.parse(out.certification);
      } catch (error) {
        out.certification = {};
      }
    }

    out.whoPrequalified = out.whoPrequalified === 1 || out.whoPrequalified === '1' || out.whoPrequalified === true;
    return out;
  }

  return {
/**
 * Liste les enregistrements du module Products.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Products.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    async list(organizationId, executor) {
      const rows = await productsRepository.list(organizationId, executor);
      return rows.map(normalizeProduct);
    },

/**
 * Retourne un enregistrement du module Products par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Products par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
    async getById(id, organizationId, executor) {
      const product = await productsRepository.findById(id, organizationId, executor);

      if (!product) {
        throw createError("Produit introuvable", 404);
      }

      return normalizeProduct(product);
    },

/**
 * Liste les enregistrements du module Products.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Products.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    async listManufacturers(organizationContext, executor) {
      const { organizationId } = getTenantContext(organizationContext);
      const rows = await productsRepository.listManufacturers(organizationId, executor);
      return rows.map(normalizeManufacturer);
    },

/**
 * Crée un nouvel enregistrement dans le module Products.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Products.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
    async createManufacturer(payload, organizationContext, executor) {
      const { organizationId, tenantId } = getTenantContext(organizationContext);
      const input = validate(manufacturerSchema, payload);
      const existing = await productsRepository.findManufacturerByName(input.name, organizationId, executor);

      if (existing) {
        return normalizeManufacturer(existing);
      }

      const created = await productsRepository.createManufacturer({
        ...input,
        organizationId,
        tenantId
      }, executor);

      return normalizeManufacturer(created);
    },

/**
 * Crée un nouvel enregistrement dans le module Products.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Products.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
    async create(payload, organizationContext, executor) {
      const { organizationId, tenantId } = getTenantContext(organizationContext);
      const input = validate(productSchema, payload);
      input.sku = normalizeSku(input.sku);
      validateSku(input.sku);

      if (!input.manufacturerId && input.manufacturerName) {
        const manufacturer = await this.createManufacturer({ name: input.manufacturerName }, organizationContext, executor);
        input.manufacturerId = manufacturer.id;
      }

      const existing = await productsRepository.findBySku(input.sku, organizationId, executor);

      if (existing) {
        throw createError("SKU deja utilise", 409);
      }

      const userId = organizationContext?.sub ?? organizationContext?.id ?? organizationContext?.userId ?? null;
      const created = await productsRepository.create({
        ...input,
        organizationId,
        tenantId,
        createdBy: userId,
        updatedBy: userId
      }, executor);

      return normalizeProduct(created);
    },

/**
 * Met à jour un enregistrement existant du module Products.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
/**
 * Met à jour un enregistrement existant du module Products.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
    async update(id, organizationId, payload, actor, executor) {
      const input = validate(productUpdateSchema, payload);
      const current = await productsRepository.findById(id, organizationId, executor);

      if (!current) {
        throw createError("Produit introuvable", 404);
      }

      if (input.sku !== undefined) {
        input.sku = normalizeSku(input.sku);
        validateSku(input.sku);
        const existing = await productsRepository.findBySku(input.sku, organizationId, executor);

        if (existing && Number(existing.id) !== Number(id)) {
          throw createError("SKU deja utilise", 409);
        }
      }

      if (!input.manufacturerId && input.manufacturerName) {
        const manufacturer = await this.createManufacturer({ name: input.manufacturerName }, actor, executor);
        input.manufacturerId = manufacturer.id;
      }

      const updaterId = actor?.sub ?? actor?.id ?? actor?.userId ?? null;
      const updated = await productsRepository.update(id, organizationId, {
        ...input,
        organizationId,
        tenantId: actor?.tenantId ?? actor?.tenant_id,
        updatedBy: updaterId
      }, executor);

      return normalizeProduct(updated);
    },

/**
 * Supprime ou marque comme supprimé un enregistrement du module Products.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
/**
 * Supprime ou marque comme supprimé un enregistrement du module Products.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
    async remove(id, organizationId, executor) {
      const current = await productsRepository.findById(id, organizationId, executor);

      if (!current) {
        throw createError("Produit introuvable", 404);
      }

      await productsRepository.remove(id, organizationId, executor);
      return { deleted: true };
    }
  };
}

module.exports = buildProductsService;
