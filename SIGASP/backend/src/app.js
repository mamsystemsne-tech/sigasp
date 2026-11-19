/**
 * Application bootstrap.
 *
 * Configure le serveur Fastify, les plugins, les routes et les points de
 * santé exposés par l'API backend. Ce fichier orchestre l'ordre d'enregistrement
 * des plugins d'infrastructure puis des domaines métier.
 */

const path = require("path");
const os = require("os");
const fastify = require("fastify");
const cors = require("@fastify/cors");
const fastifyStatic = require("@fastify/static");
const { env } = require("./config/env");
const { registerErrorHandler } = require("./common/errors");
const { version: appVersion } = require("../package.json");
const authRoutes = require("./modules/auth/routes");
const dashboardRoutes = require("./modules/dashboard/routes");
const organizationRoutes = require("./modules/organizations/routes");
const paymentRoutes = require("./modules/payments/routes");
const financeRoutes = require("./modules/finance/routes");
const productRoutes = require("./modules/products/routes");
const projectRoutes = require("./modules/projects/routes");
const purchaseRoutes = require("./modules/purchases/routes");
const purchaseRequestsRoutes = require("./modules/purchase-requests/routes");
const receivingsRoutes = require("./modules/receivings/routes");
const quoteAnalysisRoutes = require("./modules/quote-analysis/routes");
const stockRoutes = require("./modules/stock/routes");
const supplierRoutes = require("./modules/suppliers/routes");
const securityRoutes = require("./modules/security/routes");
const subscriptionsRoutes = require("./modules/subscriptions/routes");
const alertsRoutes = require("./modules/alerts/routes");
const documentsRoutes = require("./modules/documents/routes");
const budgetsRoutes = require("./modules/budgets/routes");
const warehouseRoutes = require("./modules/warehouses/routes");
const warehouseTransfersRoutes = require("./modules/warehouse-transfers/routes");
const stockDisposalRoutes = require("./modules/stock-disposal/routes");
const internalTransfersRoutes = require("./modules/internal-transfers/routes");
const auditRoutes = require("./modules/audit/routes");
const auditLogsRoutes = require("./modules/audit-logs/routes");
const reportsRoutes = require("./modules/reports/routes");
const apiKeysRoutes = require("./modules/api-keys/routes");
const webhooksRoutes = require("./modules/webhooks/routes");
const integrationsRoutes = require("./modules/integrations/routes");
const searchRoutes = require("./modules/search/routes");
const dataExportRoutes = require("./modules/data-export/routes");
const syncRoutes = require("./modules/sync/routes");
const workflowRoutes = require("./modules/workflow/workflow.routes");
const programRoutes = require("./modules/programs/routes");
const donorRoutes = require("./modules/donors/routes");
const programActivitiesRoutes = require("./modules/program-activities/routes");
const grantsRoutes = require("./modules/grants/routes");
const salesRoutes = require("./modules/sales/routes");
const cashRoutes = require("./modules/cash/routes");
const invoicingRoutes = require("./modules/invoicing/routes");
const accountingRoutes = require("./modules/accounting/routes");
const rulesRoutes = require("./modules/rules/routes");
const inventoryRoutes = require("./modules/inventory/routes");
const pharmacyRoutes = require("./modules/pharmacy/routes");
const procurementRoutes = require("./modules/procurement/routes");
const supplyChainRoutes = require("./modules/supply-chain/routes");
const notificationsRoutes = require("./modules/notifications/routes");
const usersRoutes = require("./modules/users/routes");
const complianceRoutes = require("./modules/compliance/routes");
const analyticsRoutes = require("./modules/analytics/routes");
const authPlugin = require("./plugins/auth");
const dbPlugin = require("./plugins/db");
const auditPlugin = require("./plugins/audit");
const diPlugin = require("./plugins/di");
const observabilityPlugin = require("./plugins/observability");
const securityPlugin = require("./plugins/security");

const platformAdminRoles = new Set(["SUPER_ADMIN", "ADMIN"]);

/**
 * Construit l'instance Fastify de l'application.
 *
 * Enregistre les plugins transverses, le support des fichiers statiques,
 * les endpoints de santé et toutes les routes métier sous le préfixe API.
 *
 * @returns {FastifyInstance} Application Fastify configurée.
 */
function buildApp() {
  const app = fastify({ logger: true });

  // Plugins d'infrastructure : base de données, injection de dépendances,
  // audit, observabilité, sécurité et authentification.
  app.register(cors, {
    origin: env.nodeEnv === "production" ? [env.frontendUrl] : true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With", "Accept"],
    credentials: true
  });

  app.register(dbPlugin);
  app.register(diPlugin);
  app.register(auditPlugin);
  app.register(observabilityPlugin);
  app.register(securityPlugin);
  app.register(authPlugin);
  app.register(fastifyStatic, {
    root: path.join(__dirname, "..", "public"),
    prefix: "/"
  });

  // Endpoints de santé exposés par le backend.
  app.get("/health", async (request, reply) => {
    const start = process.hrtime.bigint();
    const metadata = {
      app: env.appName,
      version: appVersion,
      environment: env.nodeEnv,
      host: env.host,
      port: env.port,
      uptimeSeconds: Math.round(process.uptime()),
      nodeVersion: process.version,
      platform: process.platform,
      arch: process.arch,
      cpus: os.cpus().length,
      totalMemoryMb: Math.round(os.totalmem() / 1024 / 1024),
      freeMemoryMb: Math.round(os.freemem() / 1024 / 1024)
    };

    try {
      await app.db.raw("select 1 as ok");
      const end = process.hrtime.bigint();
      const responseTimeMs = Number(end - start) / 1_000_000;

      return {
        status: "ok",
        database: "up",
        responseTimeMs: Number(responseTimeMs.toFixed(3)),
        ...metadata
      };
    } catch (error) {
      request.log.error(error);
      const end = process.hrtime.bigint();
      const responseTimeMs = Number(end - start) / 1_000_000;

      return reply.code(503).send({
        status: "degraded",
        database: "down",
        responseTimeMs: Number(responseTimeMs.toFixed(3)),
        ...metadata,
        error: "Échec de la connexion à la base de données"
      });
    }
  });

  // Endpoint sécurisé exposant des indicateurs métier simples.
  // Accessible uniquement aux utilisateurs ayant la permission `reports:read`.
  app.get("/status", {
    preHandler: [
      async (request, reply) => app.authenticate(request, reply),
      async (request) => app.auth.requirePermission("reports:read")(request)
    ]
  }, async (request) => {
    const organizationId = request.user?.organizationId ?? request.user?.organization_id;
    const isPlatformAdmin = platformAdminRoles.has(request.user.role);
    const countByOrganization = async (table) => {
      const query = app.db(table).count("* as count");
      if (organizationId !== undefined && organizationId !== null && !isPlatformAdmin) {
        query.where({ organization_id: organizationId });
      }
      const [{ count }] = await query;
      return Number(count || 0);
    };

    const totalUsers = await countByOrganization("users");
    const totalProducts = await countByOrganization("products");
    const totalSuppliers = await countByOrganization("suppliers");
    const totalPurchases = await countByOrganization("purchases");
    const totalPayments = await countByOrganization("payments");
    const totalPurchaseRequests = await countByOrganization("purchase_requests");
    const totalSubscriptions = await countByOrganization("subscriptions");
    const totalAlerts = await countByOrganization("alerts");
    const totalDocuments = await countByOrganization("documents");
    const totalOrganizations = isPlatformAdmin
      ? Number((await app.db("organizations").count("* as count"))[0]?.count || 0)
      : 1;

    return {
      status: "online",
      totals: {
        totalUsers: Number(totalUsers || 0),
        totalProducts: Number(totalProducts || 0),
        totalSuppliers: Number(totalSuppliers || 0),
        totalPurchases: Number(totalPurchases || 0),
        totalPayments: Number(totalPayments || 0),
        totalOrganizations: Number(totalOrganizations || 0),
        totalPurchaseRequests: Number(totalPurchaseRequests || 0),
        totalSubscriptions: Number(totalSubscriptions || 0),
        totalAlerts: Number(totalAlerts || 0),
        totalDocuments: Number(totalDocuments || 0)
      }
    };
  });

  app.register(authRoutes, { prefix: "/api/auth" });
  app.register(organizationRoutes, { prefix: "/api/organizations" });
  app.register(dashboardRoutes, { prefix: "/api/dashboard" });
  app.register(paymentRoutes, { prefix: "/api/payments" });
  app.register(financeRoutes, { prefix: "/api/finance" });
  app.register(purchaseRoutes, { prefix: "/api/purchases" });
  app.register(projectRoutes, { prefix: "/api/projects" });
  app.register(productRoutes, { prefix: "/api/products" });
  app.register(stockRoutes, { prefix: "/api/stock" });
  app.register(supplierRoutes, { prefix: "/api/suppliers" });
  app.register(purchaseRequestsRoutes, { prefix: "/api/purchase-requests" });
  app.register(receivingsRoutes, { prefix: "/api/receivings" });
  app.register(quoteAnalysisRoutes, { prefix: "/api/quotes" });
  app.register(subscriptionsRoutes, { prefix: "/api/subscriptions" });
  app.register(alertsRoutes, { prefix: "/api/alerts" });
  app.register(documentsRoutes, { prefix: "/api/documents" });
  app.register(budgetsRoutes, { prefix: "/api/budgets" });
  app.register(warehouseRoutes, { prefix: "/api/warehouses" });
  app.register(warehouseTransfersRoutes, { prefix: "/api/warehouse-transfers" });
  app.register(stockDisposalRoutes, { prefix: "/api/stock-disposal" });
  app.register(internalTransfersRoutes, { prefix: "/api/internal-transfers" });
  app.register(workflowRoutes, { prefix: "/api/workflows" });
  app.register(programRoutes, { prefix: "/api/programs" });
  app.register(donorRoutes, { prefix: "/api/donors" });
  app.register(programActivitiesRoutes, { prefix: "/api/program-activities" });
  app.register(grantsRoutes, { prefix: "/api/grants" });
  app.register(salesRoutes, { prefix: "/api/sales" });
  app.register(cashRoutes, { prefix: "/api/cash" });
  app.register(invoicingRoutes, { prefix: "/api/invoicing" });
  app.register(accountingRoutes, { prefix: "/api/accounting" });
  app.register(rulesRoutes, { prefix: "/api/rules" });
  app.register(inventoryRoutes, { prefix: "/api/inventory" });
  app.register(pharmacyRoutes, { prefix: "/api/pharmacy" });
  app.register(procurementRoutes, { prefix: "/api/procurement" });
  app.register(supplyChainRoutes, { prefix: "/api/supply-chain" });
  app.register(notificationsRoutes, { prefix: "/api/notifications" });
  app.register(usersRoutes, { prefix: "/api/users" });
  app.register(complianceRoutes, { prefix: "/api/compliance" });
  app.register(analyticsRoutes, { prefix: "/api/analytics" });
  app.register(auditRoutes, { prefix: "/api/audit" });
  app.register(auditLogsRoutes, { prefix: "/api/audit-logs" });
  app.register(reportsRoutes, { prefix: "/api/reports" });
  app.register(apiKeysRoutes, { prefix: "/api/api-keys" });
  app.register(webhooksRoutes, { prefix: "/api/webhooks" });
  app.register(integrationsRoutes, { prefix: "/api/integrations" });
  app.register(searchRoutes, { prefix: "/api/search" });
  app.register(dataExportRoutes, { prefix: "/api/data-export" });
  app.register(syncRoutes, { prefix: "/api/sync" });
  app.register(securityRoutes, { prefix: "/api/security" });

  // Gestionnaire d'erreurs global pour transformer les exceptions en réponses HTTP.
  registerErrorHandler(app);

  return app;
}

module.exports = buildApp();
