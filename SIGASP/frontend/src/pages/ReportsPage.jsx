import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AccessNotice } from "../components/AccessNotice";
import { DataTable } from "../components/DataTable";
import { FormCard } from "../components/FormCard";
import AppLayout from "../layouts/AppLayout";
import { Panel } from "../components/Panel";
import { StatCard } from "../components/StatCard";
import { http } from "../services/httpClient";
import { hasPermission } from "../services/rbac";
import { useAuthStore } from "../store/authStore";
import { pushNotification } from "../store/notificationStore";

export function ReportsPage() {
  const user = useAuthStore((state) => state.user);
  const [selectedReport, setSelectedReport] = useState(null);
  const [generatedReport, setGeneratedReport] = useState(null);
  const [filters, setFilters] = useState({
    startDate: "",
    endDate: "",
    projectId: "",
    warehouseId: "",
    supplierId: "",
    status: "",
    method: "",
    minRating: ""
  });

  const canRead = hasPermission(user?.role, "reports:read");

  const { data: reportsData, isLoading: reportsLoading } = useQuery({
    queryKey: ["reports"],
    queryFn: async () => await http.get("/reports"),
    enabled: canRead
  });

  const reports = reportsData?.reports || [];

  const { data: projects = [] } = useQuery({
    queryKey: ["projects"],
    queryFn: async () => await http.get("/projects"),
    enabled: canRead
  });

  const { data: warehouses = [] } = useQuery({
    queryKey: ["warehouses"],
    queryFn: async () => await http.get("/warehouses"),
    enabled: canRead
  });

  const { data: suppliers = [] } = useQuery({
    queryKey: ["suppliers"],
    queryFn: async () => await http.get("/suppliers"),
    enabled: canRead
  });

  const generateReport = useQuery({
    queryKey: ["report", selectedReport, filters],
    queryFn: async () => {
      if (!selectedReport) return null;
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.append(key, value);
      });
      return await http.get(`/reports/${selectedReport}?${params}`);
    },
    enabled: canRead && !!selectedReport,
    onSuccess: (data) => {
      setGeneratedReport(data);
      pushNotification({ type: "success", title: "Rapports", message: "Rapport généré avec succès." });
    },
    onError: (error) => {
      pushNotification({ type: "error", title: "Rapports", message: error.message });
    }
  });

  const handleGenerateReport = (reportType) => {
    setSelectedReport(reportType);
    setGeneratedReport(null);
  };

  const handleExportReport = async (format) => {
    if (!selectedReport) {
      return;
    }

    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.append(key, value);
      });
      params.append("format", format === "excel" ? "excel" : "csv");

      const response = await http.raw.get(
        `/data-export/reports/${selectedReport}/export?${params.toString()}`,
        {
          responseType: "blob"
        }
      );

      const blob = new Blob([response.data], { type: "text/csv;charset=utf-8" });
      const filename = `${selectedReport}-${format}-${new Date().toISOString().slice(0, 10)}.csv`;
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", filename);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);

      pushNotification({ type: "success", title: "Export", message: `Téléchargement ${filename} démarré.` });
    } catch (error) {
      pushNotification({ type: "error", title: "Export", message: error.message || "Impossible de générer l'export." });
    }
  };

  const handleFilterChange = (field, value) => {
    setFilters(prev => ({ ...prev, [field]: value }));
    if (selectedReport) {
      setGeneratedReport(null); // Reset pour regénérer avec nouveaux filtres
    }
  };

  if (!canRead) {
    return (
      <AppLayout title="Rapports" description="Génération de rapports d'analyse.">
        <AccessNotice message="Votre role ne permet pas de consulter les rapports." />
      </AppLayout>
    );
  }

  const getReportColumns = (reportType) => {
    switch (reportType) {
      case "inventory":
        return [
          { key: "productName", label: "Produit" },
          { key: "warehouseName", label: "Entrepôt" },
          { key: "quantity", label: "Quantité" },
          { key: "stockStatus", label: "État stock" }
        ];
      case "purchases":
        return [
          { key: "reference", label: "Référence" },
          { key: "supplierName", label: "Fournisseur" },
          { key: "status", label: "Statut" },
          { key: "totalAmount", label: "Montant total" },
          { key: "createdAt", label: "Date création" }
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
          { key: "progressPercentage", label: "Progression (%)" },
          { key: "totalBudget", label: "Budget total" },
          { key: "spentAmount", label: "Dépensé" }
        ];
      case "suppliers":
        return [
          { key: "name", label: "Fournisseur" },
          { key: "totalPurchases", label: "Total commandes" },
          { key: "completedPurchases", label: "Commandes terminées" },
          { key: "totalSpent", label: "Total dépensé" },
          { key: "rating", label: "Note" }
        ];
      case "sales":
        return [
          { key: "amount", label: "Montant" },
          { key: "method", label: "Méthode" },
          { key: "supplierName", label: "Fournisseur" },
          { key: "paymentDate", label: "Date paiement" }
        ];
      default:
        return [];
    }
  };

  return (
    <div className="space-y-6">
      <AppLayout title="Rapports" description="Génération de rapports d'analyse pour votre organisation.">

      <Panel
        title="Choix des rapports"
        description="Sélectionnez un rapport pour générer des analyses spécifiques à votre organisation."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {reportsLoading ? (
            <div className="col-span-full text-center py-8">Chargement des rapports...</div>
          ) : (
            reports.map((report) => (
              <StatCard
                key={report.id}
                title={report.name}
                value={report.description}
                icon="📊"
                onClick={() => handleGenerateReport(report.id)}
                className="cursor-pointer hover:shadow-lg transition-shadow"
              />
            ))
          )}
        </div>
      </Panel>

      {selectedReport && (
        <FormCard title={`Filtres - ${reports.find(r => r.id === selectedReport)?.name || selectedReport}`}>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Date début
              </label>
              <input
                type="date"
                value={filters.startDate}
                onChange={(e) => handleFilterChange("startDate", e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Date fin
              </label>
              <input
                type="date"
                value={filters.endDate}
                onChange={(e) => handleFilterChange("endDate", e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            {projects.length > 0 && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Projet
                </label>
                <select
                  value={filters.projectId}
                  onChange={(e) => handleFilterChange("projectId", e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Tous les projets</option>
                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>{project.name}</option>
                  ))}
                </select>
              </div>
            )}
            {warehouses.length > 0 && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Entrepôt
                </label>
                <select
                  value={filters.warehouseId}
                  onChange={(e) => handleFilterChange("warehouseId", e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Tous les entrepôts</option>
                  {warehouses.map((warehouse) => (
                    <option key={warehouse.id} value={warehouse.id}>{warehouse.name}</option>
                  ))}
                </select>
              </div>
            )}
            {suppliers.length > 0 && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Fournisseur
                </label>
                <select
                  value={filters.supplierId}
                  onChange={(e) => handleFilterChange("supplierId", e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Tous les fournisseurs</option>
                  {suppliers.map((supplier) => (
                    <option key={supplier.id} value={supplier.id}>{supplier.name}</option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </FormCard>
      )}

      {generatedReport && (
        <Panel
          title={generatedReport.title}
          description="Résultats du rapport généré et options d'export."
        >
          <div className="flex justify-between items-center">
            <div />
            <div className="flex gap-2">
              <button
                onClick={() => handleExportReport("pdf")}
                className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
              >
                Export PDF
              </button>
              <button
                onClick={() => handleExportReport("excel")}
                className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
              >
                Export Excel
              </button>
            </div>
          </div>
          <DataTable
            data={generatedReport.data}
            columns={getReportColumns(selectedReport)}
            loading={generateReport.isLoading}
            emptyMessage="Aucune donnée pour ce rapport"
          />
        </Panel>
      )}
      </AppLayout>
    </div>
  );
}
