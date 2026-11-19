import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AccessNotice } from "../components/AccessNotice";
import { DataTable } from "../components/DataTable";
import { DetailPanel } from "../components/DetailPanel";
import AppLayout from "../layouts/AppLayout";
import { Panel } from "../components/Panel";
import { http } from "../services/httpClient";
import { runOfflineCapableMutation } from "../services/offlineMutation";
import { hasPermission } from "../services/rbac";
import { useAuthStore } from "../store/authStore";
import { pushNotification } from "../store/notificationStore";
import { Button, Card, Section } from "../design-system";

const initialForm = {
  productId: "",
  operation: "IN",
  quantity: "1",
  referenceCode: "",
  reason: ""
};

export function StockPage() {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const [form, setForm] = useState(initialForm);
  const [selectedEntryId, setSelectedEntryId] = useState(null);

  const canRead = hasPermission(user?.role, "stock:read");
  const canCreate = hasPermission(user?.role, "stock:create");

  const { data = [], isLoading } = useQuery({
    queryKey: ["stock-entries"],
    queryFn: async () => await http.get("/stock/entries"),
    enabled: canRead
  });

  const { data: products = [] } = useQuery({
    queryKey: ["products"],
    queryFn: async () => await http.get("/products"),
    enabled: canRead || canCreate
  });

  const { data: selectedEntry, isLoading: isSelectedEntryLoading } = useQuery({
    queryKey: ["stock-entry", selectedEntryId],
    queryFn: async () => await http.get(`/stock/entries/${selectedEntryId}`),
    enabled: canRead && Boolean(selectedEntryId)
  });

  const { data: selectedEntrySummary } = useQuery({
    queryKey: ["stock-summary", selectedEntry?.productId],
    queryFn: async () => await http.get(`/stock/products/${selectedEntry.productId}/summary`),
    enabled: canRead && Boolean(selectedEntry?.productId)
  });

  const stockByProduct = useMemo(
    () =>
      products.map((product) => ({
        id: product.id,
        sku: product.sku,
        name: product.name,
        currentStock: product.current_stock
      })),
    [products]
  );

  const createEntry = useMutation({
    mutationFn: async (payload) =>
      runOfflineCapableMutation({
        request: async () => await http.post("/stock/entries", payload),
        queueTableName: "stock_entries",
        queuePayload: payload,
        successMessage: "Mouvement de stock enregistre.",
        queuedMessage: "Mouvement stocke localement en attente de synchronisation."
      }),
    onSuccess: (result) => {
      pushNotification({ type: result.status, title: "Stock", message: result.message });
      setForm(initialForm);
      queryClient.invalidateQueries({ queryKey: ["stock-entries"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error) => {
      pushNotification({ type: "error", title: "Stock", message: error.message });
    }
  });

  function handleSubmit(event) {
    event.preventDefault();
    const productId = Number(form.productId);
    const quantity = Number(form.quantity);
    const reason = String(form.reason || "").trim();
    const referenceCode = String(form.referenceCode || "").trim().toUpperCase();

    if (!Number.isInteger(productId) || productId <= 0) {
      pushNotification({
        type: "error",
        title: "Stock",
        message: "Selectionne un produit valide avant de continuer."
      });
      return;
    }

    if (!Number.isInteger(quantity) || quantity <= 0) {
      pushNotification({
        type: "error",
        title: "Stock",
        message: "La quantite doit etre un entier strictement superieur a 0."
      });
      return;
    }

    if (reason.length < 2) {
      pushNotification({
        type: "error",
        title: "Stock",
        message: "Le motif doit contenir au moins 2 caracteres."
      });
      return;
    }

    createEntry.mutate({
      productId,
      operation: form.operation,
      quantity,
      referenceCode: referenceCode || null,
      reason,
      metadata: {
        source: "frontend"
      }
    });
  }

  if (!canRead && !canCreate) {
    return (
      <AppLayout
        title="Stock"
        description="Saisie des mouvements et lecture rapide des niveaux de stock disponibles."
      >
        <AccessNotice message="Votre role ne permet pas d'acceder a la gestion du stock." />
      </AppLayout>
    );
  }

  const movementColumns = [
    { key: "productSku", label: "Produit" },
    { key: "operation", label: "Operation" },
    { key: "quantity", label: "Quantite" },
    { key: "reason", label: "Motif" },
    { key: "createdAt", label: "Date" }
  ];

  if (canRead) {
    movementColumns.push({
      key: "actions",
      label: "Actions",
      render: (row) => (
        <button
          type="button"
          className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700"
          onClick={() => setSelectedEntryId(row.id)}
        >
          Details
        </button>
      )
    });
  }

  return (
    <AppLayout
      title="Stock"
      description="Saisie des mouvements et lecture rapide des niveaux de stock disponibles."
    >
      <div className="space-y-6">
        {canRead && selectedEntryId ? (
          <DetailPanel
            eyebrow="Mouvement selectionne"
            title={selectedEntry ? `${selectedEntry.productSku} - ${selectedEntry.operation}` : "Chargement du mouvement"}
            description="Vue de detail pour verifier le produit, la quantite, la reference et l'impact actuel sur le stock."
            onClose={() => setSelectedEntryId(null)}
          >
            {isSelectedEntryLoading || !selectedEntry ? (
              <div className="text-sm text-slate-500">Chargement des details du mouvement...</div>
            ) : (
              <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
                <div className="grid gap-4 md:grid-cols-2">
                  <Card className="bg-slate-50/80">
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Produit</p>
                    <p className="mt-2 text-sm font-semibold text-slate-900">{selectedEntry.productSku} - {selectedEntry.productName}</p>
                  </Card>
                  <Card className="bg-slate-50/80">
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Operation</p>
                    <p className="mt-2 text-sm font-semibold text-slate-900">{selectedEntry.operation === "IN" ? "Entree" : "Sortie"}</p>
                  </Card>
                  <Card className="bg-slate-50/80">
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Quantite</p>
                    <p className="mt-2 text-sm font-semibold text-slate-900">{selectedEntry.quantity}</p>
                  </Card>
                  <Card className="bg-slate-50/80">
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Date</p>
                    <p className="mt-2 text-sm font-semibold text-slate-900">{selectedEntry.createdAt ? String(selectedEntry.createdAt).slice(0, 19).replace("T", " ") : "-"}</p>
                  </Card>
                  <Card className="bg-slate-50/80 md:col-span-2">
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Reference</p>
                    <p className="mt-2 text-sm text-slate-600">{selectedEntry.referenceCode || "Aucune reference."}</p>
                  </Card>
                  <Card className="bg-slate-50/80 md:col-span-2">
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Motif</p>
                    <p className="mt-2 text-sm text-slate-600">{selectedEntry.reason}</p>
                  </Card>
                </div>

                <Card className="border-emerald-200 bg-emerald-50/70">
                  <h3 className="font-display text-lg font-semibold text-slate-900">Impact stock</h3>
                  <p className="mt-3 text-sm leading-6 text-slate-600">Cette carte relit rapidement l'effet du mouvement sur le produit concerné.</p>
                  <div className="mt-4 grid gap-3">
                    <div className="rounded-2xl bg-white px-4 py-3">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Stock courant</p>
                      <p className="mt-2 text-sm font-semibold text-slate-900">{selectedEntrySummary?.currentStock ?? "Chargement..."}</p>
                    </div>
                    <div className="rounded-2xl bg-white px-4 py-3">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Source</p>
                      <p className="mt-2 text-sm text-slate-600">{selectedEntry.metadata?.purchaseId ? `Reception de commande #${selectedEntry.metadata.purchaseId}` : "Mouvement manuel ou applicatif"}</p>
                    </div>
                  </div>
                </Card>
              </div>
            )}
          </DetailPanel>
        ) : null}

        <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
          {canCreate ? (
            <Section title="Nouveau mouvement" description="Une saisie rapide pour réceptionner ou sortir du stock.">
              <form className="space-y-4" onSubmit={handleSubmit}>
                <div className="grid gap-4">
                  <select
                    className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm"
                    value={form.productId}
                    onChange={(event) => setForm({ ...form, productId: event.target.value })}
                  >
                    <option value="">Choisir un produit</option>

                  {stockByProduct.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.sku} - {product.name} (stock: {product.currentStock})
                    </option>
                  ))}
                </select>
                <div className="grid gap-4 md:grid-cols-2">
                  <select
                    className="rounded-2xl border border-slate-200 px-4 py-3"
                    value={form.operation}
                    onChange={(event) => setForm({ ...form, operation: event.target.value })}
                  >
                    <option value="IN">Entree</option>
                    <option value="OUT">Sortie</option>
                  </select>
                  <input
                    className="rounded-2xl border border-slate-200 px-4 py-3"
                    type="number"
                    min="1"
                    value={form.quantity}
                    onChange={(event) => setForm({ ...form, quantity: event.target.value })}
                    placeholder="Quantite"
                  />
                </div>
                <input
                  className="rounded-2xl border border-slate-200 px-4 py-3"
                  value={form.referenceCode}
                  onChange={(event) => setForm({ ...form, referenceCode: event.target.value })}
                  placeholder="Reference"
                />
                <textarea
                  className="min-h-28 w-full rounded-2xl border border-slate-200 px-4 py-3"
                  value={form.reason}
                  onChange={(event) => setForm({ ...form, reason: event.target.value })}
                  placeholder="Motif"
                />
              </div>
              <button
                type="submit"
                className="rounded-full bg-ink px-5 py-3 text-white disabled:opacity-60"
                disabled={createEntry.isPending}
              >
                {createEntry.isPending ? "Enregistrement..." : "Ajouter le mouvement"}
              </button>
            </form>
          </Section>
        ) : (
          <AccessNotice message="Votre role permet la consultation du stock, mais pas la creation de mouvements." />
        )}

        <div className="space-y-6">
          {canRead ? (
            <Panel
              title="État du stock"
              description="Vue résumée des quantités actuellement calculées par produit."
            >
              <DataTable
                columns={[
                  { key: "sku", label: "Produit" },
                  { key: "name", label: "Designation" },
                  { key: "currentStock", label: "Stock courant" }
                ]}
                rows={stockByProduct}
              />
            </Panel>
          ) : null}

          {canRead ? (
            isLoading ? (
              <Panel className="p-8">Chargement des mouvements...</Panel>
            ) : (
              <Panel
                title="Historique des mouvements"
                description="Journal des entrées et sorties de stock."
              >
                <DataTable columns={movementColumns} rows={data} />
              </Panel>
            )
          ) : null}
        </div>
      </div>
      </div>
    </AppLayout>
  );
}
