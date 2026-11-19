/**
 * Module utilitaire partagé : validation.js.
 *
 * Fournit une couche de validation Zod centralisée qui convertit les
 * erreurs de schéma en erreurs applicatives compréhensibles.
 */

const { ZodError } = require("zod");
const { createError } = require("./errors");

/**
 * Valide un payload avec un schéma Zod.
 *
 * Convertit les erreurs Zod en erreurs applicatives standardisées.
 *
 * @param {ZodSchema} schema Schéma Zod de validation.
 * @param {any} payload Données à valider.
 * @returns {any} Données validées.
 */
function validate(schema, payload) {
  try {
    return schema.parse(payload);
  } catch (error) {
    if (error instanceof ZodError) {
      throw createError("Validation invalide", 400, error.flatten());
    }

    throw error;
  }
}

module.exports = {
  validate
};
