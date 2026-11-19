import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AccessNotice } from "../components/AccessNotice";
import { DataTable } from "../components/DataTable";
import { DetailPanel } from "../components/DetailPanel";
import AppLayout from "../layouts/AppLayout";
import { Panel } from "../components/Panel";
import { StatCard } from "../components/StatCard";
import { http } from "../services/httpClient";
import { hasPermission } from "../services/rbac";
import { useAuthStore } from "../store/authStore";
import { pushNotification } from "../store/notificationStore";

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

function getStatusAccent(status) {
  if (status === "RECEIVED") {
    return "bg-emerald-500";
  }

  if (status === "PARTIALLY_RECEIVED") {
    return "bg-amber-500";
  }

  if (status === "CANCELLED") {
    return "bg-red-500";
  }

  return "bg-slate-400";
}

export function ReceivingsPage() {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const [selectedPurchaseId, setSelectedPurchaseId] = useState(null);
  const [receiveQuantities, setReceiveQuantities] = useState({});
  const [filters, setFilters] = useState({
    search: "",
    status: "ALL",
    dateFrom: "",
    dateTo: "",
    overdueOnly: false
  });

  const canRead = hasPermission(user?.role, "purchases:read");
  const canReceive = hasPermission(user?.role, "purchases:receive");

  const { data = [], isLoading } = useQuery({
    queryKey: ["receivings-purchases"],
    queryFn: async () => await http.get("/receivings"),
    enabled: canRead
  });

  const { data: purchaseDetails, isLoading: isDetailsLoading } = useQuery({
    queryKey: ["receivings-purchase", selectedPurchaseId],
    queryFn: async () => await http.get(`/receivings/${selectedPurchaseId}`),
    enabled: canRead && Boolean(selectedPurchaseId)
  });

  const receivePurchase = useMutation({
    mutationFn: async ({ id, payload }) => await http.post(`/purchases/${id}/receive`, payload),
    onSuccess: () => {
      pushNotification({
        type: "success",
        title: "Réceptions",
        message: "Réception enregistrée avec succès."
      });
      setReceiveQuantities({});
      queryClient.invalidateQueries({ queryKey: ["receivings-purchases"] });
      queryClient.invalidateQueries({ queryKey: ["receivings-purchase", selectedPurchaseId] });
      queryClient.invalidateQueries({ queryKey: ["purchases"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
    onError: (error) => pushNotification({ type: "error", title: "Réceptions", message: error.message })
  });

  const stats = useMemo(() => {
    const pending = data.filter((purchase) => purchase.status !== "RECEIVED" && purchase.status !== "CANCELLED");
    const received = data.filter((purchase) => purchase.status === "RECEIVED");
    const partial = data.filter((purchase) => purchase.status === "PARTIALLY_RECEIVED");
    const overdue = data.filter((purchase) => {
      if (purchase.status === "RECEIVED" || purchase.status === "CANCELLED") {
        return false;
      }

      const expected = purchase.expectedDate ? new Date(purchase.expectedDate) : null;
      if (!expected || Number.isNaN(expected.getTime())) {
        return false;
      }

      return expected < new Date();
    });

    const pendingAmount = pending.reduce((total, purchase) => total + Number(purchase.totalAmount || 0), 0);
    const completionRate = data.length ? Math.round((received.length / data.length) * 100) : 0;

    return {
      total: data.length,
      pending: pending.length,
      partial: partial.length,
      received: received.length,
      overdue: overdue.length,
      pendingAmount,
      completionRate
    };
  }, [data]);

  const filteredPurchases = useMemo(() => {
    const normalizedSearch = filters.search.trim().toLowerCase();

    return data.filter((purchase) => {
      const matchesSearch =
        !normalizedSearch ||
        [purchase.reference, purchase.supplierName, purchase.status]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(normalizedSearch);

      const matchesStatus = filters.status === "ALL" || purchase.status === filters.status;
      const expectedDate = purchase.expectedDate ? new Date(purchase.expectedDate) : null;
      const expectedDateValid = expectedDate && !Number.isNaN(expectedDate.getTime());

      const matchesDateFrom =
        !filters.dateFrom ||
        (expectedDateValid && expectedDate >= new Date(`${filters.dateFrom}T00:00:00`));
      const matchesDateTo =
        !filters.dateTo ||
        (expectedDateValid && expectedDate <= new Date(`${filters.dateTo}T23:59:59`));

      const isOverdue =
        expectedDateValid &&
        purchase.status !== "RECEIVED" &&
        purchase.status !== "CANCELLED" &&
        expectedDate < new Date();

      const matchesOverdue = !filters.overdueOnly || isOverdue;

      return matchesSearch && matchesStatus && matchesDateFrom && matchesDateTo && matchesOverdue;
    });
  }, [data, filters]);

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
        title: "Réceptions",
        message: "Saisis au moins une quantité à réceptionner."
      });
      return;
    }

    receivePurchase.mutate({ id: purchaseDetails.id, payload: { items } });
  }

  if (!canRead) {
    return (
      <AppLayout title="Réceptions" description="Contrôle et validation des livraisons en attente.">
        <div className="space-y-6">
          
          <AccessNotice message="Votre rôle ne permet pas de consulter les réceptions." />
        </div>
      </AppLayout>
    );
  }

  const columns = [
    { key: "reference", label: "Référence" },
    { key: "supplierName", label: "Fournisseur" },
    {
      key: "status",
      label: "Statut",
      render: (row) => (
        <span className={`rounded-full px-3 py-1 text-xs font-semibold text-white ${getStatusAccent(row.status)}`}>
          {row.status === "PARTIALLY_RECEIVED" ? "Partiellement reçue" : row.status === "PENDING" ? "En attente" : row.status === "RECEIVED" ? "Reçue" : row.status === "CANCELLED" ? "Annulée" : row.status}
        </span>
      )
    },
    { key: "expectedDate", label: "Date prévue", render: (row) => formatDate(row.expectedDate) },
    { key: "totalAmount", label: "Montant", render: (row) => formatCurrency(row.totalAmount) },
    {
      key: "actions",
      label: "Actions",
      render: (row) => (
        <button
          type="button"
          className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700"
          onClick={() => setSelectedPurchaseId(row.id)}
        >
          Voir la réception
        </button>
      )
    }
  ];

  return (
    <AppLayout title="Réceptions" description="Suivi des livraisons, contrôle des quantités reçues et gestion rapide des réceptions en cours.">
      <div className="space-y-6">
        

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <StatCard label="Commandes totales" value={stats.total} accent="bg-ink" />
        <StatCard label="En attente" value={stats.pending} accent="bg-slate-400" />
        <StatCard label="Partiellement reçues" value={stats.partial} accent="bg-amber-500" />
        <StatCard label="Reçues" value={stats.received} accent="bg-emerald-500" />
        <StatCard label="En retard" value={stats.overdue} accent="bg-red-500" />
        <StatCard label="Montant à réceptionner" value={formatCurrency(stats.pendingAmount)} accent="bg-ocean" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <Panel title="File d'attente réception" description="Clique sur une commande pour vérifier les lignes à réceptionner et valider la livraison.">
          <div className="space-y-4">
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              <label className="text-sm text-slate-600">
                <span className="mb-2 block font-medium text-ink">Recherche</span>
                <input
                  className="w-full rounded-2xl border border-slate-200 px-4 py-3"
                  placeholder="Référence, fournisseur..."
                  value={filters.search}
                  onChange={(event) => setFilters((current) => ({ ...current, search: event.target.value }))}
                />
              </label>

              <label className="text-sm text-slate-600">
                <span className="mb-2 block font-medium text-ink">Statut</span>
                <select
                  className="w-full rounded-2xl border border-slate-200 px-4 py-3"
                  value={filters.status}
                  onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value }))}
                >
                  <option value="ALL">Tous les statuts</option>
                  <option value="PENDING">En attente</option>
                  <option value="PARTIALLY_RECEIVED">Partiellement reçue</option>
                  <option value="RECEIVED">Reçue</option>
                  <option value="CANCELLED">Annulée</option>
                </select>
              </label>

              <label className="text-sm text-slate-600">
                <span className="mb-2 block font-medium text-ink">Date prévue</span>
                <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-1">
                  <input
                    type="date"
                    className="w-full rounded-2xl border border-slate-200 px-4 py-3"
                    value={filters.dateFrom}
                    onChange={(event) => setFilters((current) => ({ ...current, dateFrom: event.target.value }))}
                  />
                  <input
                    type="date"
                    className="w-full rounded-2xl border border-slate-200 px-4 py-3"
                    value={filters.dateTo}
                    onChange={(event) => setFilters((current) => ({ ...current, dateTo: event.target.value }))}
                  />
                </div>
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-sm text-slate-600">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-slate-300 text-teal-600"
                  checked={filters.overdueOnly}
                  onChange={(event) => setFilters((current) => ({ ...current, overdueOnly: event.target.checked }))}
                />
                Afficher uniquement les commandes en retard
              </label>

              <div className="flex items-center gap-3">
                <p className="text-sm text-slate-500">{filteredPurchases.length} commande(s)</p>
                <button
                  type="button"
                  className="rounded-full border border-slate-200 px-3 py-1 text-sm text-slate-700"
                  onClick={() =>
                    setFilters({
                      search: "",
                      status: "ALL",
                      dateFrom: "",
                      dateTo: "",
                      overdueOnly: false
                    })
                  }
                >
                  Réinitialiser
                </button>
              </div>
            </div>

            {isLoading ? (
              <div className="p-4 text-sm text-slate-500">Chargement des commandes...</div>
            ) : (
              <DataTable columns={columns} rows={filteredPurchases} emptyMessage="Aucune commande ne correspond aux filtres sélectionnés." />
            )}
          </div>
        </Panel>

        {selectedPurchaseId ? (
          <DetailPanel
            eyebrow="Réception en cours"
            title={purchaseDetails?.reference || "Chargement de la commande"}
            description="Valide les quantités reçues ligne par ligne pour mettre à jour le statut de la commande."
            onClose={() => {
              setSelectedPurchaseId(null);
              setReceiveQuantities({});
            }}
          >
            {isDetailsLoading || !purchaseDetails ? (
              <div className="text-sm text-slate-500">Chargement des détails de réception...</div>
            ) : (
              <div className="space-y-6">
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                  <div className="rounded-2xl bg-slate-50 p-4">
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Fournisseur</p>
                    <p className="mt-2 text-sm font-semibold text-ink">{purchaseDetails.supplierName}</p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-4">
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Statut</p>
                    <p className="mt-2 text-sm font-semibold text-ink">{purchaseDetails.status}</p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-4">
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Date prévue</p>
                    <p className="mt-2 text-sm font-semibold text-ink">{formatDate(purchaseDetails.expectedDate)}</p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-4">
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Montant</p>
                    <p className="mt-2 text-sm font-semibold text-ink">{formatCurrency(purchaseDetails.totalAmount)}</p>
                  </div>
                </div>

                <div className="rounded-[24px] border border-slate-100 p-5">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h3 className="font-display text-lg font-semibold text-ink">Lignes à réceptionner</h3>
                      <p className="mt-1 text-sm text-slate-500">Saisis la quantité reçue pour chaque ligne puis valide la réception.</p>
                    </div>
                    <div className="rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold text-slate-600">
                      {purchaseDetails.items?.length || 0} ligne(s)
                    </div>
                  </div>

                  <div className="mt-4 space-y-3">
                    {purchaseDetails.items?.length ? (
                      purchaseDetails.items.map((item) => {
                        const remaining = Math.max(Number(item.quantity) - Number(item.receivedQuantity), 0);

                        return (
                          <div key={item.id} className="rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div>
                                <p className="text-sm font-semibold text-ink">
                                  {item.productSku} - {item.productName}
                                </p>
                                <p className="mt-1 text-sm text-slate-500">
                                  Commandé: {item.quantity} · Reçu: {item.receivedQuantity} · Restant: {remaining}
                                </p>
                              </div>
                              <p className="text-sm font-semibold text-ink">{formatCurrency(item.lineTotal)}</p>
                            </div>
                            {canReceive && remaining > 0 ? (
                              <div className="mt-3">
                                <label className="text-xs uppercase tracking-[0.2em] text-slate-400">Quantité reçue</label>
                                <input
                                  className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm"
                                  type="number"
                                  min="0"
                                  max={remaining}
                                  value={receiveQuantities[item.id] ?? ""}
                                  onChange={(event) =>
                                    setReceiveQuantities((current) => ({
                                      ...current,
                                      [item.id]: event.target.value
                                    }))
                                  }
                                  placeholder={`Reste à recevoir: ${remaining}`}
                                />
                              </div>
                            ) : null}
                          </div>
                        );
                      })
                    ) : (
                      <p className="text-sm text-slate-500">Aucune ligne disponible.</p>
                    )}
                  </div>

                  {canReceive ? (
                    <div className="mt-5 flex flex-wrap gap-3">
                      <button
                        type="button"
                        className="rounded-full bg-teal-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
                        onClick={handleReceiveSubmit}
                        disabled={receivePurchase.isPending || purchaseDetails.status === "RECEIVED"}
                      >
                        {receivePurchase.isPending ? "Réception en cours..." : "Valider la réception"}
                      </button>
                      <p className="text-sm text-slate-500">
                        La réception se met à jour automatiquement dès validation. Les quantités restantes sont recalculées après enregistrement.
                      </p>
                    </div>
                  ) : (
                    <p className="mt-4 text-sm text-slate-500">Votre rôle ne permet pas d’enregistrer une réception.</p>
                  )}
                </div>
              </div>
            )}
          </DetailPanel>
        ) : null}
      </div>
      </div>
    </AppLayout>
  );
}
