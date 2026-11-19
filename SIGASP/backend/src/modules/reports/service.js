/**
 * Service layer for reports.
 *
 * Implémente la logique métier, les validations cross-entité, et les règles
 * d’intégrité. Le service orchestre les appels vers le repository et
 * transforme les payloads selon les besoins métier.
 */

function buildReportsService({ reportsRepository }) {
  return {
    async generateReport(organizationId, reportType, filters = {}) {
      switch (reportType) {
        case "inventory":
          return {
            type: "inventory",
            title: "Rapport d'inventaire",
            description: "État des stocks par produit et entrepôt",
            data: await reportsRepository.getInventoryReport(organizationId, filters),
            generatedAt: new Date().toISOString()
          };

        case "purchases":
          return {
            type: "purchases",
            title: "Rapport des achats",
            description: "Suivi des commandes et fournisseurs",
            data: await reportsRepository.getPurchasesReport(organizationId, filters),
            generatedAt: new Date().toISOString()
          };

        case "financial":
          return {
            type: "financial",
            title: "Rapport financier",
            description: "Analyse budgétaire et dépenses",
            data: await reportsRepository.getFinancialReport(organizationId, filters),
            generatedAt: new Date().toISOString()
          };

        case "projects":
          return {
            type: "projects",
            title: "Rapport de projets",
            description: "Avancement et performance des projets",
            data: await reportsRepository.getProjectsReport(organizationId, filters),
            generatedAt: new Date().toISOString()
          };

        case "suppliers":
          return {
            type: "suppliers",
            title: "Rapport fournisseurs",
            description: "Performance et fiabilité des fournisseurs",
            data: await reportsRepository.getSuppliersReport(organizationId, filters),
            generatedAt: new Date().toISOString()
          };

        case "sales":
          return {
            type: "sales",
            title: "Rapport des paiements",
            description: "Analyse des paiements reçus par période",
            data: await reportsRepository.getSalesReport(organizationId, filters),
            generatedAt: new Date().toISOString()
          };

        default:
          throw new Error(`Type de rapport non supporté: ${reportType}`);
      }
    },

/**
 * Liste les enregistrements du module Reports.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Reports.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    async listReports(organizationId, filters = {}) {
      // Liste des rapports disponibles avec métadonnées
      const availableReports = [
        {
          id: "inventory",
          name: "Rapport d'inventaire",
          description: "État des stocks par produit et entrepôt",
          category: "inventory",
          requiresFilters: false
        },
        {
          id: "sales",
          name: "Rapport des paiements",
          description: "Analyse des paiements par période",
          category: "financial",
          requiresFilters: false
        },
        {
          id: "purchases",
          name: "Rapport des achats",
          description: "Suivi des commandes et fournisseurs",
          category: "purchases",
          requiresFilters: false
        },
        {
          id: "financial",
          name: "Rapport financier",
          description: "Analyse budgétaire et dépenses",
          category: "financial",
          requiresFilters: false
        },
        {
          id: "projects",
          name: "Rapport de projets",
          description: "Avancement et performance des projets",
          category: "projects",
          requiresFilters: false
        },
        {
          id: "suppliers",
          name: "Rapport fournisseurs",
          description: "Performance et fiabilité des fournisseurs",
          category: "suppliers",
          requiresFilters: false
        }
      ];

      return {
        reports: availableReports,
        pagination: {
          page: 1,
          limit: availableReports.length,
          total: availableReports.length,
          pages: 1
        }
      };
    }
  };
}

module.exports = buildReportsService;