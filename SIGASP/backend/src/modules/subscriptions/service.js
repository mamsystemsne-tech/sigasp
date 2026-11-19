/**
 * Service layer for subscriptions.
 *
 * Implémente la logique métier, les validations cross-entité, et les règles
 * d’intégrité. Le service orchestre les appels vers le repository et
 * transforme les payloads selon les besoins métier.
 */

const { z } = require("../../common/schemas");
const { createError } = require("../../common/errors");
const { validate } = require("../../common/validation");

const subscriptionSchema = z.object({
  plan: z.enum(["FREE", "BASIC", "PREMIUM", "ENTERPRISE"]),
  startDate: z.string(), // ISO date string
  endDate: z.string().optional(),
  status: z.enum(["ACTIVE", "TRIAL", "SUSPENDED", "CANCELLED", "EXPIRED"]).default("ACTIVE"),
  paymentMethod: z.enum(["CARD", "BANK_TRANSFER", "PAYPAL", "OTHER"]).optional(),
  monthlyPrice: z.coerce.number().min(0).optional(),
  features: z.record(z.any()).default({})
});

const subscriptionUpdateSchema = subscriptionSchema.partial();

function buildSubscriptionsService({ subscriptionsRepository }) {
  return {
/**
 * Liste les enregistrements du module Subscriptions.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Subscriptions.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    list(organizationId) {
      return subscriptionsRepository.list(organizationId);
    },

/**
 * Retourne un enregistrement du module Subscriptions par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Subscriptions par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
    async getById(id, organizationId) {
      const subscription = await subscriptionsRepository.findById(id, organizationId);

      if (!subscription) {
        throw createError("Abonnement introuvable", 404);
      }

      return subscription;
    },

/**
 * Retourne un enregistrement du module Subscriptions par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Subscriptions par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
    async getActive(organizationId) {
      return subscriptionsRepository.findActive(organizationId);
    },

/**
 * Crée un nouvel enregistrement dans le module Subscriptions.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Subscriptions.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
    async create(payload, organizationId, executor) {
      const input = validate(subscriptionSchema, payload);

      // Vérifier qu'il n'y a pas déjà un abonnement actif
      const activeSubscription = await subscriptionsRepository.findActive(organizationId, executor);
      if (activeSubscription) {
        throw createError("Un abonnement actif existe déjà pour cette organisation", 409);
      }

      return subscriptionsRepository.create({ ...input, organizationId }, executor);
    },

/**
 * Met à jour un enregistrement existant du module Subscriptions.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
/**
 * Met à jour un enregistrement existant du module Subscriptions.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
    async update(id, organizationId, payload, executor) {
      const input = validate(subscriptionUpdateSchema, payload);
      const current = await subscriptionsRepository.findById(id, organizationId, executor);

      if (!current) {
        throw createError("Abonnement introuvable", 404);
      }

      return subscriptionsRepository.update(id, organizationId, input, executor);
    },

/**
 * Supprime ou marque comme supprimé un enregistrement du module Subscriptions.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
/**
 * Supprime ou marque comme supprimé un enregistrement du module Subscriptions.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
    async remove(id, organizationId, executor) {
      const current = await subscriptionsRepository.findById(id, organizationId, executor);

      if (!current) {
        throw createError("Abonnement introuvable", 404);
      }

      await subscriptionsRepository.remove(id, organizationId, executor);
      return { deleted: true };
    }
  };
}

module.exports = buildSubscriptionsService;