/**
 * Routes module for data-export.
 *
 * Expose les endpoints REST et applique l'authentification, la validation
 * et les permissions. Ce fichier doit rester léger : il délègue la logique
 * métier au service et la persistence au repository.
 */

const buildReportsRepository = require("../reports/repository");
const buildReportsService = require("../reports/service");
const { reportQuerySchema, reportsTypeParamSchema } = require("../../common/httpSchemas");
const { createError } = require("../../common/errors");

function csvEscape(value) {
  if (value === null || value === undefined) {
    return "";
  }

  const text = String(value);
  const escaped = text.replace(/"/g, '""');
  if (/[,"\n\r]/.test(escaped)) {
    return `"${escaped}"`;
  }

  return escaped;
}

function buildCsv(rows, headers) {
  const headerLine = headers.map(({ label }) => csvEscape(label)).join(",");
  const dataLines = rows.map((row) =>
    headers
      .map(({ key }) => csvEscape(row[key]))
      .join(",")
  );

  return [`\uFEFF${headerLine}`, ...dataLines].join("\n");
}

function getReportHeaders(type) {
  switch (type) {
    case "inventory":
      return [
        { key: "productName", label: "Produit" },
        { key: "sku", label: "SKU" },
        { key: "unit", label: "Unité" },
        { key: "warehouseName", label: "Entrepôt" },
        { key: "quantity", label: "Quantité" },
        { key: "minStockLevel", label: "Stock min" },
        { key: "maxStockLevel", label: "Stock max" },
        { key: "stockStatus", label: "Statut stock" }
      ];
    case "purchases":
      return [
        { key: "reference", label: "Référence" },
        { key: "supplierName", label: "Fournisseur" },
        { key: "status", label: "Statut" },
        { key: "totalAmount", label: "Montant total" },
        { key: "createdAt", label: "Date création" },
        { key: "expectedDeliveryDate", label: "Date livraison" },
        { key: "projectName", label: "Projet" },
        { key: "itemCount", label: "Lignes" },
        { key: "calculatedTotal", label: "Total calculé" }
      ];
    case "financial":
      return [
        { key: "projectName", label: "Projet" },
        { key: "budgetName", label: "Budget" },
        { key: "allocatedAmount", label: "Alloué" },
        { key: "spentAmount", label: "Dépensé" },
        { key: "remainingAmount", label: "Restant" }
      ];
    case "projects":
      return [
        { key: "name", label: "Projet" },
        { key: "status", label: "Statut" },
        { key: "startDate", label: "Date début" },
        { key: "endDate", label: "Date fin" },
        { key: "progressPercentage", label: "Progression (%)" },
        { key: "totalBudget", label: "Budget total" },
        { key: "spentAmount", label: "Dépensé" },
        { key: "purchaseCount", label: "Nombre commandes" }
      ];
    case "suppliers":
      return [
        { key: "name", label: "Fournisseur" },
        { key: "email", label: "Email" },
        { key: "phone", label: "Téléphone" },
        { key: "rating", label: "Note" },
        { key: "totalPurchases", label: "Total commandes" },
        { key: "completedPurchases", label: "Commandes terminées" },
        { key: "cancelledPurchases", label: "Commandes annulées" },
        { key: "avgOrderValue", label: "Valeur moyenne" },
        { key: "totalSpent", label: "Total dépensé" }
      ];
    case "sales":
      return [
        { key: "paymentDate", label: "Date paiement" },
        { key: "amount", label: "Montant" },
        { key: "method", label: "Méthode" },
        { key: "supplierName", label: "Fournisseur" },
        { key: "purchaseReference", label: "Référence commande" }
      ];
    default:
      return [];
  }
}

async function dataExportRoutes(fastify, options) {
  const reportsRepository = buildReportsRepository(fastify.db);
  const reportsService = buildReportsService({ reportsRepository });

  fastify.get("/", {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission("data-export:read")],
    schema: { querystring: reportQuerySchema }
  }, async (request, reply) => {
    return reportsService.listReports(request.user.organizationId);
  });

  fastify.get("/reports/:type/export", {
    preHandler: [fastify.authenticate, fastify.auth.requirePermission("data-export:read")],
    schema: { params: reportsTypeParamSchema, querystring: reportQuerySchema }
  }, async (request, reply) => {
    const { type } = request.params;
    const filters = {
      warehouseId: request.query.warehouseId,
      productId: request.query.productId,
      supplierId: request.query.supplierId,
      projectId: request.query.projectId,
      status: request.query.status,
      startDate: request.query.startDate,
      endDate: request.query.endDate,
      method: request.query.method,
      minRating: request.query.minRating
    };

    const format = request.query.format || "csv";
    if (!["csv", "excel"].includes(format)) {
      throw createError("Format d'export non supporté", 400);
    }

    const report = await reportsService.generateReport(request.user.organizationId, type, filters);
    const headers = getReportHeaders(report.type);
    const csv = buildCsv(report.data, headers);
    const filename = `sigasp-${report.type}-export-${new Date().toISOString().slice(0, 10)}.csv`;

    reply.header("Content-Type", "text/csv; charset=utf-8");
    reply.header("Content-Disposition", `attachment; filename="${filename}"`);
    return reply.send(csv);
  });
}

module.exports = dataExportRoutes;
