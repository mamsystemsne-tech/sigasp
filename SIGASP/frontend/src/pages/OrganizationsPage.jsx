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
  country: "",
  plan: "FREE",
  subscription_status: "ACTIVE"
};

const PLAN_OPTIONS = [
  { value: "FREE", label: "Gratuit" },
  { value: "BASIC", label: "Basique" },
  { value: "PREMIUM", label: "Premium" },
  { value: "ENTERPRISE", label: "Entreprise" }
];

const STATUS_OPTIONS = [
  { value: "ACTIVE", label: "Actif" },
  { value: "TRIAL", label: "Essai" },
  { value: "SUSPENDED", label: "Suspendu" },
  { value: "CANCELLED", label: "Annulé" }
];

export function OrganizationsPage() {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const [form, setForm] = useState(initialForm);
  const [editingOrganizationId, setEditingOrganizationId] = useState(null);
  const [pendingDeleteOrganization, setPendingDeleteOrganization] = useState(null);

  const canRead = hasPermission(user?.role, "organizations:read");
  const canCreate = hasPermission(user?.role, "organizations:create");
  const canUpdate = hasPermission(user?.role, "organizations:update");
  const canDelete = hasPermission(user?.role, "organizations:delete");

  const { data = [], isLoading } = useQuery({
    queryKey: ["organizations"],
    queryFn: async () => await http.get("/organizations"),
    enabled: canRead
  });

  const createOrganization = useMutation({
    mutationFn: async (payload) => await http.post("/organizations", payload),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["organizations"] });
      pushNotification({
        type: "success",
        message: "Organisation créée avec succès."
      });
      setForm(initialForm);
    },
    onError: (error) => {
      pushNotification({
        type: "error",
        message: error.response?.data?.error || "Erreur lors de la création de l'organisation."
      });
    }
  });

  const updateOrganization = useMutation({
    mutationFn: async ({ id, payload }) => await http.put(`/organizations/${id}`, payload),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["organizations"] });
      pushNotification({
        type: "success",
        message: "Organisation mise à jour avec succès."
      });
      setForm(initialForm);
      setEditingOrganizationId(null);
    },
    onError: (error) => {
      pushNotification({
        type: "error",
        message: error.response?.data?.error || "Erreur lors de la mise à jour de l'organisation."
      });
    }
  });

  const deleteOrganization = useMutation({
    mutationFn: async (id) => await http.raw.delete(`/organizations/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["organizations"] });
      pushNotification({
        type: "success",
        message: "Organisation supprimée avec succès."
      });
      setPendingDeleteOrganization(null);
    },
    onError: (error) => {
      pushNotification({
        type: "error",
        message: error.response?.data?.error || "Erreur lors de la suppression de l'organisation."
      });
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();

    if (editingOrganizationId) {
      updateOrganization.mutate({ id: editingOrganizationId, payload: form });
    } else {
      createOrganization.mutate(form);
    }
  };

  const handleEdit = (organization) => {
    setForm({
      name: organization.name,
      country: organization.country || "",
      plan: organization.plan,
      subscription_status: organization.subscription_status
    });
    setEditingOrganizationId(organization.id);
  };

  const handleCancel = () => {
    setForm(initialForm);
    setEditingOrganizationId(null);
  };

  const handleDelete = (organization) => {
    setPendingDeleteOrganization(organization);
  };

  const confirmDelete = () => {
    if (pendingDeleteOrganization) {
      deleteOrganization.mutate(pendingDeleteOrganization.id);
    }
  };

  const columns = [
    { key: "name", header: "Nom", sortable: true },
    { key: "country", header: "Pays", sortable: true },
    {
      key: "plan",
      header: "Plan",
      sortable: true,
      render: (value) => PLAN_OPTIONS.find(option => option.value === value)?.label || value
    },
    {
      key: "subscription_status",
      header: "Statut",
      sortable: true,
      render: (value) => STATUS_OPTIONS.find(option => option.value === value)?.label || value
    },
    {
      key: "created_at",
      header: "Créé le",
      sortable: true,
      render: (value) => new Date(value).toLocaleDateString('fr-FR')
    }
  ];

  if (!canRead) {
    return <AccessNotice />;
  }

  return (
    <div className="space-y-6">
      <AppLayout title="Organisations" description="Gérer les organisations et leurs abonnements">

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <FormCard
            title={editingOrganizationId ? "Modifier l'organisation" : "Nouvelle organisation"}
            onSubmit={handleSubmit}
            submitLabel={editingOrganizationId ? "Mettre à jour" : "Créer"}
            onCancel={editingOrganizationId ? handleCancel : undefined}
            isSubmitting={createOrganization.isPending || updateOrganization.isPending}
            canSubmit={canCreate || (editingOrganizationId && canUpdate)}
          >
            <div className="space-y-4">
              <div>
                <label htmlFor="organization-name" className="block text-sm font-medium text-gray-700 mb-1">
                  Nom *
                </label>
                <input
                  id="organization-name"
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="input-base"
                  required
                />
              </div>

              <div>
                <label htmlFor="organization-country" className="block text-sm font-medium text-gray-700 mb-1">
                  Pays
                </label>
                <input
                  id="organization-country"
                  type="text"
                  value={form.country}
                  onChange={(e) => setForm({ ...form, country: e.target.value })}
                  className="input-base"
                />
              </div>

              <div>
                <label htmlFor="organization-plan" className="block text-sm font-medium text-gray-700 mb-1">
                  Plan
                </label>
                <select
                  id="organization-plan"
                  value={form.plan}
                  onChange={(e) => setForm({ ...form, plan: e.target.value })}
                  className="input-base"
                >
                  {PLAN_OPTIONS.map(option => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="organization-status" className="block text-sm font-medium text-gray-700 mb-1">
                  Statut d'abonnement
                </label>
                <select
                  id="organization-status"
                  value={form.subscription_status}
                  onChange={(e) => setForm({ ...form, subscription_status: e.target.value })}
                  className="input-base"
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
            title="Organisations"
            description="Référentiel des organisations et de leurs plans d'abonnement."
          >
            <DataTable
              data={data}
              columns={columns}
              isLoading={isLoading}
              onEdit={canUpdate ? handleEdit : undefined}
              onDelete={canDelete ? handleDelete : undefined}
              emptyMessage="Aucune organisation trouvée"
            />
          </Panel>
        </div>
      </div>

      <ConfirmDialog
        isOpen={!!pendingDeleteOrganization}
        title="Supprimer l'organisation"
        message={`Êtes-vous sûr de vouloir supprimer l'organisation "${pendingDeleteOrganization?.name}" ? Cette action est irréversible.`}
        confirmLabel="Supprimer"
        cancelLabel="Annuler"
        onConfirm={confirmDelete}
        onCancel={() => setPendingDeleteOrganization(null)}
        isLoading={deleteOrganization.isPending}
        variant="danger"
      />
      </AppLayout>
    </div>
  );
}
