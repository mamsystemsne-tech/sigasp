/**
 * Service layer for payments.
 *
 * Implémente la logique métier, les validations cross-entité, et les règles
 * d’intégrité. Le service orchestre les appels vers le repository et
 * transforme les payloads selon les besoins métier.
 */

const { paymentMethodSchema, paymentStatusSchema, z } = require("../../common/schemas");
const { createError } = require("../../common/errors");
const { getTenantContext } = require("../../common/tenant");
const { validate } = require("../../common/validation");

const paymentSchema = z.object({
  reference: z.string().min(8).optional().nullable(),
  purchaseId: z.coerce.number().int().positive(),
  amount: z.coerce.number().positive(),
  method: paymentMethodSchema,
  status: paymentStatusSchema.optional().default("COMPLETED"),
  paidAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date de paiement invalide (format AAAA-MM-JJ requis)"),
  notes: z.string().optional().nullable()
});

const paymentUpdateSchema = paymentSchema.partial().omit({ purchaseId: true, reference: true });

function buildPaymentsService({ paymentsRepository, purchasesRepository }) {
  /**
   * Génère une référence de paiement unique au format PAY-XXXX-XXXX
   * où X est un chiffre aléatoire (0-9).
   */
  function generatePaymentReference() {
    const randomDigits = () => Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    return `PAY-${randomDigits()}-${randomDigits()}`;
  }

  function normalizeReference(reference) {
    return String(reference || "").trim().toUpperCase();
  }

  function validatePaymentReference(reference) {
    if (!/^PAY-[0-9]{4}-[0-9]{4}$/.test(reference)) {
      throw createError("La reference de paiement doit suivre le format PAY-AAAA-0000", 400);
    }
  }

  return {
/**
 * Liste les enregistrements du module Payments.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Payments.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    list(organizationId, executor) {
      return paymentsRepository.list(organizationId, executor);
    },

/**
 * Retourne un enregistrement du module Payments par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Payments par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
    async getById(id, organizationId, executor) {
      const payment = await paymentsRepository.findById(id, organizationId, executor);

      if (!payment) {
        throw createError("Paiement introuvable", 404);
      }

      return payment;
    },

/**
 * Crée un nouvel enregistrement dans le module Payments.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Payments.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
    async create(payload, userId, organizationContext, executor) {
      const { organizationId, tenantId } = getTenantContext(organizationContext);
      const input = validate(paymentSchema, payload);
      // Auto-generate reference if not provided
      if (!input.reference) {
        input.reference = generatePaymentReference();
      } else {
        input.reference = normalizeReference(input.reference);
        validatePaymentReference(input.reference);
      }
      const purchase = await purchasesRepository.findById(input.purchaseId, organizationId, executor);

      if (!purchase) {
        throw createError("Commande d'achat introuvable", 404);
      }

      const alreadyPaid = await paymentsRepository.totalPaidForPurchase(
        input.purchaseId,
        organizationId,
        executor
      );
      if (alreadyPaid + input.amount > Number(purchase.totalAmount)) {
        throw createError("Le paiement depasse le montant de la commande", 400);
      }

      return paymentsRepository.create(
        {
          ...input,
          createdBy: userId,
          organizationId,
          tenantId
        },
        executor
      );
    },

/**
 * Met à jour un enregistrement existant du module Payments.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
/**
 * Met à jour un enregistrement existant du module Payments.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
    async update(id, organizationId, payload, executor) {
      const input = validate(paymentUpdateSchema, payload);
      const payment = await paymentsRepository.findById(id, organizationId, executor);

      if (!payment) {
        throw createError("Paiement introuvable", 404);
      }

      return paymentsRepository.update(id, organizationId, input, executor);
    },

/**
 * Supprime ou marque comme supprimé un enregistrement du module Payments.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
/**
 * Supprime ou marque comme supprimé un enregistrement du module Payments.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
    async remove(id, organizationId, executor) {
      const payment = await paymentsRepository.findById(id, organizationId, executor);

      if (!payment) {
        throw createError("Paiement introuvable", 404);
      }

      await paymentsRepository.remove(id, organizationId, executor);
      return { deleted: true };
    }
  };
}

module.exports = buildPaymentsService;
