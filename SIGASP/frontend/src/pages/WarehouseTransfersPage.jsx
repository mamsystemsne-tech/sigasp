import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AccessNotice } from "../components/AccessNotice";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { DataTable } from "../components/DataTable";
import { FormCard } from "../components/FormCard";
import { Panel } from "../components/Panel";
import AppLayout from "../layouts/AppLayout";
import { http } from "../services/httpClient";
import { hasPermission } from "../services/rbac";
import { useAuthStore } from "../store/authStore";
import { pushNotification } from "../store/notificationStore";

const initialForm = {
  from_warehouse_id: "",
  to_warehouse_id: "",
  transfer_date: new Date().toISOString().split('T')[0],
  notes: "",
  items: []
};

const STATUS_OPTIONS = [
  { value: "DRAFT", label: "Brouillon" },
  { value: "PENDING", label: "En attente" },
  { value: "APPROVED", label: "Approuvé" },
  { value: "IN_TRANSIT", label: "En transit" },
  { value: "COMPLETED", label: "Terminé" },
  { value: "CANCELLED", label: "Annulé" }
];

export function WarehouseTransfersPage() {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const [form, setForm] = useState(initialForm);
  const [editingTransferId, setEditingTransferId] = useState(null);
  const [pendingDeleteTransfer, setPendingDeleteTransfer] = useState(null);
  const [pendingApproveTransfer, setPendingApproveTransfer] = useState(null);

  const canRead = hasPermission(user?.role, "warehouse-transfers:read");
  const canCreate = hasPermission(user?.role, "warehouse-transfers:create");
  const canUpdate = hasPermission(user?.role, "warehouse-transfers:update");
  const canDelete = hasPermission(user?.role, "warehouse-transfers:delete");
  const canApprove = hasPermission(user?.role, "warehouse-transfers:approve");

  const { data: transfers = [], isLoading: transfersLoading } = useQuery({
    queryKey: ["warehouse-transfers"],
    queryFn: async () => await http.get("/warehouse-transfers"),
    enabled: canRead
  });

  const { data: warehouses = [] } = useQuery({
    queryKey: ["warehouses"],
    queryFn: async () => await http.get("/warehouses"),
    enabled: canRead
  });

  const createTransfer = useMutation({
    mutationFn: async (payload) => await http.post("/warehouse-transfers", payload),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["warehouse-transfers"] });
      pushNotification({
        type: "success",
        message: "Transfert entre entrepôts créé avec succès."
      });
      setForm(initialForm);
    },
    onError: (error) => {
      pushNotification({
        type: "error",
        message: error.response?.data?.error || "Erreur lors de la création du transfert."
      });
    }
  });

  const updateTransfer = useMutation({
    mutationFn: async ({ id, payload }) => await http.put(`/warehouse-transfers/${id}`, payload),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["warehouse-transfers"] });
      pushNotification({
        type: "success",
        message: "Transfert mis à jour avec succès."
      });
      setForm(initialForm);
      setEditingTransferId(null);
    },
    onError: (error) => {
      pushNotification({
        type: "error",
        message: error.response?.data?.error || "Erreur lors de la mise à jour du transfert."
      });
    }
  });

  const deleteTransfer = useMutation({
    mutationFn: async (id) => await http.raw.delete(`/warehouse-transfers/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["warehouse-transfers"] });
      pushNotification({
        type: "success",
        message: "Transfert supprimé avec succès."
      });
      setPendingDeleteTransfer(null);
    },
    onError: (error) => {
      pushNotification({
        type: "error",
        message: error.response?.data?.error || "Erreur lors de la suppression du transfert."
      });
    }
  });

  const approveTransfer = useMutation({
    mutationFn: async (id) => await http.post(`/warehouse-transfers/${id}/approve`, { approved_by: user.id }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["warehouse-transfers"] });
      pushNotification({
        type: "success",
        message: "Transfert approuvé avec succès."
      });
      setPendingApproveTransfer(null);
    },
    onError: (error) => {
      pushNotification({
        type: "error",
        message: error.response?.data?.error || "Erreur lors de l'approbation du transfert."
      });
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();

    if (editingTransferId) {
      updateTransfer.mutate({ id: editingTransferId, payload: form });
    } else {
      createTransfer.mutate(form);
    }
  };

  const handleEdit = (transfer) => {
    setForm({
      from_warehouse_id: transfer.from_warehouse_id || "",
      to_warehouse_id: transfer.to_warehouse_id || "",
      transfer_date: transfer.transfer_date ? new Date(transfer.transfer_date).toISOString().split('T')[0] : "",
      notes: transfer.notes || "",
      items: transfer.items || []
    });
    setEditingTransferId(transfer.id);
  };

  const handleCancel = () => {
    setForm(initialForm);
    setEditingTransferId(null);
  };

  const handleDelete = (transfer) => {
    setPendingDeleteTransfer(transfer);
  };

  const handleApprove = (transfer) => {
    setPendingApproveTransfer(transfer);
  };

  const confirmDelete = () => {
    if (pendingDeleteTransfer) {
      deleteTransfer.mutate(pendingDeleteTransfer.id);
    }
  };

  const confirmApprove = () => {
    if (pendingApproveTransfer) {
      approveTransfer.mutate(pendingApproveTransfer.id);
    }
  };

  const getWarehouseName = (id) => {
    const warehouse = warehouses.find(w => w.id === id);
    return warehouse ? warehouse.name : `Entrepôt ${id}`;
  };

  const columns = [
    {
      key: "from_warehouse_id",
      header: "Entrepôt source",
      render: (value) => getWarehouseName(value)
    },
    {
      key: "to_warehouse_id",
      header: "Entrepôt destination",
      render: (value) => getWarehouseName(value)
    },
    {
      key: "transfer_date",
      header: "Date de transfert",
      sortable: true,
      render: (value) => value ? new Date(value).toLocaleDateString('fr-FR') : "-"
    },
    {
      key: "status",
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

  const getRowActions = (transfer) => {
    const actions = [];

    if (canUpdate && (transfer.status === "DRAFT" || transfer.status === "PENDING")) {
      actions.push({
        label: "Modifier",
        onClick: () => handleEdit(transfer),
        variant: "secondary"
      });
    }

    if (canApprove && transfer.status === "PENDING") {
      actions.push({
        label: "Approuver",
        onClick: () => handleApprove(transfer),
        variant: "primary"
      });
    }

    if (canDelete && (transfer.status === "DRAFT" || transfer.status === "PENDING")) {
      actions.push({
        label: "Supprimer",
        onClick: () => handleDelete(transfer),
        variant: "danger"
      });
    }

    return actions;
  };

  if (!canRead) {
    return <AccessNotice />;
  }

  return (
    <div className="space-y-6">
      <AppLayout title="Transferts entre entrepôts" description="Gérer les transferts de stock entre différents entrepôts">

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <FormCard
            title={editingTransferId ? "Modifier le transfert" : "Nouveau transfert"}
            onSubmit={handleSubmit}
            submitLabel={editingTransferId ? "Mettre à jour" : "Créer"}
            onCancel={editingTransferId ? handleCancel : undefined}
            isSubmitting={createTransfer.isPending || updateTransfer.isPending}
            canSubmit={canCreate || (editingTransferId && canUpdate)}
          >
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Entrepôt source *
                </label>
                <select
                  value={form.from_warehouse_id}
                  onChange={(e) => setForm({ ...form, from_warehouse_id: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">Sélectionner un entrepôt</option>
                  {warehouses.filter(w => w.is_active).map(warehouse => (
                    <option key={warehouse.id} value={warehouse.id}>
                      {warehouse.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Entrepôt destination *
                </label>
                <select
                  value={form.to_warehouse_id}
                  onChange={(e) => setForm({ ...form, to_warehouse_id: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">Sélectionner un entrepôt</option>
                  {warehouses.filter(w => w.is_active && w.id !== form.from_warehouse_id).map(warehouse => (
                    <option key={warehouse.id} value={warehouse.id}>
                      {warehouse.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Date de transfert *
                </label>
                <input
                  type="date"
                  value={form.transfer_date}
                  onChange={(e) => setForm({ ...form, transfer_date: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Notes
                </label>
                <textarea
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </FormCard>
        </div>

        <div className="lg:col-span-2">
          <Panel title="Transferts" description="Transferts inter-entrepôts et actions disponibles.">
            <DataTable
              data={transfers}
              columns={columns}
              isLoading={transfersLoading}
              getRowActions={getRowActions}
              emptyMessage="Aucun transfert entre entrepôts trouvé"
            />
          </Panel>
        </div>
      </div>

      <ConfirmDialog
        isOpen={!!pendingDeleteTransfer}
        title="Supprimer le transfert"
        message={`Êtes-vous sûr de vouloir supprimer ce transfert entre entrepôts ?`}
        confirmLabel="Supprimer"
        cancelLabel="Annuler"
        onConfirm={confirmDelete}
        onCancel={() => setPendingDeleteTransfer(null)}
        isLoading={deleteTransfer.isPending}
        variant="danger"
      />

      <ConfirmDialog
        isOpen={!!pendingApproveTransfer}
        title="Approuver le transfert"
        message={`Êtes-vous sûr de vouloir approuver ce transfert entre entrepôts ?`}
        confirmLabel="Approuver"
        cancelLabel="Annuler"
        onConfirm={confirmApprove}
        onCancel={() => setPendingApproveTransfer(null)}
        isLoading={approveTransfer.isPending}
        variant="primary"
      />
      </AppLayout>
    </div>
  );
}
