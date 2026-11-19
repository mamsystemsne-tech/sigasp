import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AccessNotice } from "../components/AccessNotice";
import { DataTable } from "../components/DataTable";
import AppLayout from "../layouts/AppLayout";
import { Panel } from "../components/Panel";
import { http } from "../services/httpClient";
import { hasPermission } from "../services/rbac";
import { useAuthStore } from "../store/authStore";

const ACTION_TYPES = [
  { value: "CREATE", label: "Création", color: "bg-green-100 text-green-800" },
  { value: "UPDATE", label: "Modification", color: "bg-blue-100 text-blue-800" },
  { value: "DELETE", label: "Suppression", color: "bg-red-100 text-red-800" },
  { value: "LOGIN", label: "Connexion", color: "bg-purple-100 text-purple-800" },
  { value: "LOGOUT", label: "Déconnexion", color: "bg-gray-100 text-gray-800" },
  { value: "EXPORT", label: "Export", color: "bg-yellow-100 text-yellow-800" }
];

const ENTITY_TYPES = [
  { value: "user", label: "Utilisateur" },
  { value: "product", label: "Produit" },
  { value: "supplier", label: "Fournisseur" },
  { value: "purchase", label: "Commande" },
  { value: "payment", label: "Paiement" },
  { value: "organization", label: "Organisation" },
  { value: "project", label: "Projet" },
  { value: "warehouse", label: "Entrepôt" },
  { value: "budget", label: "Budget" }
];

export function AuditLogsPage() {
  const user = useAuthStore((state) => state.user);
  const [filters, setFilters] = useState({
    action: "",
    entity_type: "",
    user_id: "",
    startDate: "",
    endDate: "",
    page: 1,
    limit: 50
  });

  const canRead = hasPermission(user?.role, "audit-logs:read");

  const { data: auditLogs = [], isLoading } = useQuery({
    queryKey: ["audit-logs", filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.append(key, value);
      });
      return (await http.raw.get(`/audit-logs?${params.toString()}`)).data;
    },
    enabled: canRead
  });

  const { data: users = [] } = useQuery({
    queryKey: ["users"],
    queryFn: async () => await http.get("/auth/users"),
    enabled: canRead
  });

  const getActionBadge = (action) => {
    const actionType = ACTION_TYPES.find(type => type.value === action);
    return actionType ? (
      <span className={`px-2 py-1 text-xs font-medium rounded-full ${actionType.color}`}>
        {actionType.label}
      </span>
    ) : (
      <span className="px-2 py-1 text-xs font-medium rounded-full bg-gray-100 text-gray-800">
        {action}
      </span>
    );
  };

  const getEntityTypeLabel = (entityType) => {
    const entity = ENTITY_TYPES.find(type => type.value === entityType);
    return entity ? entity.label : entityType;
  };

  const getUserName = (userId) => {
    const user = users.find(u => u.id === userId);
    return user ? `${user.fullName} (${user.email})` : `Utilisateur ${userId}`;
  };

  const columns = [
    {
      key: "created_at",
      header: "Date/Heure",
      sortable: true,
      render: (value) => new Date(value).toLocaleString('fr-FR', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      })
    },
    {
      key: "user_id",
      header: "Utilisateur",
      render: (value) => getUserName(value)
    },
    {
      key: "action",
      header: "Action",
      render: (value) => getActionBadge(value)
    },
    {
      key: "entity_type",
      header: "Type d'entité",
      render: (value) => getEntityTypeLabel(value)
    },
    {
      key: "entity_id",
      header: "ID Entité",
      render: (value) => <code className="text-xs bg-gray-100 px-2 py-1 rounded">{value}</code>
    },
    {
      key: "description",
      header: "Description",
      render: (value) => (
        <div className="max-w-xs truncate" title={value}>
          {value}
        </div>
      )
    },
    {
      key: "ip_address",
      header: "Adresse IP",
      render: (value) => <code className="text-xs">{value || "-"}</code>
    }
  ];

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
      page: key === 'page' ? value : 1 // Reset to page 1 when changing filters
    }));
  };

  const handleClearFilters = () => {
    setFilters({
      action: "",
      entity_type: "",
      user_id: "",
      startDate: "",
      endDate: "",
      page: 1,
      limit: 50
    });
  };

  if (!canRead) {
    return <AccessNotice />;
  }

  return (
    <AppLayout title="Journaux d'audit" description="Consultez l'historique des actions effectuées dans le système">
      {/* Filtres */}
      <Panel
        title="Filtres"
        description="Affiner le journal d'audit par action, type d'entité, utilisateur et période."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Action
            </label>
            <select
              value={filters.action}
              onChange={(e) => handleFilterChange('action', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Toutes les actions</option>
              {ACTION_TYPES.map(action => (
                <option key={action.value} value={action.value}>
                  {action.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Type d'entité
            </label>
            <select
              value={filters.entity_type}
              onChange={(e) => handleFilterChange('entity_type', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Tous les types</option>
              {ENTITY_TYPES.map(entity => (
                <option key={entity.value} value={entity.value}>
                  {entity.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Utilisateur
            </label>
            <select
              value={filters.user_id}
              onChange={(e) => handleFilterChange('user_id', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Tous les utilisateurs</option>
              {users.map(user => (
                <option key={user.id} value={user.id}>
                  {user.fullName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Période
            </label>
            <div className="grid grid-cols-2 gap-1">
              <input
                type="date"
                value={filters.startDate}
                onChange={(e) => handleFilterChange('startDate', e.target.value)}
                className="px-2 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Début"
              />
              <input
                type="date"
                value={filters.endDate}
                onChange={(e) => handleFilterChange('endDate', e.target.value)}
                className="px-2 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Fin"
              />
            </div>
          </div>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            onClick={handleClearFilters}
            className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 border border-gray-300 rounded-md hover:bg-gray-50"
          >
            Effacer les filtres
          </button>
        </div>
      </Panel>

      <Panel
        title="Logs d'audit"
        description="Résultats filtrés et pagination des événements critiques du système."
      >
        <DataTable
          data={auditLogs.data || []}
          columns={columns}
          isLoading={isLoading}
          emptyMessage="Aucun journal d'audit trouvé"
          showPagination={true}
          pagination={{
            currentPage: filters.page,
            totalPages: auditLogs.pagination?.pages || 1,
            totalItems: auditLogs.pagination?.total || 0,
            itemsPerPage: filters.limit,
            onPageChange: (page) => handleFilterChange('page', page)
          }}
        />
      </Panel>

      <Panel
        title="Statistiques"
        description="Résumé des actions enregistrées pendant la période sélectionnée."
      >
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="rounded-lg bg-slate-50 p-6">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                <span className="text-blue-600 text-xl">📊</span>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total des actions</p>
                <p className="text-2xl font-bold text-gray-900">
                  {auditLogs.pagination?.total || 0}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-lg bg-slate-50 p-6">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 rounded-lg">
                <span className="text-green-600 text-xl">➕</span>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Créations</p>
                <p className="text-2xl font-bold text-gray-900">
                  {(auditLogs.data || []).filter(log => log.action === 'CREATE').length}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-lg bg-slate-50 p-6">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                <span className="text-blue-600 text-xl">✏️</span>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Modifications</p>
                <p className="text-2xl font-bold text-gray-900">
                  {(auditLogs.data || []).filter(log => log.action === 'UPDATE').length}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-lg bg-slate-50 p-6">
            <div className="flex items-center">
              <div className="p-2 bg-red-100 rounded-lg">
                <span className="text-red-600 text-xl">🗑️</span>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Suppressions</p>
                <p className="text-2xl font-bold text-gray-900">
                  {(auditLogs.data || []).filter(log => log.action === 'DELETE').length}
                </p>
              </div>
            </div>
          </div>
        </div>
      </Panel>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <span className="text-blue-600 text-xl">📊</span>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total des actions</p>
              <p className="text-2xl font-bold text-gray-900">
                {auditLogs.pagination?.total || 0}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-green-100 rounded-lg">
              <span className="text-green-600 text-xl">➕</span>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Créations</p>
              <p className="text-2xl font-bold text-gray-900">
                {(auditLogs.data || []).filter(log => log.action === 'CREATE').length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <span className="text-blue-600 text-xl">✏️</span>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Modifications</p>
              <p className="text-2xl font-bold text-gray-900">
                {(auditLogs.data || []).filter(log => log.action === 'UPDATE').length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-red-100 rounded-lg">
              <span className="text-red-600 text-xl">🗑️</span>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Suppressions</p>
              <p className="text-2xl font-bold text-gray-900">
                {(auditLogs.data || []).filter(log => log.action === 'DELETE').length}
              </p>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
