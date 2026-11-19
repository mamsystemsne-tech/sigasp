import { useQuery } from "@tanstack/react-query";
import { AccessNotice } from "../components/AccessNotice";
import { Panel } from "../components/Panel";
import { StatCard } from "../components/StatCard";
import AppLayout from "../layouts/AppLayout";
import { http } from "../services/httpClient";
import { hasPermission } from "../services/rbac";
import { useAuthStore } from "../store/authStore";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";

const ALERT_TYPE_COLORS = {
  STOCK_LOW: "#ef4444",
  BUDGET_EXCEEDED: "#f59e0b",
  PURCHASE_DELAY: "#8b5cf6",
  QUALITY_ISSUE: "#ec4899",
  PAYMENT_DUE: "#d946ef",
  OTHER: "#6b7280"
};

const ALERT_PRIORITY_COLORS = {
  CRITICAL: "#dc2626",
  HIGH: "#ea580c",
  MEDIUM: "#f59e0b",
  LOW: "#84cc16"
};

const ALERT_PRIORITY_ICONS = {
  CRITICAL: "🔴",
  HIGH: "🟠",
  MEDIUM: "🟡",
  LOW: "🟢"
};

const DOCUMENT_TYPE_COLORS = {
  INVOICE: "#3b82f6",
  RECEIPT: "#10b981",
  CONTRACT: "#f59e0b",
  CERTIFICATE: "#8b5cf6",
  REPORT: "#ef4444",
  OTHER: "#6b7280"
};

export function DashboardPage() {
  const user = useAuthStore((state) => state.user);
  const canRead = hasPermission(user?.role, "products:read");

  const { data, isLoading } = useQuery({
    queryKey: ["dashboard"],
    queryFn: async () => await http.get("/dashboard/metrics"),
    enabled: canRead,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false
  });

  const { data: smartAlerts } = useQuery({
    queryKey: ["alerts", "smart"],
    queryFn: async () => await http.get("/alerts/smart/active"),
    enabled: canRead,
    retry: false,
    refetchInterval: 60000, // Rafraîchir chaque minute
    refetchOnWindowFocus: false
  });

  const { data: activeSubscription } = useQuery({
    queryKey: ["subscriptions", "active"],
    queryFn: async () => await http.get("/subscriptions/active"),
    enabled: canRead,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false
  });

  if (!canRead) {
    return (
      <AppLayout title="Tableau de bord" description="Vue synthétique des indicateurs clés : stock, achats, paiements, commandes et alertes.">
        <AccessNotice message="Votre role ne permet pas de consulter le tableau de bord." />
      </AppLayout>
    );
  }

  if (isLoading) {
    return <Panel className="p-8">Chargement du tableau de bord...</Panel>;
  }

  const cards = data?.cards || {
    totalProducts: data?.totalProducts ?? 0,
    totalStock: data?.totalStock ?? data?.stockValue ?? 0,
    pendingPurchases: data?.totalPurchases ?? 0,
    paymentsThisMonth: data?.totalPayments ?? 0,
    pendingPurchaseRequests: 0,
    activeAlerts: 0,
    documentsTotal: 0,
    totalSuppliers: data?.totalSuppliers ?? 0,
    totalProjects: 0,
    activeBudgets: 0,
    totalUsers: 0,
    lowStockProducts: data?.lowStockCount ?? 0,
    deliveryRate: 0,
    totalStockValue: data?.stockValue ?? 0,
    totalPurchaseCost: 0,
    stockTurnover: 0,
    averageDeliveryTime: 0,
    outOfStockValue: 0
  };
  const charts = data?.charts || {
    stockTrend: data?.stockByProduct || [],
    purchasesByMonth: data?.monthlyPurchases || [],
    alertsByType: [],
    documentsByType: [],
    paymentsTrend: data?.paymentBreakdown || [],
    topSuppliers: []
  };
  const recent = data?.recent || { alerts: [], purchases: [], documents: [] };

  return (
    <AppLayout
      title="Tableau de bord"
      description="Vue synthétique des indicateurs clés : stock, achats, paiements, commandes et alertes."
    >
      <Panel className="space-y-6">
        {/* Alertes intelligentes */}
        {smartAlerts && smartAlerts.length > 0 && (
          <div className="rounded-[28px] bg-white p-6 shadow-lg border-l-4" style={{borderColor: ALERT_PRIORITY_COLORS[smartAlerts[0]?.priority] || '#gray'}}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-2xl font-semibold text-ink">⚠️ Alertes intelligentes</h2>
            <span className="bg-red-100 text-red-700 px-3 py-1 rounded-full text-sm font-semibold">{smartAlerts.length} active(s)</span>
          </div>
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {smartAlerts.map((alert) => (
              <div key={alert.id} className="flex items-start gap-3 p-3 rounded-lg" style={{backgroundColor: ALERT_PRIORITY_COLORS[alert.priority] + '15', borderLeft: `4px solid ${ALERT_PRIORITY_COLORS[alert.priority]}`}}>
                <span className="text-2xl">{ALERT_PRIORITY_ICONS[alert.priority]}</span>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-ink">{alert.title}</p>
                    <span className="text-xs px-2 py-1 rounded-full text-white" style={{backgroundColor: ALERT_TYPE_COLORS[alert.type] || '#gray'}}>
                      {alert.type.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 mt-1">{alert.message}</p>
                  {alert.metadata && (
                    <div className="text-xs text-gray-500 mt-2">
                      {alert.type === 'STOCK_LOW' && `Produit: ${alert.metadata.product_name}`}
                      {alert.type === 'BUDGET_EXCEEDED' && `Budget: ${alert.metadata.budget_name} (${alert.metadata.spend_percent}%)`}
                      {alert.type === 'PURCHASE_DELAY' && `Retard: ${alert.metadata.days_late} jours`}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-[28px] bg-white p-6 shadow-lg">
          <p className="text-sm font-medium text-gray-600">Plan SaaS</p>
          <p className="mt-3 text-3xl font-bold text-ink">{activeSubscription?.plan || "Aucun"}</p>
          <p className="mt-2 text-sm text-gray-500">{activeSubscription ? "Abonnement actif" : "Aucun abonnement actif"}</p>
        </div>
        <div className="rounded-[28px] bg-white p-6 shadow-lg">
          <p className="text-sm font-medium text-gray-600">Statut</p>
          <p className="mt-3 text-3xl font-bold text-ink">{activeSubscription?.status || "Aucun"}</p>
          <p className="mt-2 text-sm text-gray-500">{activeSubscription ? "Géré par le module Abonnements" : "Créer un abonnement pour activer"}</p>
        </div>
        <div className="rounded-[28px] bg-white p-6 shadow-lg">
          <p className="text-sm font-medium text-gray-600">Prix mensuel</p>
          <p className="mt-3 text-3xl font-bold text-ink">{activeSubscription ? `${Number(activeSubscription.monthlyPrice || 0).toLocaleString('fr-FR')} €` : "-"}</p>
          <p className="mt-2 text-sm text-gray-500">{activeSubscription ? `Début le ${activeSubscription.startDate}` : "Aucun plan facturable"}</p>
        </div>
      </div>

      {/* Métriques principales */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Produits" value={cards.totalProducts} accent="bg-coral" />
        <StatCard label="Stock Total" value={cards.totalStock} accent="bg-ocean" />
        <StatCard label="Commandes en cours" value={cards.pendingPurchases} accent="bg-gold" />
        <StatCard label="Paiements du mois" value={cards.paymentsThisMonth} accent="bg-ink" />
        <StatCard label="Demandes d'achat" value={cards.pendingPurchaseRequests ?? 0} accent="bg-ocean" />
        <StatCard label="Alertes actives" value={cards.activeAlerts ?? 0} accent="bg-coral" />
        <StatCard label="Documents" value={cards.documentsTotal ?? 0} accent="bg-ink" />
        <StatCard label="Fournisseurs" value={cards.totalSuppliers ?? 0} accent="bg-gold" />
        <StatCard label="Projets actifs" value={cards.totalProjects ?? 0} accent="bg-coral" />
        <StatCard label="Budgets actifs" value={cards.activeBudgets ?? 0} accent="bg-ocean" />
        <StatCard label="Utilisateurs" value={cards.totalUsers ?? 0} accent="bg-ink" />
        <StatCard label="Stock faible" value={cards.lowStockProducts ?? 0} accent="bg-red-500" />
      </div>

      {/* Indicateurs de performance */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-[28px] bg-white p-6 shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Taux de livraison</p>
              <p className="text-3xl font-bold text-green-600">{cards.deliveryRate ?? 0}%</p>
            </div>
            <div className="h-12 w-12 rounded-full bg-green-100 flex items-center justify-center">
              <span className="text-green-600 text-xl">📦</span>
            </div>
          </div>
          <div className="mt-4">
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-green-600 h-2 rounded-full"
                style={{ width: `${cards.deliveryRate ?? 0}%` }}
              ></div>
            </div>
          </div>
        </div>

        <div className="rounded-[28px] bg-white p-6 shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Valeur du stock</p>
              <p className="text-2xl font-bold text-blue-600">
                {new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(cards.totalStockValue ?? 0)}
              </p>
            </div>
            <div className="h-12 w-12 rounded-full bg-blue-100 flex items-center justify-center">
              <span className="text-blue-600 text-xl">💰</span>
            </div>
          </div>
          <p className="text-xs text-gray-500 mt-2">Valeur totale des stocks</p>
        </div>

        <div className="rounded-[28px] bg-white p-6 shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Coûts achats (année)</p>
              <p className="text-2xl font-bold text-purple-600">
                {new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(cards.totalPurchaseCost ?? 0)}
              </p>
            </div>
            <div className="h-12 w-12 rounded-full bg-purple-100 flex items-center justify-center">
              <span className="text-purple-600 text-xl">🛒</span>
            </div>
          </div>
          <p className="text-xs text-gray-500 mt-2">Dépenses totales en achats</p>
        </div>

        <div className="rounded-[28px] bg-white p-6 shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Rotation stock</p>
              <p className="text-3xl font-bold text-orange-600">{cards.stockTurnover ?? 0}</p>
            </div>
            <div className="h-12 w-12 rounded-full bg-orange-100 flex items-center justify-center">
              <span className="text-orange-600 text-xl">🔄</span>
            </div>
          </div>
          <p className="text-xs text-gray-500 mt-2">Nombre de rotations annuelles</p>
        </div>

        <div className="rounded-[28px] bg-white p-6 shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Délai livraison moyen</p>
              <p className="text-3xl font-bold text-indigo-600">{cards.averageDeliveryTime ?? 0} j</p>
            </div>
            <div className="h-12 w-12 rounded-full bg-indigo-100 flex items-center justify-center">
              <span className="text-indigo-600 text-xl">⏱️</span>
            </div>
          </div>
          <p className="text-xs text-gray-500 mt-2">Temps moyen de livraison</p>
        </div>

        <div className="rounded-[28px] bg-white p-6 shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Produits en rupture</p>
              <p className="text-3xl font-bold text-red-600">{cards.lowStockProducts ?? 0}</p>
            </div>
            <div className="h-12 w-12 rounded-full bg-red-100 flex items-center justify-center">
              <span className="text-red-600 text-xl">⚠️</span>
            </div>
          </div>
          <p className="text-xs text-gray-500 mt-2">Produits sous le seuil minimum</p>
        </div>

        <div className="rounded-[28px] bg-white p-6 shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Valeur rupture stock</p>
              <p className="text-2xl font-bold text-red-500">
                {new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(cards.outOfStockValue ?? 0)}
              </p>
            </div>
            <div className="h-12 w-12 rounded-full bg-red-100 flex items-center justify-center">
              <span className="text-red-600 text-xl">🚫</span>
            </div>
          </div>
          <p className="text-xs text-gray-500 mt-2">Valeur des produits épuisés</p>
        </div>

        <div className="rounded-[28px] bg-white p-6 shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Documents actifs</p>
              <p className="text-3xl font-bold text-blue-600">{cards.documentsTotal ?? 0}</p>
            </div>
            <div className="h-12 w-12 rounded-full bg-blue-100 flex items-center justify-center">
              <span className="text-blue-600 text-xl">📄</span>
            </div>
          </div>
          <p className="text-xs text-gray-500 mt-2">Total des documents stockés</p>
        </div>
      </div>

      {/* Graphiques principaux */}
      <div className="grid gap-6 xl:grid-cols-2">
        <div className="rounded-[28px] bg-white p-6 shadow-lg">
          <h2 className="font-display text-2xl font-semibold text-ink">Evolution du stock</h2>
          <div className="mt-6 h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={charts.stockTrend}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="total" stroke="#ff6b6b" strokeWidth={3} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-[28px] bg-white p-6 shadow-lg">
          <h2 className="font-display text-2xl font-semibold text-ink">Achats par mois</h2>
          <div className="mt-6 h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.purchasesByMonth}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="total" fill="#0f766e" radius={[10, 10, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Nouveaux graphiques */}
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="rounded-[28px] bg-white p-6 shadow-lg">
          <h2 className="font-display text-xl font-semibold text-ink">Alertes par type</h2>
          <div className="mt-6 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.alertsByType}
                  dataKey="count"
                  nameKey="type"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label={({ type, count }) => `${type}: ${count}`}
                >
                  {charts.alertsByType?.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={ALERT_TYPE_COLORS[entry.type] || ALERT_TYPE_COLORS.OTHER} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-[28px] bg-white p-6 shadow-lg">
          <h2 className="font-display text-xl font-semibold text-ink">Documents par type</h2>
          <div className="mt-6 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.documentsByType}
                  dataKey="count"
                  nameKey="type"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label={({ type, count }) => `${type}: ${count}`}
                >
                  {charts.documentsByType?.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={DOCUMENT_TYPE_COLORS[entry.type] || DOCUMENT_TYPE_COLORS.OTHER} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-[28px] bg-white p-6 shadow-lg">
          <h2 className="font-display text-xl font-semibold text-ink">Paiements par mois</h2>
          <div className="mt-6 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.paymentsTrend}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="total" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Top fournisseurs */}
      <div className="rounded-[28px] bg-white p-6 shadow-lg">
        <h2 className="font-display text-2xl font-semibold text-ink">Top 5 Fournisseurs</h2>
        <div className="mt-6">
          <div className="space-y-4">
            {charts.topSuppliers?.map((supplier, index) => (
              <div key={supplier.name} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-4">
                  <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                    <span className="text-sm font-medium text-blue-600">#{index + 1}</span>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">{supplier.name}</p>
                    <p className="text-sm text-gray-500">Total des achats</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-lg font-semibold text-gray-900">
                    {Number(supplier.total).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Activité récente */}
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="rounded-[28px] bg-white p-6 shadow-lg">
          <h2 className="font-display text-xl font-semibold text-ink">Alertes récentes</h2>
          <div className="mt-4 space-y-3">
            {recent?.alerts?.map((alert) => (
              <div key={alert.id} className="flex items-start space-x-3 p-3 bg-red-50 rounded-lg">
                <div className="flex-shrink-0 w-2 h-2 bg-red-400 rounded-full mt-2"></div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900">{alert.type}</p>
                  <p className="text-sm text-gray-600 truncate">{alert.message}</p>
                  <p className="text-xs text-gray-500">
                    {new Date(alert.created_at).toLocaleDateString('fr-FR')}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[28px] bg-white p-6 shadow-lg">
          <h2 className="font-display text-xl font-semibold text-ink">Commandes récentes</h2>
          <div className="mt-4 space-y-3">
            {recent?.purchases?.map((purchase) => (
              <div key={purchase.id} className="flex items-start space-x-3 p-3 bg-blue-50 rounded-lg">
                <div className="flex-shrink-0 w-2 h-2 bg-blue-400 rounded-full mt-2"></div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900">{purchase.reference}</p>
                  <p className="text-sm text-gray-600">{purchase.supplier_name}</p>
                  <p className="text-xs text-gray-500">
                    {Number(purchase.total_amount).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[28px] bg-white p-6 shadow-lg">
          <h2 className="font-display text-xl font-semibold text-ink">Documents récents</h2>
          <div className="mt-4 space-y-3">
            {recent?.documents?.map((doc) => (
              <div key={doc.id} className="flex items-start space-x-3 p-3 bg-green-50 rounded-lg">
                <div className="flex-shrink-0 w-2 h-2 bg-green-400 rounded-full mt-2"></div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900">{doc.name}</p>
                  <p className="text-sm text-gray-600">{doc.type}</p>
                  <p className="text-xs text-gray-500">
                    {new Date(doc.created_at).toLocaleDateString('fr-FR')}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-[28px] bg-white p-6 text-sm text-slate-500 shadow-lg">
        Tableau de bord enrichi avec métriques complètes, graphiques avancés et activité récente.
        La synchronisation offline reste désactivée pour la phase de validation des flux métier.
      </div>
      </Panel>
    </AppLayout>
  );
}
