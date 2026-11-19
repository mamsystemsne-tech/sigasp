/**
 * Module utilitaire partagé : schemas.js.
 *
 * Fournit des schémas Zod partagés pour les rôles, statuts et autres
 * valeurs métier validées globalement dans le backend.
 */

const { z } = require("zod");

const roleSchema = z.enum([
  "SUPER_ADMIN",
  "ORG_ADMIN",
  "PROCUREMENT",
  "FINANCE",
  "PHARMACY",
  "WAREHOUSE",
  "AUDITOR",
  "VIEWER",
  "ADMIN",
  "MANAGER",
  "AGENT"
]);
const paymentMethodSchema = z.enum(["CASH", "BANK_TRANSFER", "MOBILE_MONEY", "CHEQUE"]);
const paymentStatusSchema = z.enum(["PENDING", "COMPLETED", "CANCELLED"]);
const purchaseStatusSchema = z.enum(["PENDING", "RECEIVED", "PARTIALLY_RECEIVED", "CANCELLED"]);
const stockOperationSchema = z.enum(["IN", "OUT"]);

module.exports = {
  paymentMethodSchema,
  paymentStatusSchema,
  purchaseStatusSchema,
  roleSchema,
  stockOperationSchema,
  z
};
