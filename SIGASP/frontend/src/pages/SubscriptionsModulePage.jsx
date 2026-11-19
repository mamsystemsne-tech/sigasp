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

const initialForm = {
  plan: "BASIC",
  startDate: new Date().toISOString().slice(0, 10),
  endDate: "",
  status: "ACTIVE",
  paymentMethod: "BANK_TRANSFER",
  monthlyPrice: "29"
};

export function SubscriptionsModulePage() {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const [form, setForm] = useState(initialForm);

  const canRead = hasPermission(user?.role, "subscriptions:read");
  const canCreate = hasPermission(user?.role, "subscriptions:create");
  const canUpdate = hasPermission(user?.role, "subscriptions:update");

  const { data: subscriptions = [], isLoading } = useQuery({
    queryKey: ["subscriptions"],
    queryFn: async () => await http.get("/subscriptions"),
    enabled: canRead
  });

  const { data: activeSubscription, isLoading: isLoadingActive } = useQuery({
    queryKey: ["subscriptions", "active"],
    queryFn: async () => await http.get("/subscriptions/active"),
    enabled: canRead,
    retry: false
  });

  const active = activeSubscription || subscriptions.find((subscription) => subscription.status === "ACTIVE");
  const canCreateNewSubscription = canCreate && !active && !isLoadingActive;

  const createSubscription = useMutation({
    mutationFn: async (payload) => await http.post("/subscriptions", payload),
    onSuccess: () => {
      pushNotification({ type: "success", title: "Abonnements", message: "Abonnement cree." });
      setForm(initialForm);
      queryClient.invalidateQueries({ queryKey: ["subscriptions"] });
    },
    onError: (error) => pushNotification({ type: "error", title: "Abonnements", message: error.message })
  });

  const updateSubscription = useMutation({
    mutationFn: async ({ id, payload }) => await http.patch(`/subscriptions/${id}`, payload),
    onSuccess: () => {
      pushNotification({ type: "success", title: "Abonnements", message: "Abonnement mis a jour." });
      queryClient.invalidateQueries({ queryKey: ["subscriptions"] });
    },
    onError: (error) => pushNotification({ type: "error", title: "Abonnements", message: error.message })
  });

  function handleSubmit(event) {
    event.preventDefault();
    createSubscription.mutate({
      plan: form.plan,
      startDate: form.startDate,
      endDate: form.endDate || undefined,
      status: form.status,
      paymentMethod: form.paymentMethod || undefined,
      monthlyPrice: Number(form.monthlyPrice || 0)
    });
  }

  if (!canRead) {
    return (
      <AppLayout title="Abonnements" description="Suivi du plan SaaS de l'organisation.">
        <div className="space-y-6">
          
          <AccessNotice message="Votre role ne permet pas de consulter les abonnements." />
        </div>
      </AppLayout>
    );
  }

  const columns = [
    { key: "plan", label: "Plan" },
    { key: "status", label: "Etat" },
    { key: "monthlyPrice", label: "Prix mensuel", render: (row) => `${Number(row.monthlyPrice || 0).toLocaleString("fr-FR")} EUR` },
    { key: "startDate", label: "Debut" },
    { key: "endDate", label: "Fin", render: (row) => row.endDate || "-" }
  ];

  return (
    <AppLayout title="Abonnements" description="Suivi du plan SaaS, du statut et du prix mensuel.">
      <div className="space-y-6">
        
      <div className="grid gap-4 md:grid-cols-3">
        <StatCard label="Plan actif" value={active?.plan || "-"} accent="bg-ocean" />
        <StatCard label="Statut" value={active?.status || "-"} accent="bg-coral" />
        <StatCard label="Prix mensuel" value={`${Number(active?.monthlyPrice || 0).toLocaleString("fr-FR")} EUR`} accent="bg-ink" />
      </div>
      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        {isLoading || isLoadingActive ? (
          <Panel className="p-8">Chargement des abonnements...</Panel>
        ) : (
          <Panel title="Abonnements" description="Liste des abonnements SaaS de l'organisation">
            <DataTable columns={columns} rows={subscriptions} />
          </Panel>
        )}
        {canCreateNewSubscription ? (
          <FormCard title="Nouvel abonnement" description="Un seul abonnement actif est autorise par organisation.">
            <form className="space-y-4" onSubmit={handleSubmit}>
              <select className="input-base" value={form.plan} onChange={(event) => setForm({ ...form, plan: event.target.value })}>
                <option value="FREE">Gratuit</option>
                <option value="BASIC">Basique</option>
                <option value="PREMIUM">Premium</option>
                <option value="ENTERPRISE">Entreprise</option>
              </select>
              <div className="grid gap-4 md:grid-cols-2">
                <input className="input-base" type="date" value={form.startDate} onChange={(event) => setForm({ ...form, startDate: event.target.value })} />
                <input className="input-base" type="date" value={form.endDate} onChange={(event) => setForm({ ...form, endDate: event.target.value })} />
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <select className="input-base" value={form.paymentMethod} onChange={(event) => setForm({ ...form, paymentMethod: event.target.value })}>
                  <option value="CARD">Carte</option>
                  <option value="BANK_TRANSFER">Virement</option>
                  <option value="PAYPAL">PayPal</option>
                  <option value="OTHER">Autre</option>
                </select>
                <input className="input-base" type="number" min="0" value={form.monthlyPrice} onChange={(event) => setForm({ ...form, monthlyPrice: event.target.value })} />
              </div>
              <button type="submit" className="btn btn-primary" disabled={createSubscription.isPending}>
                Creer l'abonnement
              </button>
            </form>
          </FormCard>
        ) : active && canUpdate ? (
          <FormCard title="Pilotage rapide" description="Actions simples sur l'abonnement actif.">
            <div className="flex flex-wrap gap-3">
              <button type="button" className="btn btn-outline" onClick={() => updateSubscription.mutate({ id: active.id, payload: { status: "SUSPENDED" } })}>
                Suspendre
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => updateSubscription.mutate({ id: active.id, payload: { status: "ACTIVE" } })}>
                Activer
              </button>
            </div>
          </FormCard>
        ) : null}
      </div>
      </div>
    </AppLayout>
  );
}
