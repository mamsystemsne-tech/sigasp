/**
 * Service layer for purchases.
 *
 * Implémente la logique métier, les validations cross-entité, et les règles
 * d’intégrité. Le service orchestre les appels vers le repository et
 * transforme les payloads selon les besoins métier.
 */

const { purchaseStatusSchema, z } = require("../../common/schemas");
const { createError } = require("../../common/errors");
const { getTenantContext } = require("../../common/tenant");
const { validate } = require("../../common/validation");
const { purchaseWorkflow } = require("../../common/workflowEngine");

const purchaseItemSchema = z.object({
  productId: z.coerce.number().int().positive(),
  quantity: z.coerce.number().int().positive(),
  unitPrice: z.coerce.number().nonnegative()
});

const purchaseSchema = z.object({
  reference: z.string().min(8),
  supplierId: z.coerce.number().int().positive(),
  expectedDate: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  items: z.array(purchaseItemSchema).min(1)
});

const purchaseUpdateSchema = z.object({
  expectedDate: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  status: purchaseStatusSchema.optional(),
  items: z.array(purchaseItemSchema).optional()
});

const receiveSchema = z.object({
  items: z
    .array(
      z.object({
        itemId: z.coerce.number().int().positive(),
        quantity: z.coerce.number().int().positive()
      })
    )
    .min(1)
});

function computeLineTotals(items) {
  return items.map((item) => ({
    ...item,
    lineTotal: Number(item.quantity) * Number(item.unitPrice)
  }));
}

function buildPurchasesService({
  purchasesRepository,
  suppliersRepository,
  productsRepository,
  stockRepository
}) {
  function normalizeReference(reference) {
    return String(reference || "").trim().toUpperCase();
  }

  function validatePurchaseReference(reference) {
    if (!/^PUR-[0-9]{4}-[0-9]{4}$/.test(reference)) {
      throw createError("La reference d'achat doit suivre le format PUR-AAAA-0000", 400);
    }
  }

  return {
/**
 * Liste les enregistrements du module Purchases.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Purchases.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    list(organizationId, executor) {
      return purchasesRepository.list(organizationId, executor);
    },

/**
 * Retourne un enregistrement du module Purchases par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Purchases par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
    async getById(id, organizationId, executor) {
      const purchase = await purchasesRepository.findById(id, organizationId, executor);

      if (!purchase) {
        throw createError("Commande d'achat introuvable", 404);
      }

      return purchase;
    },

/**
 * Crée un nouvel enregistrement dans le module Purchases.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Purchases.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
    async create(payload, userId, organizationContext, executor) {
      const { organizationId, tenantId } = getTenantContext(organizationContext);
      const input = validate(purchaseSchema, payload);
      input.reference = normalizeReference(input.reference);
      validatePurchaseReference(input.reference);
      const supplier = await suppliersRepository.findById(input.supplierId, organizationId, executor);

      if (!supplier) {
        throw createError("Fournisseur introuvable", 404);
      }

      for (const item of input.items) {
        const product = await productsRepository.findById(item.productId, organizationId, executor);

        if (!product) {
          throw createError(`Produit ${item.productId} introuvable`, 404);
        }
      }

      const items = computeLineTotals(input.items);
      const totalAmount = items.reduce((sum, item) => sum + item.lineTotal, 0);

      return purchasesRepository.create(
        {
          reference: input.reference,
          supplierId: input.supplierId,
          status: "PENDING",
          expectedDate: input.expectedDate || null,
          notes: input.notes || null,
          totalAmount,
          createdBy: userId,
          organizationId,
          tenantId,
          items
        },
        executor
      );
    },

/**
 * Met à jour un enregistrement existant du module Purchases.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
/**
 * Met à jour un enregistrement existant du module Purchases.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
    async update(id, organizationContext, payload, executor) {
      const { organizationId, tenantId } = getTenantContext(organizationContext);
      const input = validate(purchaseUpdateSchema, payload);
      const purchase = await purchasesRepository.findById(id, organizationId, executor);

      if (!purchase) {
        throw createError("Commande d'achat introuvable", 404);
      }

      if (purchase.status === "RECEIVED") {
        throw createError("Une commande recue ne peut plus etre modifiee", 400);
      }

      if (input.status) {
        purchaseWorkflow.assertTransition(purchase.status, input.status, { purchaseId: id });
      }

      let nextPurchase = purchase;

      if (input.items) {
        const items = computeLineTotals(input.items);
        const totalAmount = items.reduce((sum, item) => sum + item.lineTotal, 0);
        nextPurchase = await purchasesRepository.update(
          id,
          organizationId,
          {
            totalAmount,
            expectedDate: input.expectedDate,
            notes: input.notes,
            status: input.status
          },
          executor
        );
        nextPurchase = await purchasesRepository.replaceItems(id, organizationId, items, executor, tenantId);
      } else {
        nextPurchase = await purchasesRepository.update(
          id,
          organizationId,
          {
            expectedDate: input.expectedDate,
            notes: input.notes,
            status: input.status
          },
          executor
        );
      }

      return nextPurchase;
    },

    async receive(id, payload, userId, organizationContext, executor) {
      const { organizationId, tenantId } = getTenantContext(organizationContext);
      const input = validate(receiveSchema, payload);
      const purchase = await purchasesRepository.findById(id, organizationId, executor);

      if (!purchase) {
        throw createError("Commande d'achat introuvable", 404);
      }

      purchaseWorkflow.assertTransition(purchase.status, "PARTIALLY_RECEIVED", { purchaseId: id });

      const byItemId = new Map(purchase.items.map((item) => [Number(item.id), item]));

      for (const receivedItem of input.items) {
        const currentItem = byItemId.get(receivedItem.itemId);

        if (!currentItem) {
          throw createError(`Ligne ${receivedItem.itemId} introuvable`, 404);
        }

        const remaining = Number(currentItem.quantity) - Number(currentItem.receivedQuantity);
        if (receivedItem.quantity > remaining) {
          throw createError("La quantite recue depasse le reliquat", 400);
        }

        await executor("purchase_items")
          .where({ id: receivedItem.itemId, organization_id: organizationId })
          .update({
            received_quantity: Number(currentItem.receivedQuantity) + receivedItem.quantity,
            updated_at: executor.fn.now()
          });

        await stockRepository.create(
          {
            productId: currentItem.productId,
            operation: "IN",
            quantity: receivedItem.quantity,
            referenceCode: purchase.reference,
            reason: "Reception commande achat",
            createdBy: userId,
            organizationId,
            tenantId,
            metadata: { purchaseId: purchase.id, purchaseItemId: currentItem.id }
          },
          executor
        );
      }

      const refreshed = await purchasesRepository.findById(id, organizationId, executor);
      const allReceived = refreshed.items.every(
        (item) => Number(item.receivedQuantity) >= Number(item.quantity)
      );
      const nextStatus = allReceived ? "RECEIVED" : "PARTIALLY_RECEIVED";
      purchaseWorkflow.assertTransition(purchase.status, nextStatus, { purchaseId: id });

      return purchasesRepository.update(
        id,
        organizationId,
        {
          status: nextStatus
        },
        executor
      );
    },

/**
 * Supprime ou marque comme supprimé un enregistrement du module Purchases.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
/**
 * Supprime ou marque comme supprimé un enregistrement du module Purchases.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
    async remove(id, organizationId, executor) {
      const purchase = await purchasesRepository.findById(id, organizationId, executor);

      if (!purchase) {
        throw createError("Commande d'achat introuvable", 404);
      }

      if (purchase.status !== "PENDING") {
        throw createError("Seule une commande en attente peut etre supprimee", 400);
      }

      await purchasesRepository.remove(id, organizationId, executor);
      return { deleted: true };
    }
  };
}

module.exports = buildPurchasesService;
