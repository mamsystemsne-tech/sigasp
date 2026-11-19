import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AccessNotice } from "../components/AccessNotice";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { DataTable } from "../components/DataTable";
import { FormCard } from "../components/FormCard";
import AppLayout from "../layouts/AppLayout";
import { Panel } from "../components/Panel";
import { StatCard } from "../components/StatCard";
import { http } from "../services/httpClient";
import { hasPermission } from "../services/rbac";
import { useAuthStore } from "../store/authStore";
import { pushNotification } from "../store/notificationStore";

const initialForm = {
  title: "",
  description: "",
  priority: "NORMAL",
  requiredDate: "",
  notes: "",
  itemDescription: "",
  quantity: "1",
  unit: "PIECE",
  estimatedUnitPrice: "0"
};

const statusLabels = {
  DRAFT: "Brouillon",
  PENDING_APPROVAL: "En approbation",
  APPROVED: "Approuvee",
  REJECTED: "Rejetee",
  EXPIRED: "Expiree",
  CONVERTED: "Convertie"
};

export function PurchaseRequestsPage() {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const [filters, setFilters] = useState({ status: "", priority: "", search: "" });
  const [form, setForm] = useState(initialForm);
  const [pendingDelete, setPendingDelete] = useState(null);

  const canRead = hasPermission(user?.role, "purchase-requests:read");
  const canCreate = hasPermission(user?.role, "purchase-requests:create");
  const canDelete = hasPermission(user?.role, "purchase-requests:delete");
  const canApprove = hasPermission(user?.role, "purchase-requests:approve");

  const { data: response, isLoading } = useQuery({
    queryKey: ["purchase-requests", filters],
    queryFn: async () => {
      const params = {
        limit: 50,
        ...(filters.status ? { status: filters.status } : {}),
        ...(filters.priority ? { priority: filters.priority } : {}),
        ...(filters.search ? { search: filters.search } : {})
      };

      return await http.get("/purchase-requests", { params });
    },
    enabled: canRead
  });

  const requests = response?.data || [];
  const stats = useMemo(
    () => ({
      total: response?.pagination?.total ?? requests.length,
      drafts: requests.filter((request) => request.status === "DRAFT").length,
      pending: requests.filter((request) => request.status === "PENDING_APPROVAL").length,
      amount: requests.reduce((sum, request) => sum + Number(request.total_estimated_amount || 0), 0)
    }),
    [requests, response?.pagination?.total]
  );

  const createRequest = useMutation({
    mutationFn: async (payload) => await http.post("/purchase-requests", payload),
    onSuccess: () => {
      pushNotification({ type: "success", title: "Demandes d'achat", message: "Demande creee avec succes." });
      setForm(initialForm);
      queryClient.invalidateQueries({ queryKey: ["purchase-requests"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error) => pushNotification({ type: "error", title: "Demandes d'achat", message: error.message })
  });

  const submitRequest = useMutation({
    mutationFn: async (id) => await http.post(`/purchase-requests/${id}/submit`),
    onSuccess: () => {
      pushNotification({ type: "success", title: "Demandes d'achat", message: "Demande soumise pour approbation." });
      queryClient.invalidateQueries({ queryKey: ["purchase-requests"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error) => pushNotification({ type: "error", title: "Demandes d'achat", message: error.message })
  });

  const approveRequest = useMutation({
    mutationFn: async ({ id, comments }) => await http.post(`/purchase-requests/${id}/approve`, { comments }),
    onSuccess: () => {
      pushNotification({ type: "success", title: "Demandes d'achat", message: "Demande approuvee." });
      queryClient.invalidateQueries({ queryKey: ["purchase-requests"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error) => pushNotification({ type: "error", title: "Demandes d'achat", message: error.message })
  });

  const rejectRequest = useMutation({
    mutationFn: async ({ id, comments }) => await http.post(`/purchase-requests/${id}/reject`, { comments }),
    onSuccess: () => {
      pushNotification({ type: "success", title: "Demandes d'achat", message: "Demande rejetee." });
      queryClient.invalidateQueries({ queryKey: ["purchase-requests"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error) => pushNotification({ type: "error", title: "Demandes d'achat", message: error.message })
  });

  const deleteRequest = useMutation({
    mutationFn: async (id) => await http.delete(`/purchase-requests/${id}`),
    onSuccess: () => {
      pushNotification({ type: "success", title: "Demandes d'achat", message: "Demande supprimee." });
      setPendingDelete(null);
      queryClient.invalidateQueries({ queryKey: ["purchase-requests"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error) => pushNotification({ type: "error", title: "Demandes d'achat", message: error.message })
  });

  function handleSubmit(event) {
    event.preventDefault();

    createRequest.mutate({
      title: form.title.trim(),
      description: form.description.trim() || null,
      priority: form.priority,
      requiredDate: form.requiredDate || null,
      notes: form.notes.trim() || null,
      items: [
        {
          description: form.itemDescription.trim() || form.title.trim(),
          quantity: Number(form.quantity),
          unit: form.unit.trim() || "PIECE",
          estimatedUnitPrice: Number(form.estimatedUnitPrice)
        }
      ]
    });
  }

  if (!canRead) {
    return (
      <AppLayout title="Demandes d'achat" description="Preparation et approbation des besoins d'achat.">
        <div className="space-y-6">
          
          <AccessNotice message="Votre role ne permet pas de consulter les demandes d'achat." />
        </div>
      </AppLayout>
    );
  }

  const columns = [
    { key: "reference", label: "Reference" },
    { key: "title", label: "Titre" },
    { key: "requester", label: "Demandeur", render: (row) => row.requester_full_name || row.requester_email || "-" },
    { key: "priority", label: "Priorite" },
    { key: "status", label: "Etat", render: (row) => statusLabels[row.status] || row.status },
    {
      key: "total",
      label: "Estimation",
      render: (row) => `${Number(row.total_estimated_amount || 0).toLocaleString("fr-FR")} EUR`
    },
    {
      key: "actions",
      label: "Actions",
      render: (row) => (
        <div className="flex flex-wrap gap-2">
          {row.status === "DRAFT" && canCreate ? (
            <button type="button" className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700" onClick={() => submitRequest.mutate(row.id)}>
              Soumettre
            </button>
          ) : null}
          {row.status === "PENDING_APPROVAL" && canApprove ? (
            <>
              <button type="button" className="rounded-full border border-emerald-200 px-3 py-1 text-xs font-medium text-emerald-700" onClick={() => approveRequest.mutate({ id: row.id, comments: "Approuve depuis SIGASP" })}>
                Approuver
              </button>
              <button type="button" className="rounded-full border border-red-200 px-3 py-1 text-xs font-medium text-red-700" onClick={() => rejectRequest.mutate({ id: row.id, comments: "Rejete depuis SIGASP" })}>
                Rejeter
              </button>
            </>
          ) : null}
          {canDelete ? (
            <button type="button" className="rounded-full border border-red-200 px-3 py-1 text-xs font-medium text-red-700" onClick={() => setPendingDelete(row)}>
              Supprimer
            </button>
          ) : null}
        </div>
      )
    }
  ];

  return (
    <AppLayout title="Demandes d'achat" description="Preparation, estimation et approbation des besoins d'achat.">
      <div className="space-y-6">
        

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Demandes" value={stats.total} accent="bg-ocean" />
        <StatCard label="Brouillons" value={stats.drafts} accent="bg-gold" />
        <StatCard label="A approuver" value={stats.pending} accent="bg-coral" />
        <StatCard label="Montant estime" value={`${stats.amount.toLocaleString("fr-FR")} EUR`} accent="bg-ink" />
      </div>

      <Panel className="p-5">
        <div className="grid gap-3 md:grid-cols-3">
          <input className="rounded-2xl border border-slate-200 px-4 py-3" placeholder="Rechercher" value={filters.search} onChange={(event) => setFilters({ ...filters, search: event.target.value })} />
          <select className="rounded-2xl border border-slate-200 px-4 py-3" value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })}>
            <option value="">Tous les etats</option>
            {Object.entries(statusLabels).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <select className="rounded-2xl border border-slate-200 px-4 py-3" value={filters.priority} onChange={(event) => setFilters({ ...filters, priority: event.target.value })}>
            <option value="">Toutes les priorites</option>
            <option value="LOW">Basse</option>
            <option value="NORMAL">Normale</option>
            <option value="HIGH">Haute</option>
            <option value="URGENT">Urgente</option>
          </select>
        </div>
      </Panel>

      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        {isLoading ? <Panel className="p-8">Chargement des demandes...</Panel> : <DataTable columns={columns} rows={requests} />}

        {canCreate ? (
          <FormCard title="Nouvelle demande" description="Une ligne d'estimation suffit pour cadrer le besoin initial.">
            <form className="space-y-4" onSubmit={handleSubmit}>
              <input className="w-full rounded-2xl border border-slate-200 px-4 py-3" placeholder="Titre" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
              <textarea className="min-h-24 w-full rounded-2xl border border-slate-200 px-4 py-3" placeholder="Description" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
              <div className="grid gap-4 md:grid-cols-2">
                <select className="rounded-2xl border border-slate-200 px-4 py-3" value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value })}>
                  <option value="LOW">Basse</option>
                  <option value="NORMAL">Normale</option>
                  <option value="HIGH">Haute</option>
                  <option value="URGENT">Urgente</option>
                </select>
                <input className="rounded-2xl border border-slate-200 px-4 py-3" type="date" value={form.requiredDate} onChange={(event) => setForm({ ...form, requiredDate: event.target.value })} />
              </div>
              <input className="w-full rounded-2xl border border-slate-200 px-4 py-3" placeholder="Article ou service demande" value={form.itemDescription} onChange={(event) => setForm({ ...form, itemDescription: event.target.value })} />
              <div className="grid gap-4 md:grid-cols-3">
                <input className="rounded-2xl border border-slate-200 px-4 py-3" type="number" min="0" step="0.01" value={form.quantity} onChange={(event) => setForm({ ...form, quantity: event.target.value })} />
                <input className="rounded-2xl border border-slate-200 px-4 py-3" value={form.unit} onChange={(event) => setForm({ ...form, unit: event.target.value })} />
                <input className="rounded-2xl border border-slate-200 px-4 py-3" type="number" min="0" step="0.01" value={form.estimatedUnitPrice} onChange={(event) => setForm({ ...form, estimatedUnitPrice: event.target.value })} />
              </div>
              <textarea className="min-h-20 w-full rounded-2xl border border-slate-200 px-4 py-3" placeholder="Notes internes" value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} />
              <button type="submit" className="rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white" disabled={createRequest.isPending}>
                Creer la demande
              </button>
            </form>
          </FormCard>
        ) : null}
      </div>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Supprimer la demande"
        message="Cette action supprimera la demande d'achat selectionnee."
        confirmLabel="Supprimer"
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => deleteRequest.mutate(pendingDelete.id)}
      />
      </div>
    </AppLayout>
  );
}
