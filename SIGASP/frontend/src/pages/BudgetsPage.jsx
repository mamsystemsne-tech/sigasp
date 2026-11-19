import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AccessNotice } from "../components/AccessNotice";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { DataTable } from "../components/DataTable";
import { FormCard } from "../components/FormCard";
import AppLayout from "../layouts/AppLayout";
import { Panel } from "../components/Panel";
import { http } from "../services/httpClient";
import { hasPermission } from "../services/rbac";
import { useAuthStore } from "../store/authStore";
import { pushNotification } from "../store/notificationStore";

const initialForm = {
  name: "",
  description: "",
  project_id: "",
  total_amount: "0",
  spent_amount: "0",
  start_date: "",
  end_date: "",
  status: "ACTIVE"
};

const STATUS_OPTIONS = [
  { value: "ACTIVE", label: "Actif" },
  { value: "COMPLETED", label: "Terminé" },
  { value: "CANCELLED", label: "Annulé" },
  { value: "EXCEEDED", label: "Dépassé" }
];

export function BudgetsPage() {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const [form, setForm] = useState(initialForm);
  const [editingBudgetId, setEditingBudgetId] = useState(null);
  const [pendingDeleteBudget, setPendingDeleteBudget] = useState(null);

  const canRead = hasPermission(user?.role, "budgets:read");
  const canCreate = hasPermission(user?.role, "budgets:create");
  const canUpdate = hasPermission(user?.role, "budgets:update");
  const canDelete = hasPermission(user?.role, "budgets:delete");

  const { data: budgets = [], isLoading: budgetsLoading } = useQuery({
    queryKey: ["budgets"],
    queryFn: async () => await http.get("/budgets"),
    enabled: canRead
  });

  const { data: projects = [] } = useQuery({
    queryKey: ["projects"],
    queryFn: async () => await http.get("/projects"),
    enabled: canRead
  });

  const createBudget = useMutation({
    mutationFn: async (payload) => await http.post("/budgets", payload),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["budgets"] });
      pushNotification({
        type: "success",
        message: "Budget créé avec succès."
      });
      setForm(initialForm);
    },
    onError: (error) => {
      pushNotification({
        type: "error",
        message: error.response?.data?.error || "Erreur lors de la création du budget."
      });
    }
  });

  const updateBudget = useMutation({
    mutationFn: async ({ id, payload }) => await http.put(`/budgets/${id}`, payload),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["budgets"] });
      pushNotification({
        type: "success",
        message: "Budget mis à jour avec succès."
      });
      setForm(initialForm);
      setEditingBudgetId(null);
    },
    onError: (error) => {
      pushNotification({
        type: "error",
        message: error.response?.data?.error || "Erreur lors de la mise à jour du budget."
      });
    }
  });

  const deleteBudget = useMutation({
    mutationFn: async (id) => await http.raw.delete(`/budgets/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["budgets"] });
      pushNotification({
        type: "success",
        message: "Budget supprimé avec succès."
      });
      setPendingDeleteBudget(null);
    },
    onError: (error) => {
      pushNotification({
        type: "error",
        message: error.response?.data?.error || "Erreur lors de la suppression du budget."
      });
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();

    const payload = {
      ...form,
      total_amount: parseFloat(form.total_amount),
      spent_amount: parseFloat(form.spent_amount),
      project_id: form.project_id || null
    };

    if (editingBudgetId) {
      updateBudget.mutate({ id: editingBudgetId, payload });
    } else {
      createBudget.mutate(payload);
    }
  };

  const handleEdit = (budget) => {
    setForm({
      name: budget.name,
      description: budget.description || "",
      project_id: budget.project_id || "",
      total_amount: budget.total_amount?.toString() || "0",
      spent_amount: budget.spent_amount?.toString() || "0",
      start_date: budget.start_date ? new Date(budget.start_date).toISOString().split('T')[0] : "",
      end_date: budget.end_date ? new Date(budget.end_date).toISOString().split('T')[0] : "",
      status: budget.status
    });
    setEditingBudgetId(budget.id);
  };

  const handleCancel = () => {
    setForm(initialForm);
    setEditingBudgetId(null);
  };

  const handleDelete = (budget) => {
    setPendingDeleteBudget(budget);
  };

  const confirmDelete = () => {
    if (pendingDeleteBudget) {
      deleteBudget.mutate(pendingDeleteBudget.id);
    }
  };

  const getProjectName = (id) => {
    if (!id) return "-";
    const project = projects.find(p => p.id === id);
    return project ? project.name : `Projet ${id}`;
  };

  const getBudgetProgress = (budget) => {
    const total = budget.total_amount || 0;
    const spent = budget.spent_amount || 0;
    if (total === 0) return 0;
    return Math.min((spent / total) * 100, 100);
  };

  const getBudgetStatusColor = (budget) => {
    const progress = getBudgetProgress(budget);
    if (progress >= 100) return "bg-red-500";
    if (progress >= 80) return "bg-yellow-500";
    return "bg-green-500";
  };

  const columns = [
    { key: "name", header: "Nom", sortable: true },
    {
      key: "project_id",
      header: "Projet",
      render: (value) => getProjectName(value)
    },
    {
      key: "total_amount",
      header: "Budget total",
      sortable: true,
      render: (value) => `${value?.toLocaleString('fr-FR') || 0} €`
    },
    {
      key: "spent_amount",
      header: "Dépensé",
      sortable: true,
      render: (value) => `${value?.toLocaleString('fr-FR') || 0} €`
    },
    {
      key: "progress",
      header: "Progression",
      render: (value, budget) => {
        const progress = getBudgetProgress(budget);
        return (
          <div className="w-full bg-gray-200 rounded-full h-2.5">
            <div
              className={`h-2.5 rounded-full ${getBudgetStatusColor(budget)}`}
              style={{ width: `${progress}%` }}
            ></div>
          </div>
        );
      }
    },
    {
      key: "status",
      header: "Statut",
      sortable: true,
      render: (value) => STATUS_OPTIONS.find(option => option.value === value)?.label || value
    },
    {
      key: "end_date",
      header: "Échéance",
      sortable: true,
      render: (value) => value ? new Date(value).toLocaleDateString('fr-FR') : "-"
    }
  ];

  if (!canRead) {
    return (
      <AppLayout>
        <AccessNotice />
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Budgets" description="Gérer les budgets des projets et suivre les dépenses">
      <div className="space-y-6">
        

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <FormCard
            title={editingBudgetId ? "Modifier le budget" : "Nouveau budget"}
            onSubmit={handleSubmit}
            submitLabel={editingBudgetId ? "Mettre à jour" : "Créer"}
            onCancel={editingBudgetId ? handleCancel : undefined}
            isSubmitting={createBudget.isPending || updateBudget.isPending}
            canSubmit={canCreate || (editingBudgetId && canUpdate)}
          >
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nom *
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  rows={2}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Projet
                </label>
                <select
                  value={form.project_id}
                  onChange={(e) => setForm({ ...form, project_id: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Aucun projet spécifique</option>
                  {projects.map(project => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Budget total (€) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.total_amount}
                    onChange={(e) => setForm({ ...form, total_amount: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Dépensé (€)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.spent_amount}
                    onChange={(e) => setForm({ ...form, spent_amount: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Date de début
                  </label>
                  <input
                    type="date"
                    value={form.start_date}
                    onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Date de fin
                  </label>
                  <input
                    type="date"
                    value={form.end_date}
                    onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Statut
                </label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {STATUS_OPTIONS.map(option => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </FormCard>
        </div>

        <div className="lg:col-span-2">
          <Panel
            title="Budgets existants"
            description="Visualisez l'état des budgets et la consommation par projet."
          >
            <DataTable
              data={budgets}
              columns={columns}
              isLoading={budgetsLoading}
              onEdit={canUpdate ? handleEdit : undefined}
              onDelete={canDelete ? handleDelete : undefined}
              emptyMessage="Aucun budget trouvé"
            />
          </Panel>
        </div>
      </div>

      <ConfirmDialog
        isOpen={!!pendingDeleteBudget}
        title="Supprimer le budget"
        message={`Êtes-vous sûr de vouloir supprimer le budget "${pendingDeleteBudget?.name}" ? Cette action est irréversible.`}
        confirmLabel="Supprimer"
        cancelLabel="Annuler"
        onConfirm={confirmDelete}
        onCancel={() => setPendingDeleteBudget(null)}
        isLoading={deleteBudget.isPending}
        variant="danger"
      />
      </div>
    </AppLayout>
  );
}
