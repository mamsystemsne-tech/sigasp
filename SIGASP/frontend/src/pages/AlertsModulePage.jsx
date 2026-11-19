import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AccessNotice } from "../components/AccessNotice";
import { DataTable } from "../components/DataTable";
import { FormCard } from "../components/FormCard";
import AppLayout from "../layouts/AppLayout";
import { Panel } from "../components/Panel";
import { StatCard } from "../components/StatCard";
import { http } from "../services/httpClient";
import { hasPermission } from "../services/rbac";
import { useAuthStore } from "../store/authStore";
import { pushNotification } from "../store/notificationStore";

const initialForm = { type: "STOCK_LOW", title: "", message: "", priority: "MEDIUM" };

export function AlertsModulePage() {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const [filters, setFilters] = useState({ status: "", priority: "" });
  const [form, setForm] = useState(initialForm);

  const canRead = hasPermission(user?.role, "alerts:read");
  const canCreate = hasPermission(user?.role, "alerts:create");
  const canUpdate = hasPermission(user?.role, "alerts:update");
  const canDelete = hasPermission(user?.role, "alerts:delete");

  const { data: alerts = [], isLoading } = useQuery({
    queryKey: ["alerts", filters],
    queryFn: async () =>
      (await http.raw.get("/alerts", {
        params: {
          ...(filters.status ? { status: filters.status } : {}),
          ...(filters.priority ? { priority: filters.priority } : {})
        }
      })).data,
    enabled: canRead
  });

  const stats = useMemo(() => ({
    total: alerts.length,
    active: alerts.filter((alert) => alert.status === "ACTIVE").length,
    critical: alerts.filter((alert) => alert.priority === "CRITICAL").length,
    resolved: alerts.filter((alert) => alert.status === "RESOLVED").length
  }), [alerts]);

  const createAlert = useMutation({
    mutationFn: async (payload) => await http.post("/alerts", payload),
    onSuccess: () => {
      pushNotification({ type: "success", title: "Alertes", message: "Alerte creee." });
      setForm(initialForm);
      queryClient.invalidateQueries({ queryKey: ["alerts"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error) => pushNotification({ type: "error", title: "Alertes", message: error.message })
  });

  const updateAlert = useMutation({
    mutationFn: async ({ id, payload }) => await http.patch(`/alerts/${id}`, payload),
    onSuccess: () => {
      pushNotification({ type: "success", title: "Alertes", message: "Alerte mise a jour." });
      queryClient.invalidateQueries({ queryKey: ["alerts"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error) => pushNotification({ type: "error", title: "Alertes", message: error.message })
  });

  const acknowledgeAlert = useMutation({
    mutationFn: async (id) => await http.post(`/alerts/${id}/acknowledge`),
    onSuccess: () => {
      pushNotification({ type: "success", title: "Alertes", message: "Alerte acquittee." });
      queryClient.invalidateQueries({ queryKey: ["alerts"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error) => pushNotification({ type: "error", title: "Alertes", message: error.message })
  });

  const deleteAlert = useMutation({
    mutationFn: async (id) => await http.delete(`/alerts/${id}`),
    onSuccess: () => {
      pushNotification({ type: "success", title: "Alertes", message: "Alerte supprimee." });
      queryClient.invalidateQueries({ queryKey: ["alerts"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error) => pushNotification({ type: "error", title: "Alertes", message: error.message })
  });

  function handleSubmit(event) {
    event.preventDefault();
    createAlert.mutate({
      type: form.type,
      title: form.title.trim(),
      message: form.message.trim(),
      priority: form.priority
    });
  }

  if (!canRead) {
    return (
      <AppLayout title="Alertes" description="Suivi des alertes systeme et metier.">
        <AccessNotice message="Votre role ne permet pas de consulter les alertes." />
      </AppLayout>
    );
  }

  const columns = [
    { key: "type", label: "Type" },
    { key: "title", label: "Titre" },
    { key: "priority", label: "Priorite" },
    { key: "status", label: "Etat" },
    {
      key: "actions",
      label: "Actions",
      render: (row) => canUpdate ? (
        <div className="flex flex-wrap gap-2">
          {row.status === "ACTIVE" ? (
            <button type="button" className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700" onClick={() => acknowledgeAlert.mutate(row.id)}>
              Acquitter
            </button>
          ) : null}
          <button type="button" className="rounded-full border border-emerald-200 px-3 py-1 text-xs font-medium text-emerald-700" onClick={() => updateAlert.mutate({ id: row.id, payload: { status: row.status === "RESOLVED" ? "ACTIVE" : "RESOLVED" } })}>
            {row.status === "RESOLVED" ? "Reactiver" : "Resoudre"}
          </button>
          {canDelete ? (
            <button
              type="button"
              className="rounded-full border border-red-200 px-3 py-1 text-xs font-medium text-red-700"
              onClick={() => {
                if (window.confirm("Supprimer cette alerte ?")) {
                  deleteAlert.mutate(row.id);
                }
              }}
            >
              Supprimer
            </button>
          ) : null}
        </div>
      ) : "-"
    }
  ];

  return (
    <AppLayout title="Alertes" description="Suivi des signaux stock, paiement, budget et maintenance.">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Alertes" value={stats.total} accent="bg-ocean" />
        <StatCard label="Actives" value={stats.active} accent="bg-coral" />
        <StatCard label="Critiques" value={stats.critical} accent="bg-gold" />
        <StatCard label="Resolues" value={stats.resolved} accent="bg-ink" />
      </div>
      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-4">
          <Panel className="p-5">
            <div className="grid gap-3 md:grid-cols-2">
              <select className="rounded-2xl border border-slate-200 px-4 py-3" value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })}>
                <option value="">Tous les etats</option>
                <option value="ACTIVE">Active</option>
                <option value="ACKNOWLEDGED">Acquittee</option>
                <option value="RESOLVED">Resolue</option>
              </select>
              <select className="rounded-2xl border border-slate-200 px-4 py-3" value={filters.priority} onChange={(event) => setFilters({ ...filters, priority: event.target.value })}>
                <option value="">Toutes les priorites</option>
                <option value="LOW">Basse</option>
                <option value="MEDIUM">Moyenne</option>
                <option value="HIGH">Haute</option>
                <option value="CRITICAL">Critique</option>
              </select>
            </div>
          </Panel>
          {isLoading ? <Panel className="p-8">Chargement des alertes...</Panel> : <DataTable columns={columns} rows={alerts} />}
        </div>
        {canCreate ? (
          <FormCard title="Nouvelle alerte" description="Creer une alerte manuelle pour suivre un point de vigilance.">
            <form className="space-y-4" onSubmit={handleSubmit}>
              <select className="w-full rounded-2xl border border-slate-200 px-4 py-3" value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}>
                <option value="STOCK_LOW">Stock faible</option>
                <option value="PAYMENT_DUE">Paiement attendu</option>
                <option value="BUDGET_EXCEEDED">Budget depasse</option>
                <option value="PURCHASE_DELAY">Retard achat</option>
              </select>
              <input className="w-full rounded-2xl border border-slate-200 px-4 py-3" placeholder="Titre" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
              <textarea className="min-h-28 w-full rounded-2xl border border-slate-200 px-4 py-3" placeholder="Message" value={form.message} onChange={(event) => setForm({ ...form, message: event.target.value })} />
              <select className="w-full rounded-2xl border border-slate-200 px-4 py-3" value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value })}>
                <option value="LOW">Basse</option>
                <option value="MEDIUM">Moyenne</option>
                <option value="HIGH">Haute</option>
                <option value="CRITICAL">Critique</option>
              </select>
              <button type="submit" className="rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white" disabled={createAlert.isPending}>
                Creer l'alerte
              </button>
            </form>
          </FormCard>
        ) : null}
      </div>
    </AppLayout>
  );
}
