import { AuditLogsPage } from "../pages/AuditLogsPage";
import { AlertsModulePage } from "../pages/AlertsModulePage";
import { BudgetsPage } from "../pages/BudgetsPage";
import { DashboardPage } from "../pages/DashboardPage";
import { DesignSystemShowcasePage } from "../pages/DesignSystemShowcasePage";
import { SDLModulePage } from "../pages/SDLModulePage";
import { DocumentsModulePage } from "../pages/DocumentsModulePage";
import {
  AccountingPage,
  AnalyticsPage,
  CashManagementPage,
  CompliancePage,
  CrmPage,
  DonorManagementPage,
  InvoicingPage,
  NotificationsPage,
  PharmacyPage,
  ProcurementWorkspacePage,
  ProgramManagementPage,
  SalesPage,
  SupplyChainPage,
  WorkflowEnginePage
} from "../pages/EnterpriseModulePages";
import FinancePage from "../pages/FinancePage";
import { InternalTransfersPage } from "../pages/InternalTransfersPage";
import { OfflineQueueDebugPage } from "../pages/OfflineQueueDebugPage";
import { OrganizationsPage } from "../pages/OrganizationsPage";
import { PaymentsPage } from "../pages/PaymentsPage";
import { ProductsPage } from "../pages/ProductsPage";
import { ProjectsPage } from "../pages/ProjectsPage";
import { PurchaseRequestsPage } from "../pages/PurchaseRequestsPage";
import { PurchasesPage } from "../pages/PurchasesPage";
import { QuoteAnalysisPage } from "../pages/QuoteAnalysisPage";
import { ReceivingsPage } from "../pages/ReceivingsPage";
import { ReportsPage } from "../pages/ReportsPage";
import { StockPage } from "../pages/StockPage";
import { SubscriptionsModulePage } from "../pages/SubscriptionsModulePage";
import { SuppliersPage } from "../pages/SuppliersPage";
import { UsersPage } from "../pages/UsersPage";
import { WarehouseTransfersPage } from "../pages/WarehouseTransfersPage";
import { WarehousesPage } from "../pages/WarehousesPage";

export const moduleRegistry = [
  {
    section: "Accueil",
    items: [
      { path: "/", label: "Tableau de bord", permission: "products:read", component: DashboardPage },
      { path: "/analytics", label: "Analytics", permission: "analytics:read", component: AnalyticsPage },
      { path: "/program-management", label: "Programmes", permission: "programs:read", component: ProgramManagementPage },
      { path: "/notifications", label: "Notifications", permission: "notifications:read", component: NotificationsPage }
    ]
  },
  {
    section: "Approvisionnements",
    items: [
      { path: "/procurement", label: "Workspace achats", permission: "purchases:read", component: ProcurementWorkspacePage },
      { path: "/purchase-requests", label: "Demandes d'achat", permission: "purchase-requests:read", component: PurchaseRequestsPage },
      { path: "/quotes", label: "RFQ et offres", permission: "quotes:read", component: QuoteAnalysisPage },
      { path: "/purchases", label: "Commandes", permission: "purchases:read", component: PurchasesPage },
      { path: "/receivings", label: "Réceptions", permission: "purchases:read", component: ReceivingsPage },
      { path: "/suppliers", label: "Fournisseurs", permission: "suppliers:read", component: SuppliersPage }
    ]
  },
  {
    section: "Stocks",
    items: [
      { path: "/supply-chain", label: "Supply Chain", permission: "supply-chain:read", component: SupplyChainPage },
      { path: "/stock", label: "Stock", permission: "stock:read", component: StockPage },
      { path: "/warehouses", label: "Entrepots", permission: "warehouses:read", component: WarehousesPage },
      { path: "/internal-transfers", label: "Transferts internes", permission: "internal-transfers:read", component: InternalTransfersPage },
      { path: "/warehouse-transfers", label: "Transferts entre entrepots", permission: "warehouse-transfers:read", component: WarehouseTransfersPage }
    ]
  },
  {
    section: "Pharmacie",
    items: [
      { path: "/pharmacy", label: "Pharmacie", permission: "pharmacy:read", component: PharmacyPage },
      { path: "/products", label: "Produits", permission: "products:read", component: ProductsPage },
      { path: "/alerts", label: "Alertes pharmacie", permission: "alerts:read", component: AlertsModulePage }
    ]
  },
  {
    section: "Finance",
    items: [
      { path: "/payments", label: "Paiements", permission: "payments:read", component: PaymentsPage },
      { path: "/finance", label: "Finance", permission: "finance:read", component: FinancePage },
      { path: "/cash-management", label: "Cash Management", permission: "cash:read", component: CashManagementPage },
      { path: "/invoicing", label: "Facturation", permission: "invoicing:read", component: InvoicingPage },
      { path: "/accounting", label: "Comptabilite", permission: "accounting:read", component: AccountingPage },
      { path: "/budgets", label: "Budgets", permission: "budgets:read", component: BudgetsPage }
    ]
  },
  {
    section: "Conformite",
    items: [
      { path: "/compliance", label: "Conformite", permission: "compliance:read", component: CompliancePage },
      { path: "/workflows", label: "Workflows", permission: "workflows:read", component: WorkflowEnginePage },
      { path: "/documents", label: "Documents", permission: "documents:read", component: DocumentsModulePage },
      { path: "/audit-logs", label: "Journaux d'audit", permission: "audit-logs:read", component: AuditLogsPage }
    ]
  },
  {
    section: "Relations",
    items: [
      { path: "/crm", label: "CRM", permission: "crm:read", component: CrmPage },
      { path: "/sales", label: "Sales", permission: "sales:read", component: SalesPage },
      { path: "/donors", label: "Bailleurs", permission: "donors:read", component: DonorManagementPage }
    ]
  },
  {
    section: "Reporting",
    items: [
      { path: "/reports", label: "Rapports", permission: "reports:read", component: ReportsPage },
      { path: "/sdl", routePath: "/sdl/*", label: "SDL Modules", permission: "products:read", component: SDLModulePage },
      { path: "/design-system", label: "SDL", permission: "products:read", component: DesignSystemShowcasePage }
    ]
  },
  {
    section: "Administration",
    items: [
      { path: "/organizations", label: "Organisations", permission: "organizations:read", component: OrganizationsPage },
      { path: "/subscriptions", label: "Abonnements", permission: "subscriptions:read", component: SubscriptionsModulePage },
      { path: "/projects", label: "Projets", permission: "projects:read", component: ProjectsPage },
      { path: "/settings/users", label: "Utilisateurs", permission: "auth:read", component: UsersPage },
      { path: "/settings/offline-debug", label: "Debug SQLite", permission: "sync:write", component: OfflineQueueDebugPage }
    ]
  }
];

export const routeModules = moduleRegistry.flatMap((section) => section.items);
