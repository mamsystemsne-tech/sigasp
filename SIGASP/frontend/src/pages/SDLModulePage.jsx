import { useMemo } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import AppLayout from "../layouts/AppLayout";
import {
  Badge,
  Button,
  Card,
  DataTablePageTemplate,
  DashboardPageTemplate,
  EnrichedDataTable,
  FormPageTemplate,
  ListPageTemplate,
  MetricCard,
  ReportPageTemplate,
  Section,
  StatusPill,
  StepPageTemplate,
  TabPageTemplate,
  WorkflowPageTemplate
} from "../design-system";
import {
  IconAccounting,
  IconAnalytics,
  IconCash,
  IconCompliance,
  IconCrm,
  IconDashboard,
  IconDelivery,
  IconDonor,
  IconBudget,
  IconFinance,
  IconInvoice,
  IconNotification,
  IconPharmacy,
  IconPurchase,
  IconProgram,
  IconReport,
  IconSales,
  IconAudit,
  IconUsers,
  IconWarehouse,
  IconWorkflow
} from "../design-system/icons";
import { http } from "../services/httpClient";

const moduleDefinitions = {
  dashboard: {
    title: "Tableau de bord SDL",
    description: "Vue synthétique consolidée alignée sur la base de données SIGASP.",
    endpoint: "/dashboard/metrics",
    pageType: "dashboard",
    icon: IconDashboard,
    metrics: [
      ["Produits", "1 280", "Référentiels"],
      ["Alertes", "12", "Flux critiques"],
      ["Paiements", "76", "En attente"],
      ["Bailleurs", "14", "Contrats actifs"]
    ]
  },
  analytics: {
    title: "Analytics",
    description: "KPI, tendances et rapports métier pour la plateforme SIGASP.",
    endpoint: "/dashboard/metrics",
    pageType: "dashboard",
    icon: IconAnalytics
  },
  "program-management": {
    title: "Program Management",
    description: "Gestion des programmes, sites et bénéficiaires.",
    endpoint: "/programs",
    pageType: "list",
    icon: IconProgram
  },
  notifications: {
    title: "Notifications",
    description: "Centre d’alertes et notifications transverses.",
    endpoint: "/notifications",
    pageType: "list",
    icon: IconNotification
  },
  procurement: {
    title: "Procurement Workspace",
    description: "Cycle achat complet : demandes, RFQ, commandes, réceptions.",
    endpoint: "/procurement",
    pageType: "report",
    icon: IconPurchase
  },
  "purchase-requests": {
    title: "Demandes d’achat",
    description: "Suivi des demandes d’achat et assignations aux approbateurs.",
    endpoint: "/purchase-requests",
    pageType: "list",
    icon: IconPurchase
  },
  quotes: {
    title: "RFQ & Offres",
    description: "Analyse des devis et offres fournisseurs.",
    endpoint: "/quotes",
    pageType: "list",
    icon: IconPurchase
  },
  purchases: {
    title: "Commandes",
    description: "Gestion des commandes fournisseurs et des statuts de réception.",
    endpoint: "/purchases",
    pageType: "list",
    icon: IconPurchase
  },
  receivings: {
    title: "Réceptions",
    description: "Suivi des réceptions et états logistiques.",
    endpoint: "/receivings",
    pageType: "list",
    icon: IconWarehouse
  },
  suppliers: {
    title: "Fournisseurs",
    description: "Référentiel fournisseurs et contrôles de conformité.",
    endpoint: "/suppliers",
    pageType: "list",
    icon: IconDonor
  },
  "supply-chain": {
    title: "Supply Chain",
    description: "Pilotage du flux approvisionnement à distribution.",
    endpoint: "/supply-chain",
    pageType: "report",
    icon: IconWarehouse
  },
  stock: {
    title: "Stock",
    description: "Vue d’ensemble des stocks et mouvements inventaire.",
    endpoint: "/stock",
    pageType: "list",
    icon: IconWarehouse
  },
  warehouses: {
    title: "Entrepôts",
    description: "Gestion des entrepôts, emplacements et capacités.",
    endpoint: "/warehouses",
    pageType: "list",
    icon: IconWarehouse
  },
  "internal-transfers": {
    title: "Transferts internes",
    description: "Mouvements entre emplacements internes.",
    endpoint: "/internal-transfers",
    pageType: "list",
    icon: IconWarehouse
  },
  "warehouse-transfers": {
    title: "Transferts entre entrepôts",
    description: "Mouvements inter-entrepôts et trace des expéditions.",
    endpoint: "/warehouse-transfers",
    pageType: "list",
    icon: IconWarehouse
  },
  pharmacy: {
    title: "Pharmacie",
    description: "Pilotage des produits pharmaceutiques et lots.",
    endpoint: "/pharmacy",
    pageType: "list",
    icon: IconPharmacy
  },
  products: {
    title: "Produits",
    description: "Catalogue produits et informations techniques.",
    endpoint: "/products",
    pageType: "list",
    icon: IconPharmacy
  },
  alerts: {
    title: "Alertes",
    description: "Alerte stock, réception et conformité.",
    endpoint: "/alerts",
    pageType: "list",
    icon: IconNotification
  },
  payments: {
    title: "Paiements",
    description: "Suivi des paiements et rapprochements.",
    endpoint: "/payments",
    pageType: "list",
    icon: IconCash
  },
  finance: {
    title: "Finance",
    description: "Contrôles financiers et suivi budgétaire.",
    endpoint: "/finance",
    pageType: "dashboard",
    icon: IconFinance
  },
  "cash-management": {
    title: "Cash Management",
    description: "Gestion des caisses, avances et flux de trésorerie.",
    endpoint: "/cash",
    pageType: "dashboard",
    icon: IconCash
  },
  invoicing: {
    title: "Facturation",
    description: "Emission et suivi des factures clients et fournisseurs.",
    endpoint: "/invoicing",
    pageType: "list",
    icon: IconInvoice
  },
  accounting: {
    title: "Comptabilité",
    description: "Clôtures, journaux et lettrage analytique.",
    endpoint: "/accounting",
    pageType: "dashboard",
    icon: IconAccounting
  },
  budgets: {
    title: "Budgets",
    description: "Suivi budgétaire projet, programme et bailleur.",
    endpoint: "/budgets",
    pageType: "list",
    icon: IconBudget
  },
  compliance: {
    title: "Conformité",
    description: "Tableau de bord conformité et audits.",
    endpoint: "/compliance",
    pageType: "dashboard",
    icon: IconCompliance
  },
  workflows: {
    title: "Workflows",
    description: "Étapes, transitions et historique de flux.",
    endpoint: "/workflows",
    pageType: "workflow",
    icon: IconWorkflow
  },
  documents: {
    title: "Documents",
    description: "Gestion des documents métier et pièces justificatives.",
    endpoint: "/documents",
    pageType: "list",
    icon: IconReport
  },
  "audit-logs": {
    title: "Journaux d’audit",
    description: "Piste d’audit immuable pour la conformité.",
    endpoint: "/audit-logs",
    pageType: "list",
    icon: IconAudit
  },
  sales: {
    title: "Sales",
    description: "Suivi des ventes et engagements commercial.",
    endpoint: "/sales",
    pageType: "dashboard",
    icon: IconSales
  },
  donors: {
    title: "Bailleurs",
    description: "Référentiel bailleurs, conventions et rapports.",
    endpoint: "/donors",
    pageType: "list",
    icon: IconDonor
  },
  reports: {
    title: "Rapports",
    description: "Exports et rapports bailleurs standards.",
    endpoint: "/reports",
    pageType: "report",
    icon: IconReport
  },
  organizations: {
    title: "Organisations",
    description: "Gestion des organisations et entités tenant.",
    endpoint: "/organizations",
    pageType: "list",
    icon: IconProgram
  },
  subscriptions: {
    title: "Abonnements",
    description: "Suivi des abonnements et plans SaaS.",
    endpoint: "/subscriptions",
    pageType: "list",
    icon: IconUsers
  },
  projects: {
    title: "Projets",
    description: "Pilote des projets, budgets et livrables.",
    endpoint: "/projects",
    pageType: "list",
    icon: IconProgram
  },
  "settings/users": {
    title: "Utilisateurs",
    description: "Gestion des comptes et rôles du système.",
    endpoint: "/users",
    pageType: "list",
    icon: IconUsers
  },
  "settings/offline-debug": {
    title: "Debug SQLite Offline",
    description: "État de la synchronisation et conflits locaux.",
    endpoint: null,
    pageType: "report",
    icon: IconDashboard
  }
};

const sdlModuleItems = Object.entries(moduleDefinitions).map(([key, config]) => ({
  key,
  title: config.title,
  description: config.description,
  icon: config.icon,
  path: key === "dashboard" ? "/sdl" : `/sdl/${key}`
}));

function selectedModuleKey(pathname) {
  const key = pathname.replace(/^\/sdl\//, "");
  return key || "dashboard";
}

function createColumnsFromRows(rows) {
  if (!Array.isArray(rows) || !rows.length) {
    return [];
  }

  return Object.keys(rows[0])
    .slice(0, 6)
    .map((key) => ({ key, label: key.replace(/_/g, " ") }));
}

function normalizeRows(data) {
  if (Array.isArray(data)) {
    return data;
  }

  if (data?.items && Array.isArray(data.items)) {
    return data.items;
  }

  if (data?.results && Array.isArray(data.results)) {
    return data.results;
  }

  return [];
}

export function SDLModulePage() {
  const { pathname } = useLocation();
  const moduleKey = selectedModuleKey(pathname);
  const moduleConfig = moduleDefinitions[moduleKey] || moduleDefinitions.dashboard;

  const query = useQuery({
    queryKey: ["sdl-module", moduleKey, moduleConfig.endpoint],
    queryFn: async () => {
      if (!moduleConfig.endpoint) {
        return null;
      }

      return await http.get(moduleConfig.endpoint);
    },
    enabled: Boolean(moduleConfig.endpoint),
    retry: false
  });

  const rows = normalizeRows(query.data);
  const columns = moduleConfig.columns || createColumnsFromRows(rows);

  const title = moduleConfig.title;
  const description = moduleConfig.description;
  const icon = moduleConfig.icon;
  const pageType = moduleConfig.pageType || "list";

  const content = useMemo(() => {
    if (query.isError) {
      const errorMessage = query.error?.response?.data?.error || query.error?.message || "Erreur inconnue";
      const statusCode = query.error?.response?.status;
      
      return (
        <div className="space-y-4">
          <Card className="border-rose-200 bg-rose-50">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-semibold text-rose-900">Erreur de chargement</p>
                <p className="mt-1 text-sm text-rose-700">{errorMessage}</p>
                {statusCode && <p className="mt-1 text-xs text-rose-600">Code HTTP: {statusCode}</p>}
              </div>
              <Button size="sm" variant="outline" onClick={() => window.location.reload()}>Réessayer</Button>
            </div>
          </Card>
          <Card className="border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-500">Conseils</p>
            <ul className="mt-3 space-y-2 text-xs text-slate-600">
              <li>• Vérifier votre connexion réseau</li>
              <li>• Vérifier que l'API backend est en ligne</li>
              <li>• Vérifier vos permissions d'accès</li>
              <li>• Contacter l'administrateur si le problème persiste</li>
            </ul>
          </Card>
        </div>
      );
    }

    if (query.isLoading) {
      return (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-12 animate-pulse rounded-2xl bg-slate-100" />
          ))}
        </div>
      );
    }

    if (!rows.length) {
      return (
        <Card className="border-slate-200 bg-slate-50 p-6 text-center">
          <div className="flex flex-col items-center gap-3">
            {icon && <icon className="h-12 w-12 text-slate-400" />}
            <div>
              <p className="font-semibold text-slate-900">Aucune donnée disponible</p>
              <p className="mt-1 text-sm text-slate-600">
                {moduleConfig.endpoint 
                  ? "L'endpoint API ne retourne aucune donnée pour le moment." 
                  : "Ce module n'a pas encore d'endpoint configuré."}
              </p>
            </div>
            <div className="mt-3 flex gap-2">
              {moduleConfig.endpoint && <Button size="sm" onClick={() => query.refetch()}>Actualiser les données</Button>}
              <Button size="sm" variant="outline">En savoir plus</Button>
            </div>
          </div>
        </Card>
      );
    }

    return <EnrichedDataTable columns={columns} rows={rows} actions={<Button variant="outline">Exporter</Button>} />;
  }, [columns, query.error, query.isError, query.isLoading, rows, query, moduleConfig, icon]);

  const actions = (
    <>
      {icon ? <Button variant="secondary">Créer</Button> : null}
      <Button onClick={() => query.refetch()}>Actualiser</Button>
    </>
  );

  const metrics = moduleConfig.metrics?.map(([label, value, caption]) => (
    <MetricCard key={label} label={label} value={value} caption={caption} tone="success" />
  ));

  const sdlNavigation = (
    <Section title="Navigation SDL" description="Accède rapidement aux pages de module SDL.">
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {sdlModuleItems.map((item) => (
          <NavLink
            key={item.key}
            to={item.path}
            className={({ isActive }) =>
              `rounded-2xl border px-4 py-3 text-sm transition ${
                isActive ? "border-brand-600 bg-brand-50 text-brand-800" : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
              }`
            }
          >
            <div className="flex items-center gap-3">
              {item.icon ? <item.icon className="h-5 w-5 text-slate-600" /> : null}
              <div>
                <p className="font-semibold">{item.title}</p>
                <p className="text-xs text-slate-500">{item.description}</p>
              </div>
            </div>
          </NavLink>
        ))}
      </div>
    </Section>
  );

  const tabs = [
    { key: "summary", label: "Synthèse" },
    { key: "details", label: "Détails" }
  ];

  switch (pageType) {
    case "dashboard":
      return (
        <AppLayout title={title} description={description} actions={actions}>
          <DashboardPageTemplate title={title} description={description} metrics={metrics}>
            {sdlNavigation}
            <Section title="Sources de données" description="Aligné sur les entités de la base SIGASP.">
              {content}
            </Section>
          </DashboardPageTemplate>
        </AppLayout>
      );

    case "workflow":
      return (
        <AppLayout title={title} description={description} actions={actions}>
          <WorkflowPageTemplate title={title} description={description}>
            {sdlNavigation}
            <StepPageTemplate title="Workflow étape" description="Progression du workflow" steps={["Brouillon", "Soumis", "Approuvé", "Exécuté"]} currentStep={1}>
              <Section>
                <p className="text-sm text-slate-600">Les workflows sont construits à partir des transitions métier et des instances de base.</p>
              </Section>
            </StepPageTemplate>
            <Section>{content}</Section>
          </WorkflowPageTemplate>
        </AppLayout>
      );

    case "report":
      return (
        <AppLayout title={title} description={description} actions={actions}>
          <ReportPageTemplate title={title} description={description} actions={actions}>
            {sdlNavigation}
            {content}
          </ReportPageTemplate>
        </AppLayout>
      );

    default:
      return (
        <AppLayout title={title} description={description} actions={actions}>
          <ListPageTemplate title={title} description={description} actions={actions}>
            {sdlNavigation}
            {content}
          </ListPageTemplate>
        </AppLayout>
      );
  }
}
