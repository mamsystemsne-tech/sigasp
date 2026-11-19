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
  location: "",
  is_active: true
};

export function WarehousesPage() {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const [form, setForm] = useState(initialForm);
  const [editingWarehouseId, setEditingWarehouseId] = useState(null);
  const [pendingDeleteWarehouse, setPendingDeleteWarehouse] = useState(null);

  const canRead = hasPermission(user?.role, "warehouses:read");
  const canCreate = hasPermission(user?.role, "warehouses:create");
  const canUpdate = hasPermission(user?.role, "warehouses:update");
  const canDelete = hasPermission(user?.role, "warehouses:delete");

  const { data = [], isLoading } = useQuery({
    queryKey: ["warehouses"],
    queryFn: async () => await http.get("/warehouses"),
    enabled: canRead
  });

  const createWarehouse = useMutation({
    mutationFn: async (payload) => await http.post("/warehouses", payload),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["warehouses"] });
      pushNotification({
        type: "success",
        message: "Entrepôt créé avec succès."
      });
      setForm(initialForm);
    },
    onError: (error) => {
      pushNotification({
        type: "error",
        message: error.response?.data?.error || "Erreur lors de la création de l'entrepôt."
      });
    }
  });

  const updateWarehouse = useMutation({
    mutationFn: async ({ id, payload }) => await http.put(`/warehouses/${id}`, payload),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["warehouses"] });
      pushNotification({
        type: "success",
        message: "Entrepôt mis à jour avec succès."
      });
      setForm(initialForm);
      setEditingWarehouseId(null);
    },
    onError: (error) => {
      pushNotification({
        type: "error",
        message: error.response?.data?.error || "Erreur lors de la mise à jour de l'entrepôt."
      });
    }
  });

  const deleteWarehouse = useMutation({
    mutationFn: async (id) => await http.raw.delete(`/warehouses/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["warehouses"] });
      pushNotification({
        type: "success",
        message: "Entrepôt supprimé avec succès."
      });
      setPendingDeleteWarehouse(null);
    },
    onError: (error) => {
      pushNotification({
        type: "error",
        message: error.response?.data?.error || "Erreur lors de la suppression de l'entrepôt."
      });
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();

    if (editingWarehouseId) {
      updateWarehouse.mutate({ id: editingWarehouseId, payload: form });
    } else {
      createWarehouse.mutate(form);
    }
  };

  const handleEdit = (warehouse) => {
    setForm({
      name: warehouse.name,
      location: warehouse.location || "",
      is_active: warehouse.is_active ?? true
    });
    setEditingWarehouseId(warehouse.id);
  };

  const handleCancel = () => {
    setForm(initialForm);
    setEditingWarehouseId(null);
  };

  const handleDelete = (warehouse) => {
    setPendingDeleteWarehouse(warehouse);
  };

  const confirmDelete = () => {
    if (pendingDeleteWarehouse) {
      deleteWarehouse.mutate(pendingDeleteWarehouse.id);
    }
  };

  const columns = [
    { key: "name", header: "Nom", sortable: true },
    { key: "location", header: "Emplacement", sortable: true },
    {
      key: "is_active",
      header: "Statut",
      sortable: true,
      render: (value) => value ? "Actif" : "Inactif"
    },
    {
      key: "created_at",
      header: "Créé le",
      sortable: true,
      render: (value) => value ? new Date(value).toLocaleDateString('fr-FR') : "-"
    }
  ];

  if (!canRead) {
    return <AccessNotice />;
  }

  return (
    <div className="space-y-6">
      <AppLayout title="Entrepôts" description="Gérer les entrepôts et leurs emplacements">

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <FormCard
            title={editingWarehouseId ? "Modifier l'entrepôt" : "Nouvel entrepôt"}
            onSubmit={handleSubmit}
            submitLabel={editingWarehouseId ? "Mettre à jour" : "Créer"}
            onCancel={editingWarehouseId ? handleCancel : undefined}
            isSubmitting={createWarehouse.isPending || updateWarehouse.isPending}
            canSubmit={canCreate || (editingWarehouseId && canUpdate)}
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
                  Emplacement *
                </label>
                <input
                  type="text"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                    className="mr-2"
                  />
                  <span className="text-sm font-medium text-gray-700">Actif</span>
                </label>
              </div>
            </div>
          </FormCard>
        </div>

        <div className="lg:col-span-2">
          <Panel title="Entrepôts" description="Liste des entrepôts et de leur statut actuel.">
            <DataTable
              data={data}
              columns={columns}
              isLoading={isLoading}
              onEdit={canUpdate ? handleEdit : undefined}
              onDelete={canDelete ? handleDelete : undefined}
              emptyMessage="Aucun entrepôt trouvé"
            />
          </Panel>
        </div>
      </div>

      <ConfirmDialog
        isOpen={!!pendingDeleteWarehouse}
        title="Supprimer l'entrepôt"
        message={`Êtes-vous sûr de vouloir supprimer l'entrepôt "${pendingDeleteWarehouse?.name}" ? Cette action est irréversible.`}
        confirmLabel="Supprimer"
        cancelLabel="Annuler"
        onConfirm={confirmDelete}
        onCancel={() => setPendingDeleteWarehouse(null)}
        isLoading={deleteWarehouse.isPending}
        variant="danger"
      />
      </AppLayout>
    </div>
  );
}
