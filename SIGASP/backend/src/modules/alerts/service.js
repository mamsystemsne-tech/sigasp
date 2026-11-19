/**
 * Service layer for alerts.
 *
 * Implémente la logique métier, les validations cross-entité, et les règles
 * d’intégrité. Le service orchestre les appels vers le repository et
 * transforme les payloads selon les besoins métier.
 */

const { z } = require("../../common/schemas");
const { createError } = require("../../common/errors");
const { validate } = require("../../common/validation");

const alertSchema = z.object({
  type: z.enum([
    "STOCK_LOW", "STOCK_HIGH", "EXPIRING_PRODUCT", "PAYMENT_DUE", "BUDGET_EXCEEDED",
    "SUPPLIER_RATING", "PURCHASE_DELAY", "QUALITY_ISSUE", "SYSTEM_MAINTENANCE"
  ]),
  title: z.string().min(1).max(255),
  message: z.string().min(1),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]).default("MEDIUM"),
  status: z.enum(["ACTIVE", "ACKNOWLEDGED", "RESOLVED", "DISMISSED"]).default("ACTIVE"),
  relatedEntityId: z.coerce.number().int().positive().optional(),
  relatedEntityType: z.string().optional(),
  metadata: z.record(z.any()).default({})
});

const alertUpdateSchema = z.object({
  status: z.enum(["ACTIVE", "ACKNOWLEDGED", "RESOLVED", "DISMISSED"])
});

function buildAlertsService({ alertsRepository }) {
  return {
/**
 * Liste les enregistrements du module Alerts.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Alerts.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    list(organizationId, filters = {}) {
      return alertsRepository.list(organizationId, filters);
    },

/**
 * Retourne un enregistrement du module Alerts par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Alerts par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
    async getById(id, organizationId) {
      const alert = await alertsRepository.findById(id, organizationId);

      if (!alert) {
        throw createError("Alerte introuvable", 404);
      }

      return alert;
    },

/**
 * Crée un nouvel enregistrement dans le module Alerts.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Alerts.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
    async create(payload, organizationId, executor) {
      const input = validate(alertSchema, payload);
      return alertsRepository.create({ ...input, organizationId }, executor);
    },

/**
 * Met à jour un enregistrement existant du module Alerts.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
/**
 * Met à jour un enregistrement existant du module Alerts.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
    async update(id, organizationId, payload, executor) {
      const input = validate(alertUpdateSchema, payload);
      const current = await alertsRepository.findById(id, organizationId, executor);

      if (!current) {
        throw createError("Alerte introuvable", 404);
      }

      return alertsRepository.update(id, organizationId, input, executor);
    },

    async acknowledge(id, organizationId, userId, executor) {
      const current = await alertsRepository.findById(id, organizationId, executor);

      if (!current) {
        throw createError("Alerte introuvable", 404);
      }

      return alertsRepository.acknowledge(id, organizationId, userId, executor);
    },

/**
 * Supprime ou marque comme supprimé un enregistrement du module Alerts.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
/**
 * Supprime ou marque comme supprimé un enregistrement du module Alerts.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
    async remove(id, organizationId, executor) {
      const current = await alertsRepository.findById(id, organizationId, executor);

      if (!current) {
        throw createError("Alerte introuvable", 404);
      }

      await alertsRepository.remove(id, organizationId, executor);
      return { deleted: true };
    },

    // Méthodes métier pour les règles d'alertes
/**
 * Crée un nouvel enregistrement dans le module Alerts.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
    async createStockAlert(organizationId, productId, productName, currentStock, threshold, type, executor) {
      const title = type === "STOCK_LOW" ? "Stock faible" : "Stock élevé";
      const message = `Le produit "${productName}" a un stock ${type === "STOCK_LOW" ? "faible" : "élevé"}: ${currentStock} unités (seuil: ${threshold})`;

      return this.create({
        type,
        title,
        message,
        priority: type === "STOCK_LOW" ? "HIGH" : "MEDIUM",
        relatedEntityId: productId,
        relatedEntityType: "product",
        metadata: { currentStock, threshold }
      }, organizationId, executor);
    },

/**
 * Crée un nouvel enregistrement dans le module Alerts.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Alerts.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
    async createPaymentAlert(organizationId, purchaseId, supplierName, amount, dueDate, executor) {
      const title = "Paiement en retard";
      const message = `Paiement de ${amount}€ dû pour ${supplierName} depuis le ${dueDate}`;

      return this.create({
        type: "PAYMENT_DUE",
        title,
        message,
        priority: "CRITICAL",
        relatedEntityId: purchaseId,
        relatedEntityType: "purchase",
        metadata: { amount, dueDate, supplierName }
      }, organizationId, executor);
    },

    // Génération automatique d'alertes intelligentes
    async generateSmartAlerts(organizationId, fastify, executor) {
      const alerts = [];
      
      // 1. Alertes de rupture de stock imminente
      const lowStockAlerts = await this.detectLowStockAlerts(organizationId, fastify);
      alerts.push(...lowStockAlerts);
      
      // 2. Alertes de dépassement budgetaire
      const budgetAlerts = await this.detectBudgetAlerts(organizationId, fastify);
      alerts.push(...budgetAlerts);
      
      // 3. Alertes de retards fournisseurs
      const delayAlerts = await this.detectSupplierDelayAlerts(organizationId, fastify);
      alerts.push(...delayAlerts);

      // Nettoyer les doublons avant d'insérer
      if (alerts.length > 0) {
        await alertsRepository.clearDuplicateAlerts(organizationId, fastify);
        for (const alert of alerts) {
          await this.create(alert, organizationId, executor);
        }
      }

      return alerts;
    },

    async detectLowStockAlerts(organizationId, fastify) {
      const alerts = [];
      
      // Produits avec stock <= seuil minimum
      const lowStockProducts = await fastify.db.raw(`
        SELECT 
          p.id,
          p.name,
          p.stock_min,
          COALESCE(SUM(CASE WHEN se.operation = 'IN' THEN se.quantity ELSE -se.quantity END), 0) as current_stock
        FROM products p
        LEFT JOIN stock_entries se ON p.id = se.product_id
        WHERE p.organization_id = ?
        GROUP BY p.id, p.name, p.stock_min
        HAVING COALESCE(SUM(CASE WHEN se.operation = 'IN' THEN se.quantity ELSE -se.quantity END), 0) <= p.stock_min
      `, [organizationId]);

      for (const product of lowStockProducts.rows) {
        let priority = 'MEDIUM';
        if (product.current_stock <= 0) {
          priority = 'CRITICAL';
        } else if (product.current_stock <= product.stock_min * 0.5) {
          priority = 'HIGH';
        }

        alerts.push({
          type: 'STOCK_LOW',
          title: `Rupture imminente : ${product.name}`,
          message: `Stock actuel: ${product.current_stock}/${product.stock_min}. Seuil minimum atteint ou dépassé.`,
          priority,
          relatedEntityId: product.id,
          relatedEntityType: 'product',
          metadata: {
            current_stock: product.current_stock,
            min_stock: product.stock_min,
            product_name: product.name
          }
        });
      }

      return alerts;
    },

    async detectBudgetAlerts(organizationId, fastify) {
      const alerts = [];

      const budgets = await fastify.db('budgets')
        .where('organization_id', organizationId)
        .where('status', 'ACTIVE')
        .select(
          'id',
          'name',
          'total_amount',
          'spent_amount'
        );

      for (const budget of budgets) {
        const spendPercent = (budget.spent_amount / budget.total_amount) * 100;
        
        if (spendPercent >= 100) {
          alerts.push({
            type: 'BUDGET_EXCEEDED',
            title: `Budget dépassé : ${budget.name}`,
            message: `Dépense: ${budget.spent_amount}€ / Limite: ${budget.total_amount}€ (${Math.round(spendPercent)}%)`,
            priority: 'CRITICAL',
            relatedEntityId: budget.id,
            relatedEntityType: 'budget',
            metadata: {
              budget_name: budget.name,
              total_amount: budget.total_amount,
              spent_amount: budget.spent_amount,
              spend_percent: Math.round(spendPercent)
            }
          });
        } else if (spendPercent >= 85) {
          alerts.push({
            type: 'BUDGET_EXCEEDED',
            title: `Budget critique : ${budget.name}`,
            message: `Dépense: ${budget.spent_amount}€ / Limite: ${budget.total_amount}€ (${Math.round(spendPercent)}%)`,
            priority: 'HIGH',
            relatedEntityId: budget.id,
            relatedEntityType: 'budget',
            metadata: {
              budget_name: budget.name,
              total_amount: budget.total_amount,
              spent_amount: budget.spent_amount,
              spend_percent: Math.round(spendPercent)
            }
          });
        }
      }

      return alerts;
    },

    async detectSupplierDelayAlerts(organizationId, fastify) {
      const alerts = [];

      // Achats en retard (expected_date passée et status != RECEIVED)
      const delayedPurchases = await fastify.db.raw(`
        SELECT 
          p.id,
          p.reference,
          p.expected_date,
          p.total_amount,
          s.name as supplier_name,
          EXTRACT(DAY FROM now() - p.expected_date) as days_late
        FROM purchases p
        JOIN suppliers s ON p.supplier_id = s.id
        WHERE p.organization_id = ? 
          AND p.status IN ('PENDING', 'PARTIALLY_RECEIVED')
          AND p.expected_date < now()
      `, [organizationId]);

      for (const purchase of delayedPurchases.rows) {
        let priority = 'MEDIUM';
        if (purchase.days_late > 14) {
          priority = 'CRITICAL';
        } else if (purchase.days_late > 7) {
          priority = 'HIGH';
        }

        alerts.push({
          type: 'PURCHASE_DELAY',
          title: `Retard fournisseur : ${purchase.supplier_name}`,
          message: `Commande ${purchase.reference} en retard de ${Math.round(purchase.days_late)} jours. Date attendue: ${purchase.expected_date}`,
          priority,
          relatedEntityId: purchase.id,
          relatedEntityType: 'purchase',
          metadata: {
            purchase_reference: purchase.reference,
            supplier_name: purchase.supplier_name,
            expected_date: purchase.expected_date,
            days_late: Math.round(purchase.days_late),
            total_amount: purchase.total_amount
          }
        });
      }

      return alerts;
    }
  };
}

module.exports = buildAlertsService;