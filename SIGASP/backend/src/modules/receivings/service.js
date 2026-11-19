/**
 * Service layer for receivings.
 *
 * Implémente la logique métier, les validations cross-entité, et les règles
 * d’intégrité. Le service orchestre les appels vers le repository et
 * transforme les payloads selon les besoins métier.
 */

const { createError } = require("../../common/errors");

function buildReceivingsService({ receivingsRepository }) {
  return {
/**
 * Liste les enregistrements du module Receivings.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Receivings.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    listPending(organizationId, executor) {
      return receivingsRepository.listPending(organizationId, executor);
    },

/**
 * Retourne un enregistrement du module Receivings par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Receivings par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
    async getById(id, organizationId, executor) {
      const purchase = await receivingsRepository.findById(id, organizationId, executor);

      if (!purchase) {
        throw createError("Réception introuvable", 404);
      }

      return purchase;
    }
  };
}

module.exports = buildReceivingsService;
