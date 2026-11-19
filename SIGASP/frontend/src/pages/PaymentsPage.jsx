import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AccessNotice } from "../components/AccessNotice";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { DataTable } from "../components/DataTable";
import { DetailPanel } from "../components/DetailPanel";
import { FormCard } from "../components/FormCard";
import AppLayout from "../layouts/AppLayout";
import { Panel } from "../components/Panel";
import { http } from "../services/httpClient";
import { getApiErrorMessage } from "../services/errors";
import { runOfflineCapableMutation } from "../services/offlineMutation";
import { hasPermission } from "../services/rbac";
import { useAuthStore } from "../store/authStore";
import { pushNotification } from "../store/notificationStore";

const initialForm = {
  reference: "",
  purchaseId: "",
  amount: "0",
  method: "BANK_TRANSFER",
  status: "COMPLETED",
  paidAt: "",
  notes: ""
};

function isValidDateInput(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(value || "").trim());
}

export function PaymentsPage() {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const [form, setForm] = useState(initialForm);
  const [editingPaymentId, setEditingPaymentId] = useState(null);
  const [selectedPaymentId, setSelectedPaymentId] = useState(null);
  const [pendingDeletePayment, setPendingDeletePayment] = useState(null);

  const canRead = hasPermission(user?.role, "payments:read");
  const canCreate = hasPermission(user?.role, "payments:create");
  const canUpdate = hasPermission(user?.role, "payments:update");
  const canDelete = hasPermission(user?.role, "payments:delete");

  const { data = [], isLoading } = useQuery({
    queryKey: ["payments"],
    queryFn: async () => await http.get("/payments"),
    enabled: canRead
  });

  const { data: purchases = [] } = useQuery({
    queryKey: ["purchases"],
    queryFn: async () => await http.get("/purchases"),
    enabled: canRead || canCreate || canUpdate
  });

  const { data: paymentDetails, isLoading: isPaymentDetailsLoading } = useQuery({
    queryKey: ["payment", selectedPaymentId],
    queryFn: async () => await http.get(`/payments/${selectedPaymentId}`),
    enabled: canRead && Boolean(selectedPaymentId)
  });

  const createPayment = useMutation({
    mutationFn: async (payload) =>
      runOfflineCapableMutation({
        request: async () => await http.post("/payments", payload),
        queueTableName: "payments",
        queuePayload: payload,
        successMessage: "Paiement enregistre avec succes.",
        queuedMessage: "Paiement stocke localement en attente de synchronisation."
      }),
    onSuccess: (result) => {
      pushNotification({ type: result.status, title: "Paiements", message: result.message });
      setForm(initialForm);
      queryClient.invalidateQueries({ queryKey: ["payments"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error) => {
      pushNotification({
        type: "error",
        title: "Paiements",
        message: getApiErrorMessage(error)
      });
    }
  });

  const updatePayment = useMutation({
    mutationFn: async ({ id, payload }) =>
      runOfflineCapableMutation({
        request: async () => await http.patch(`/payments/${id}`, payload),
        queueTableName: "payments",
        queueOperation: "UPDATE",
        queuePayload: payload,
        queueRecordId: id,
        successMessage: "Paiement mis a jour avec succes.",
        queuedMessage: "Modification du paiement mise en attente localement pour synchronisation."
      }),
    onSuccess: () => {
      pushNotification({
        type: "success",
        title: "Paiements",
        message: "Paiement mis a jour avec succes."
      });
      setForm(initialForm);
      setEditingPaymentId(null);
      queryClient.invalidateQueries({ queryKey: ["payments"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error) => {
      pushNotification({
        type: "error",
        title: "Paiements",
        message: getApiErrorMessage(error)
      });
    }
  });

  const deletePayment = useMutation({
    mutationFn: async (id) =>
      runOfflineCapableMutation({
        request: async () => await http.delete(`/payments/${id}`),
        queueTableName: "payments",
        queueOperation: "DELETE",
        queuePayload: { id },
        queueRecordId: id,
        successMessage: "Paiement supprime avec succes.",
        queuedMessage: "Suppression du paiement mise en attente localement pour synchronisation."
      }),
    onSuccess: () => {
      pushNotification({
        type: "success",
        title: "Paiements",
        message: "Paiement supprime avec succes."
      });
      if (editingPaymentId) {
        setForm(initialForm);
        setEditingPaymentId(null);
      }
      setPendingDeletePayment(null);
      if (selectedPaymentId) {
        setSelectedPaymentId(null);
      }
      queryClient.invalidateQueries({ queryKey: ["payments"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error) => {
      pushNotification({
        type: "error",
        title: "Paiements",
        message: getApiErrorMessage(error)
      });
    }
  });

  function resetForm() {
    setForm(initialForm);
    setEditingPaymentId(null);
  }

  function startEditing(payment) {
    setEditingPaymentId(payment.id);
    setSelectedPaymentId(payment.id);
    setForm({
      reference: payment.reference || "",
      purchaseId: String(payment.purchaseId || ""),
      amount: String(payment.amount ?? "0"),
      method: payment.method || "BANK_TRANSFER",
      status: payment.status || "COMPLETED",
      paidAt: payment.paidAt ? String(payment.paidAt).slice(0, 10) : "",
      notes: payment.notes || ""
    });
  }

  function handleDelete() {
    if (!pendingDeletePayment) {
      return;
    }

    deletePayment.mutate(pendingDeletePayment.id);
  }

  function handleSubmit(event) {
    event.preventDefault();

    const normalizedReference = form.reference.trim().toUpperCase();
    const normalizedPurchaseId = Number(form.purchaseId);
    const normalizedAmount = Number(form.amount);
    const normalizedPaidAt = String(form.paidAt || "").trim();

    if (editingPaymentId) {
      if (!Number.isFinite(normalizedAmount) || normalizedAmount <= 0) {
        pushNotification({
          type: "error",
          title: "Paiements",
          message: "Le montant doit etre strictement superieur a 0."
        });
        return;
      }

      if (normalizedPaidAt && !isValidDateInput(normalizedPaidAt)) {
        pushNotification({
          type: "error",
          title: "Paiements",
          message: "La date de paiement doit etre au format AAAA-MM-JJ."
        });
        return;
      }

      updatePayment.mutate({
        id: editingPaymentId,
        payload: {
          amount: normalizedAmount,
          method: form.method,
          status: form.status,
          paidAt: normalizedPaidAt || undefined,
          notes: form.notes.trim() || null
        }
      });
      return;
    }

    if (!/^PAY-\d{4}-\d{4}$/.test(normalizedReference)) {
      pushNotification({
        type: "error",
        title: "Paiements",
        message: "La reference doit suivre le format PAY-AAAA-0000."
      });
      return;
    }

    if (!Number.isInteger(normalizedPurchaseId) || normalizedPurchaseId <= 0) {
      pushNotification({
        type: "error",
        title: "Paiements",
        message: "Selectionne une commande d'achat valide."
      });
      return;
    }

    if (!Number.isFinite(normalizedAmount) || normalizedAmount <= 0) {
      pushNotification({
        type: "error",
        title: "Paiements",
        message: "Le montant doit etre strictement superieur a 0."
      });
      return;
    }

    if (!isValidDateInput(normalizedPaidAt)) {
      pushNotification({
        type: "error",
        title: "Paiements",
        message: "La date de paiement est obligatoire au format AAAA-MM-JJ."
      });
      return;
    }

    createPayment.mutate({
      reference: normalizedReference,
      purchaseId: normalizedPurchaseId,
      amount: normalizedAmount,
      method: form.method,
      status: form.status,
      paidAt: normalizedPaidAt,
      notes: form.notes.trim() || null
    });
  }

  if (!canRead) {
    return (
      <AppLayout title="Paiements" description="Enregistrement des reglements fournisseurs lies aux commandes d'achat.">
        <AccessNotice message="Votre role ne permet pas de consulter les paiements." />
      </AppLayout>
    );
  }

  const columns = [
    { key: "reference", label: "Reference" },
    { key: "purchaseReference", label: "Commande" },
    { key: "amount", label: "Montant" },
    { key: "method", label: "Methode" },
    { key: "status", label: "Statut" },
    {
      key: "actions",
      label: "Actions",
      render: (row) => (
        <div className="flex gap-2">
          <button
            type="button"
            className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700"
            onClick={() => setSelectedPaymentId(row.id)}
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
              onClick={() => setPendingDeletePayment(row)}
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
      <AppLayout title="Paiements" description="Enregistrement des reglements fournisseurs lies aux commandes d'achat.">
      {selectedPaymentId ? (
        <DetailPanel
          eyebrow="Paiement selectionne"
          title={paymentDetails?.reference || "Chargement du paiement"}
          description="Vue de detail pour verifier la commande liee, le montant, la methode et le statut avant modification ou suppression."
          onClose={() => setSelectedPaymentId(null)}
        >
          {isPaymentDetailsLoading || !paymentDetails ? (
            <div className="text-sm text-slate-500">Chargement des details du paiement...</div>
          ) : (
            <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Commande</p>
                  <p className="mt-2 text-sm font-semibold text-ink">
                    {paymentDetails.purchaseReference || "Non renseignee"}
                  </p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Montant</p>
                  <p className="mt-2 text-sm font-semibold text-ink">{paymentDetails.amount}</p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Methode</p>
                  <p className="mt-2 text-sm font-semibold text-ink">{paymentDetails.method}</p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Statut</p>
                  <p className="mt-2 text-sm font-semibold text-ink">{paymentDetails.status}</p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4 md:col-span-2">
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Date de paiement</p>
                  <p className="mt-2 text-sm font-semibold text-ink">
                    {paymentDetails.paidAt ? String(paymentDetails.paidAt).slice(0, 10) : "Non renseignee"}
                  </p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4 md:col-span-2">
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Notes</p>
                  <p className="mt-2 text-sm text-slate-600">{paymentDetails.notes || "Aucune note."}</p>
                </div>
              </div>

              <div className="rounded-[24px] border border-amber-100 bg-amber-50/60 p-5">
                <h3 className="font-display text-lg font-semibold text-ink">Operation sensible</h3>
                <p className="mt-3 text-sm leading-6 text-slate-600">
                  Verifie le montant et la commande associee avant toute modification. La suppression est
                  irreversible pour la trace visible dans l'interface.
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  {canUpdate ? (
                    <button
                      type="button"
                      className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
                      onClick={() => startEditing(paymentDetails)}
                    >
                      Modifier ce paiement
                    </button>
                  ) : null}
                  {canDelete ? (
                    <button
                      type="button"
                      className="rounded-full bg-red-600 px-4 py-2 text-sm font-medium text-white"
                      onClick={() => setPendingDeletePayment(paymentDetails)}
                    >
                      Demander la suppression
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          )}
        </DetailPanel>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        {canCreate || editingPaymentId ? (
          <FormCard
            title={editingPaymentId ? "Modifier le paiement" : "Nouveau paiement"}
            description="Utiliser une reference au format PAY-AAAA-0000. En edition, la commande et la reference restent fixes pour conserver la tracabilite."
          >
            <form className="space-y-4" onSubmit={handleSubmit}>
              <div className="grid gap-4 md:grid-cols-2">
                <input
                  className="rounded-2xl border border-slate-200 px-4 py-3"
                  placeholder="PAY-2026-0001"
                  value={form.reference}
                  onChange={(event) =>
                    setForm({ ...form, reference: event.target.value.toUpperCase() })
                  }
                  disabled={Boolean(editingPaymentId)}
                />
                <input
                  className="rounded-2xl border border-slate-200 px-4 py-3"
                  type="date"
                  value={form.paidAt}
                  onChange={(event) => setForm({ ...form, paidAt: event.target.value })}
                />
                <select
                  className="rounded-2xl border border-slate-200 px-4 py-3 md:col-span-2"
                  value={form.purchaseId}
                  onChange={(event) => setForm({ ...form, purchaseId: event.target.value })}
                  disabled={Boolean(editingPaymentId)}
                >
                  <option value="">Choisir une commande</option>
                  {purchases.map((purchase) => (
                    <option key={purchase.id} value={purchase.id}>
                      {purchase.reference} - {purchase.supplierName}
                    </option>
                  ))}
                </select>
                <input
                  className="rounded-2xl border border-slate-200 px-4 py-3"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.amount}
                  onChange={(event) => setForm({ ...form, amount: event.target.value })}
                  placeholder="Montant"
                />
                <select
                  className="rounded-2xl border border-slate-200 px-4 py-3"
                  value={form.method}
                  onChange={(event) => setForm({ ...form, method: event.target.value })}
                >
                  <option value="BANK_TRANSFER">Virement bancaire</option>
                  <option value="CASH">Especes</option>
                  <option value="MOBILE_MONEY">Mobile money</option>
                  <option value="CHEQUE">Cheque</option>
                </select>
                <select
                  className="rounded-2xl border border-slate-200 px-4 py-3 md:col-span-2"
                  value={form.status}
                  onChange={(event) => setForm({ ...form, status: event.target.value })}
                >
                  <option value="COMPLETED">Complete</option>
                  <option value="PENDING">En attente</option>
                  <option value="CANCELLED">Annule</option>
                </select>
              </div>
              <textarea
                className="min-h-28 w-full rounded-2xl border border-slate-200 px-4 py-3"
                value={form.notes}
                onChange={(event) => setForm({ ...form, notes: event.target.value })}
                placeholder="Notes de paiement"
              />
              <button
                type="submit"
                className="rounded-full bg-ink px-5 py-3 text-white disabled:opacity-60"
                disabled={createPayment.isPending || updatePayment.isPending || deletePayment.isPending}
              >
                {createPayment.isPending || updatePayment.isPending
                  ? "Enregistrement..."
                  : editingPaymentId
                    ? "Mettre a jour le paiement"
                    : "Ajouter le paiement"}
              </button>
              {editingPaymentId ? (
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
          <AccessNotice message="Votre role permet la consultation des paiements, mais pas leur creation ou leur modification." />
        )}

        {isLoading ? (
          <Panel className="p-8">Chargement des paiements...</Panel>
        ) : (
          <DataTable columns={columns} rows={data} />
        )}
      </div>

      <ConfirmDialog
        open={Boolean(pendingDeletePayment)}
        title={pendingDeletePayment ? `Supprimer ${pendingDeletePayment.reference}` : ""}
        description={
          pendingDeletePayment
            ? "Cette action retire le paiement selectionne de l'interface. Verifie la commande et le montant avant de confirmer."
            : ""
        }
        confirmLabel="Confirmer la suppression"
        onConfirm={handleDelete}
        onCancel={() => setPendingDeletePayment(null)}
        isPending={deletePayment.isPending}
      />
      </AppLayout>
    </div>
  );
}
