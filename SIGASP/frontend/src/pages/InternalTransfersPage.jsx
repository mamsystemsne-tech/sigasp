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
  from_warehouse_id: "",
  to_warehouse_id: "",
  product_id: "",
  quantity: "1",
  notes: ""
};

const STATUS_OPTIONS = [
  { value: "PENDING", label: "En attente" },
  { value: "EXECUTED", label: "Exécuté" },
  { value: "CANCELLED", label: "Annulé" }
];

export function InternalTransfersPage() {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const [form, setForm] = useState(initialForm);
  const [pendingExecuteTransfer, setPendingExecuteTransfer] = useState(null);
  const [pendingCancelTransfer, setPendingCancelTransfer] = useState(null);

  const canRead = hasPermission(user?.role, "internal-transfers:read");
  const canCreate = hasPermission(user?.role, "internal-transfers:create");
  const canExecute = hasPermission(user?.role, "internal-transfers:execute");

  const { data: transfers = [], isLoading: transfersLoading } = useQuery({
    queryKey: ["internal-transfers"],
    queryFn: async () => await http.get("/internal-transfers"),
    enabled: canRead
  });

  const { data: warehouses = [] } = useQuery({
    queryKey: ["warehouses"],
    queryFn: async () => await http.get("/warehouses"),
    enabled: canRead
  });

  const { data: products = [] } = useQuery({
    queryKey: ["products"],
    queryFn: async () => await http.get("/products"),
    enabled: canRead
  });

  const createTransfer = useMutation({
    mutationFn: async (payload) => await http.post("/internal-transfers", payload),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["internal-transfers"] });
      pushNotification({
        type: "success",
        message: "Transfert interne créé avec succès."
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

  const executeTransfer = useMutation({
    mutationFn: async (id) => await http.post(`/internal-transfers/${id}/execute`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["internal-transfers"] });
      pushNotification({
        type: "success",
        message: "Transfert exécuté avec succès."
      });
      setPendingExecuteTransfer(null);
    },
    onError: (error) => {
      pushNotification({
        type: "error",
        message: error.response?.data?.error || "Erreur lors de l'exécution du transfert."
      });
    }
  });

  const cancelTransfer = useMutation({
    mutationFn: async (id) => await http.post(`/internal-transfers/${id}/cancel`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["internal-transfers"] });
      pushNotification({
        type: "success",
        message: "Transfert annulé avec succès."
      });
      setPendingCancelTransfer(null);
    },
    onError: (error) => {
      pushNotification({
        type: "error",
        message: error.response?.data?.error || "Erreur lors de l'annulation du transfert."
      });
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    createTransfer.mutate({
      ...form,
      quantity: parseInt(form.quantity)
    });
  };

  const handleExecute = (transfer) => {
    setPendingExecuteTransfer(transfer);
  };

  const handleCancel = (transfer) => {
    setPendingCancelTransfer(transfer);
  };

  const confirmExecute = () => {
    if (pendingExecuteTransfer) {
      executeTransfer.mutate(pendingExecuteTransfer.id);
    }
  };

  const confirmCancel = () => {
    if (pendingCancelTransfer) {
      cancelTransfer.mutate(pendingCancelTransfer.id);
    }
  };

  const getWarehouseName = (id) => {
    const warehouse = warehouses.find(w => w.id === id);
    return warehouse ? warehouse.name : `Entrepôt ${id}`;
  };

  const getProductName = (id) => {
    const product = products.find(p => p.id === id);
    return product ? product.name : `Produit ${id}`;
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
      key: "product_id",
      header: "Produit",
      render: (value) => getProductName(value)
    },
    { key: "quantity", header: "Quantité", sortable: true },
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

    if (transfer.status === "PENDING" && canExecute) {
      actions.push({
        label: "Exécuter",
        onClick: () => handleExecute(transfer),
        variant: "primary"
      });
      actions.push({
        label: "Annuler",
        onClick: () => handleCancel(transfer),
        variant: "danger"
      });
    }

    return actions;
  };

  if (!canRead) {
    return (
      <AppLayout title="Transferts internes" description="Gérer les transferts de stock entre entrepôts">
        <AccessNotice />
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Transferts internes" description="Gérer les transferts de stock entre entrepôts">
      <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <FormCard
            title="Nouveau transfert interne"
            onSubmit={handleSubmit}
            submitLabel="Créer le transfert"
            isSubmitting={createTransfer.isPending}
            canSubmit={canCreate}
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
                  Produit *
                </label>
                <select
                  value={form.product_id}
                  onChange={(e) => setForm({ ...form, product_id: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">Sélectionner un produit</option>
                  {products.map(product => (
                    <option key={product.id} value={product.id}>
                      {product.name} ({product.sku})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Quantité *
                </label>
                <input
                  type="number"
                  min="1"
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: e.target.value })}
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
                  rows={2}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </FormCard>
        </div>

        <div className="lg:col-span-2">
          <Panel
            title="Transferts internes"
            description="Consultation des transferts entre entrepôts avec statut et quantité."
          >
            <DataTable
              data={transfers}
              columns={columns}
              isLoading={transfersLoading}
              getRowActions={getRowActions}
              emptyMessage="Aucun transfert interne trouvé"
            />
          </Panel>
        </div>
      </div>

      <ConfirmDialog
        isOpen={!!pendingExecuteTransfer}
        title="Exécuter le transfert"
        message={`Êtes-vous sûr de vouloir exécuter le transfert de ${pendingExecuteTransfer?.quantity} unités ?`}
        confirmLabel="Exécuter"
        cancelLabel="Annuler"
        onConfirm={confirmExecute}
        onCancel={() => setPendingExecuteTransfer(null)}
        isLoading={executeTransfer.isPending}
        variant="primary"
      />

      <ConfirmDialog
        isOpen={!!pendingCancelTransfer}
        title="Annuler le transfert"
        message={`Êtes-vous sûr de vouloir annuler ce transfert ?`}
        confirmLabel="Annuler le transfert"
        cancelLabel="Annuler"
        onConfirm={confirmCancel}
        onCancel={() => setPendingCancelTransfer(null)}
        isLoading={cancelTransfer.isPending}
        variant="danger"
      />
      </div>
    </AppLayout>
  );
}
