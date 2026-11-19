import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AccessNotice } from "../components/AccessNotice";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { DataTable } from "../components/DataTable";
import { DetailPanel } from "../components/DetailPanel";
import { FormCard } from "../components/FormCard";
import AppLayout from "../layouts/AppLayout";
import { Panel } from "../components/Panel";
import { StatCard } from "../components/StatCard";
import { http } from "../services/httpClient";
import { runOfflineCapableMutation } from "../services/offlineMutation";
import { hasPermission } from "../services/rbac";
import { useAuthStore } from "../store/authStore";
import { pushNotification } from "../store/notificationStore";

const initialForm = {
  reference: "",
  supplierId: "",
  expectedDate: "",
  notes: "",
  productId: "",
  quantity: "1",
  unitPrice: "0",
  status: "PENDING"
};

const currencyFormatter = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR"
});

function formatCurrency(value) {
  return currencyFormatter.format(Number(value || 0));
}

function formatDate(value) {
  if (!value) {
    return "-";
  }

  return new Date(value).toLocaleDateString("fr-FR");
}

export function PurchasesPage() {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const [form, setForm] = useState(initialForm);
  const [editingPurchaseId, setEditingPurchaseId] = useState(null);
  const [selectedPurchaseId, setSelectedPurchaseId] = useState(null);
  const [pendingDeletePurchase, setPendingDeletePurchase] = useState(null);
  const [receiveQuantities, setReceiveQuantities] = useState({});

  const canRead = hasPermission(user?.role, "purchases:read");
  const canCreate = hasPermission(user?.role, "purchases:create");
  const canUpdate = hasPermission(user?.role, "purchases:update");
  const canDelete = hasPermission(user?.role, "purchases:delete");
  const canReceive = hasPermission(user?.role, "purchases:receive");

  const { data = [], isLoading } = useQuery({
    queryKey: ["purchases"],
    queryFn: async () => await http.get("/purchases"),
    enabled: canRead
  });

  const { data: suppliers = [] } = useQuery({
    queryKey: ["suppliers"],
    queryFn: async () => await http.get("/suppliers"),
    enabled: canRead || canCreate || canUpdate
  });

  const { data: products = [] } = useQuery({
    queryKey: ["products"],
    queryFn: async () => await http.get("/products"),
    enabled: canRead || canCreate || canUpdate
  });

  const { data: purchaseDetails, isLoading: isPurchaseDetailsLoading } = useQuery({
    queryKey: ["purchase", selectedPurchaseId],
    queryFn: async () => await http.get(`/purchases/${selectedPurchaseId}`),
    enabled: canRead && Boolean(selectedPurchaseId)
  });

  const selectedProduct = useMemo(
    () => products.find((product) => String(product.id) === String(form.productId)),
    [products, form.productId]
  );

  const stats = useMemo(() => {
    const total = data.length;
    const pending = data.filter((purchase) => purchase.status === "PENDING").length;
    const partial = data.filter((purchase) => purchase.status === "PARTIALLY_RECEIVED").length;
    const received = data.filter((purchase) => purchase.status === "RECEIVED").length;
    const cancelled = data.filter((purchase) => purchase.status === "CANCELLED").length;
    const overdue = data.filter((purchase) => {
      if (purchase.status === "RECEIVED" || purchase.status === "CANCELLED") {
        return false;
      }

      const expected = purchase.expectedDate ? new Date(purchase.expectedDate) : null;
      if (!expected || Number.isNaN(expected.getTime())) {
        return false;
      }

      return expected < new Date();
    }).length;
    const pendingAmount = data
      .filter((purchase) => purchase.status !== "RECEIVED" && purchase.status !== "CANCELLED")
      .reduce((sum, purchase) => sum + Number(purchase.totalAmount || 0), 0);

    return {
      total,
      pending,
      partial,
      received,
      cancelled,
      overdue,
      pendingAmount,
      completionRate: total ? Math.round((received / total) * 100) : 0
    };
  }, [data]);

  const createPurchase = useMutation({
    mutationFn: async (payload) =>
      runOfflineCapableMutation({
        request: async () => await http.post("/purchases", payload),
        queueTableName: "purchases",
        queuePayload: payload,
        successMessage: "Commande d'achat creee avec succes.",
        queuedMessage: "Commande mise en attente localement pour synchronisation."
      }),
    onSuccess: (result) => {
      pushNotification({ type: result.status, title: "Achats", message: result.message });
      setForm(initialForm);
      queryClient.invalidateQueries({ queryKey: ["purchases"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error) => {
      pushNotification({ type: "error", title: "Achats", message: error.message });
    }
  });

  const updatePurchase = useMutation({
    mutationFn: async ({ id, payload }) =>
      runOfflineCapableMutation({
        request: async () => await http.patch(`/purchases/${id}`, payload),
        queueTableName: "purchases",
        queueOperation: "UPDATE",
        queuePayload: payload,
        queueRecordId: id,
        successMessage: "Commande d'achat mise a jour avec succes.",
        queuedMessage: "Modification de la commande mise en attente localement pour synchronisation."
      }),
    onSuccess: () => {
      pushNotification({
        type: "success",
        title: "Achats",
        message: "Commande mise a jour avec succes."
      });
      setForm(initialForm);
      setEditingPurchaseId(null);
      queryClient.invalidateQueries({ queryKey: ["purchases"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error) => {
      pushNotification({ type: "error", title: "Achats", message: error.message });
    }
  });

  const deletePurchase = useMutation({
    mutationFn: async (id) =>
      runOfflineCapableMutation({
        request: async () => await http.delete(`/purchases/${id}`),
        queueTableName: "purchases",
        queueOperation: "DELETE",
        queuePayload: { id },
        queueRecordId: id,
        successMessage: "Commande d'achat supprimee avec succes.",
        queuedMessage: "Suppression de la commande mise en attente localement pour synchronisation."
      }),
    onSuccess: () => {
      pushNotification({
        type: "success",
        title: "Achats",
        message: "Commande supprimee avec succes."
      });
      if (editingPurchaseId) {
        setForm(initialForm);
        setEditingPurchaseId(null);
      }
      setPendingDeletePurchase(null);
      if (selectedPurchaseId) {
        setSelectedPurchaseId(null);
      }
      queryClient.invalidateQueries({ queryKey: ["purchases"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error) => {
      pushNotification({ type: "error", title: "Achats", message: error.message });
    }
  });

  const receivePurchase = useMutation({
    mutationFn: async ({ id, payload }) => await http.post(`/purchases/${id}/receive`, payload),
    onSuccess: () => {
      pushNotification({
        type: "success",
        title: "Achats",
        message: "Reception enregistree avec succes."
      });
      setReceiveQuantities({});
      queryClient.invalidateQueries({ queryKey: ["purchases"] });
      queryClient.invalidateQueries({ queryKey: ["purchase", selectedPurchaseId] });
      queryClient.invalidateQueries({ queryKey: ["stock-entries"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error) => {
      pushNotification({ type: "error", title: "Achats", message: error.message });
    }
  });

  function resetForm() {
    setForm(initialForm);
    setEditingPurchaseId(null);
  }

  async function startEditing(purchase) {
    try {
      const details = await http.get(`/purchases/${purchase.id}`);
      const item = details.items?.[0];

      setEditingPurchaseId(details.id);
      setSelectedPurchaseId(details.id);
      setReceiveQuantities({});
      setForm({
        reference: details.reference || "",
        supplierId: String(details.supplierId || ""),
        expectedDate: details.expectedDate || "",
        notes: details.notes || "",
        productId: String(item?.productId || ""),
        quantity: String(item?.quantity || "1"),
        unitPrice: String(item?.unitPrice || "0"),
        status: details.status || "PENDING"
      });
    } catch (error) {
      pushNotification({ type: "error", title: "Achats", message: error.message });
    }
  }

  function handleReceiveSubmit() {
    if (!purchaseDetails?.items?.length) {
      return;
    }

    const items = purchaseDetails.items
      .map((item) => ({
        itemId: item.id,
        quantity: Number(receiveQuantities[item.id] || 0)
      }))
      .filter((item) => item.quantity > 0);

    if (!items.length) {
      pushNotification({
        type: "error",
        title: "Achats",
        message: "Saisis au moins une quantite a recevoir."
      });
      return;
    }

    receivePurchase.mutate({
      id: purchaseDetails.id,
      payload: { items }
    });
  }

  function handleDelete() {
    if (!pendingDeletePurchase) {
      return;
    }

    deletePurchase.mutate(pendingDeletePurchase.id);
  }

  function handleSubmit(event) {
    event.preventDefault();

    const payload = {
      supplierId: Number(form.supplierId),
      expectedDate: form.expectedDate || null,
      notes: form.notes.trim() || null,
      items: [
        {
          productId: Number(form.productId),
          quantity: Number(form.quantity),
          unitPrice: Number(form.unitPrice || selectedProduct?.unitPrice || 0)
        }
      ]
    };

    if (editingPurchaseId) {
      updatePurchase.mutate({
        id: editingPurchaseId,
        payload: {
          expectedDate: payload.expectedDate,
          notes: payload.notes,
          status: form.status || "PENDING",
          items: payload.items
        }
      });
      return;
    }

    createPurchase.mutate({
      reference: form.reference.trim(),
      ...payload
    });
  }

  if (!canRead) {
    return (
      <AppLayout title="Achats" description="Creation des commandes d'achat et suivi de leur statut de reception.">
        <AccessNotice message="Votre role ne permet pas de consulter les commandes d'achat." />
      </AppLayout>
    );
  }

  const columns = [
    { key: "reference", label: "Reference" },
    { key: "supplierName", label: "Fournisseur" },
    { key: "status", label: "Statut" },
    { key: "totalAmount", label: "Montant", render: (row) => formatCurrency(row.totalAmount) },
    { key: "expectedDate", label: "Date prevue", render: (row) => formatDate(row.expectedDate) },
    {
      key: "actions",
      label: "Actions",
      render: (row) => (
        <div className="flex gap-2">
          <button
            type="button"
            className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700"
            onClick={() => setSelectedPurchaseId(row.id)}
          >
            Details
          </button>
          {canUpdate ? (
            <button
              type="button"
              className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700"
              onClick={() => startEditing(row)}
            >
              Modifier
            </button>
          ) : null}
          {canDelete ? (
            <button
              type="button"
              className="rounded-full border border-red-200 px-3 py-1 text-xs font-medium text-red-700"
              onClick={() => setPendingDeletePurchase(row)}
            >
              Supprimer
            </button>
          ) : null}
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <AppLayout title="Achats" description="Creation des commandes d'achat et suivi de leur statut de reception.">

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <StatCard label="Commandes totales" value={stats.total} accent="bg-ink" />
        <StatCard label="En attente" value={stats.pending} accent="bg-slate-400" />
        <StatCard label="Partiellement reçues" value={stats.partial} accent="bg-amber-500" />
        <StatCard label="Reçues" value={stats.received} accent="bg-emerald-500" />
        <StatCard label="En retard" value={stats.overdue} accent="bg-red-500" />
        <StatCard label="Taux de réception" value={`${stats.completionRate}%`} accent="bg-ocean" />
      </div>

      {selectedPurchaseId ? (
        <DetailPanel
          eyebrow="Commande selectionnee"
          title={purchaseDetails?.reference || "Chargement de la commande"}
          description="Vue de detail pour verifier le fournisseur, le statut, la ligne de commande et le montant avant modification ou suppression."
          onClose={() => {
            setSelectedPurchaseId(null);
            setReceiveQuantities({});
          }}
        >
          {isPurchaseDetailsLoading || !purchaseDetails ? (
            <div className="text-sm text-slate-500">Chargement des details de la commande...</div>
          ) : (
            <div className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Reference</p>
                  <p className="mt-2 text-sm font-semibold text-ink">{purchaseDetails.reference}</p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Fournisseur</p>
                  <p className="mt-2 text-sm font-semibold text-ink">{purchaseDetails.supplierName}</p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Statut</p>
                  <p className="mt-2 text-sm font-semibold text-ink">{purchaseDetails.status}</p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Montant</p>
                  <p className="mt-2 text-sm font-semibold text-ink">{formatCurrency(purchaseDetails.totalAmount)}</p>
                </div>
              </div>

              <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
                <div className="rounded-[24px] border border-slate-100 p-5">
                  <h3 className="font-display text-lg font-semibold text-ink">Lignes de commande</h3>
                  <div className="mt-4 space-y-3">
                    {purchaseDetails.items?.length ? (
                      purchaseDetails.items.map((item) => (
                        <div
                          key={item.id}
                          className="rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3"
                        >
                          <p className="text-sm font-semibold text-ink">
                            {item.productSku} - {item.productName}
                          </p>
                          <p className="mt-1 text-sm text-slate-500">
                            Quantite: {item.quantity} | Recu: {item.receivedQuantity} | PU: {item.unitPrice}
                          </p>
                          {canReceive ? (
                            <div className="mt-3">
                              <label className="text-xs uppercase tracking-[0.2em] text-slate-400">
                                Receptionner maintenant
                              </label>
                              <input
                                className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm"
                                type="number"
                                min="0"
                                max={Math.max(Number(item.quantity) - Number(item.receivedQuantity), 0)}
                                value={receiveQuantities[item.id] ?? ""}
                                onChange={(event) =>
                                  setReceiveQuantities((current) => ({
                                    ...current,
                                    [item.id]: event.target.value
                                  }))
                                }
                                placeholder={`Reste a recevoir: ${
                                  Number(item.quantity) - Number(item.receivedQuantity)
                                }`}
                              />
                            </div>
                          ) : null}
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-slate-500">Aucune ligne disponible.</p>
                    )}
                  </div>
                </div>

                <div className="rounded-[24px] border border-amber-100 bg-amber-50/60 p-5">
                  <h3 className="font-display text-lg font-semibold text-ink">Operation sensible</h3>
                  <p className="mt-3 text-sm leading-6 text-slate-600">
                    La suppression n'est possible que si la commande est encore en attente. Verifie le statut
                    et le montant avant de confirmer.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    {canUpdate ? (
                      <button
                        type="button"
                        className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
                        onClick={() => startEditing(purchaseDetails)}
                      >
                        Modifier cette commande
                      </button>
                    ) : null}
                    {canReceive ? (
                      <button
                        type="button"
                        className="rounded-full bg-teal-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
                        onClick={handleReceiveSubmit}
                        disabled={
                          receivePurchase.isPending ||
                          purchaseDetails.status === "RECEIVED" ||
                          !purchaseDetails.items?.some(
                            (item) => Number(item.quantity) > Number(item.receivedQuantity)
                          )
                        }
                      >
                        {receivePurchase.isPending ? "Reception..." : "Enregistrer une reception"}
                      </button>
                    ) : null}
                    {canDelete ? (
                      <button
                        type="button"
                        className="rounded-full bg-red-600 px-4 py-2 text-sm font-medium text-white"
                        onClick={() => setPendingDeletePurchase(purchaseDetails)}
                      >
                        Demander la suppression
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          )}
        </DetailPanel>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        {canCreate || editingPurchaseId ? (
          <FormCard
            title={editingPurchaseId ? "Modifier la commande" : "Nouvelle commande"}
            description="Utiliser une reference au format PUR-AAAA-0000. Cette interface edite une ligne principale par commande pour rester simple et rapide."
          >
            <form className="space-y-4" onSubmit={handleSubmit}>
              <div className="grid gap-4 md:grid-cols-2">
                <input
                  className="rounded-2xl border border-slate-200 px-4 py-3"
                  placeholder="PUR-2026-0001"
                  value={form.reference}
                  onChange={(event) => setForm({ ...form, reference: event.target.value })}
                  disabled={Boolean(editingPurchaseId)}
                />
                <input
                  className="rounded-2xl border border-slate-200 px-4 py-3"
                  type="date"
                  value={form.expectedDate}
                  onChange={(event) => setForm({ ...form, expectedDate: event.target.value })}
                />
                <select
                  className="rounded-2xl border border-slate-200 px-4 py-3 md:col-span-2"
                  value={form.supplierId}
                  onChange={(event) => setForm({ ...form, supplierId: event.target.value })}
                >
                  <option value="">Choisir un fournisseur</option>
                  {suppliers.map((supplier) => (
                    <option key={supplier.id} value={supplier.id}>
                      {supplier.code} - {supplier.name}
                    </option>
                  ))}
                </select>
                <select
                  className="rounded-2xl border border-slate-200 px-4 py-3 md:col-span-2"
                  value={form.productId}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      productId: event.target.value,
                      unitPrice: String(
                        products.find((product) => String(product.id) === event.target.value)?.unitPrice || 0
                      )
                    })
                  }
                >
                  <option value="">Choisir un produit</option>
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.sku} - {product.name}
                    </option>
                  ))}
                </select>
                <input
                  className="rounded-2xl border border-slate-200 px-4 py-3"
                  type="number"
                  min="1"
                  value={form.quantity}
                  onChange={(event) => setForm({ ...form, quantity: event.target.value })}
                  placeholder="Quantite"
                />
                <input
                  className="rounded-2xl border border-slate-200 px-4 py-3"
                  type="number"
                  min="0"
                  value={form.unitPrice}
                  onChange={(event) => setForm({ ...form, unitPrice: event.target.value })}
                  placeholder="Prix unitaire"
                />
                {editingPurchaseId && canUpdate ? (
                  <select
                    className="rounded-2xl border border-slate-200 px-4 py-3 md:col-span-2"
                    value={form.status || "PENDING"}
                    onChange={(event) => setForm({ ...form, status: event.target.value })}
                  >
                    <option value="PENDING">En attente</option>
                    <option value="PARTIALLY_RECEIVED">Partiellement recue</option>
                    <option value="RECEIVED">Recue</option>
                    <option value="CANCELLED">Annulee</option>
                  </select>
                ) : null}
              </div>
              <textarea
                className="min-h-28 w-full rounded-2xl border border-slate-200 px-4 py-3"
                value={form.notes}
                onChange={(event) => setForm({ ...form, notes: event.target.value })}
                placeholder="Notes de commande"
              />
              <button
                type="submit"
                className="rounded-full bg-ink px-5 py-3 text-white disabled:opacity-60"
                disabled={
                  createPurchase.isPending ||
                  updatePurchase.isPending ||
                  deletePurchase.isPending ||
                  receivePurchase.isPending
                }
              >
                {createPurchase.isPending || updatePurchase.isPending
                  ? "Enregistrement..."
                  : editingPurchaseId
                    ? "Mettre a jour la commande"
                    : "Creer la commande"}
              </button>
              {editingPurchaseId ? (
                <button
                  type="button"
                  className="ml-3 rounded-full border border-slate-200 px-5 py-3 text-slate-700"
                  onClick={resetForm}
                >
                  Annuler
                </button>
              ) : null}
            </form>
          </FormCard>
        ) : (
          <AccessNotice message="Votre role permet la consultation des commandes, mais pas leur creation ou leur modification." />
        )}

        {isLoading ? (
          <Panel className="p-8">Chargement des commandes...</Panel>
        ) : (
          <Panel
            title="Commandes d'achat"
            description="Consultation et édition des commandes avec suivi de réception."
          >
            <DataTable columns={columns} rows={data} />
          </Panel>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(pendingDeletePurchase)}
        title={pendingDeletePurchase ? `Supprimer ${pendingDeletePurchase.reference}` : ""}
        description={
          pendingDeletePurchase
            ? "Cette action retire la commande d'achat selectionnee. Le backend refusera la suppression si la commande n'est plus en attente."
            : ""
        }
        confirmLabel="Confirmer la suppression"
        onConfirm={handleDelete}
        onCancel={() => setPendingDeletePurchase(null)}
        isPending={deletePurchase.isPending}
      />
      </AppLayout>
    </div>
  );
}
