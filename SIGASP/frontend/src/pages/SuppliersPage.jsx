import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AccessNotice } from "../components/AccessNotice";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { DataTable } from "../components/DataTable";
import { FormCard } from "../components/FormCard";
import AppLayout from "../layouts/AppLayout";
import { Panel } from "../components/Panel";
import { http } from "../services/httpClient";
import { runOfflineCapableMutation } from "../services/offlineMutation";
import { hasPermission } from "../services/rbac";
import { useAuthStore } from "../store/authStore";
import { pushNotification } from "../store/notificationStore";

const initialForm = {
  code: "",
  name: "",
  email: "",
  phone: "",
  address: ""
};

export function SuppliersPage() {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const [form, setForm] = useState(initialForm);
  const [editingSupplierId, setEditingSupplierId] = useState(null);
  const [pendingDeleteSupplier, setPendingDeleteSupplier] = useState(null);

  const canRead = hasPermission(user?.role, "suppliers:read");
  const canCreate = hasPermission(user?.role, "suppliers:create");
  const canUpdate = hasPermission(user?.role, "suppliers:update");
  const canDelete = hasPermission(user?.role, "suppliers:delete");

  const { data = [], isLoading } = useQuery({
    queryKey: ["suppliers"],
    queryFn: async () => await http.get("/suppliers"),
    enabled: canRead
  });

  const createSupplier = useMutation({
    mutationFn: async (payload) =>
      runOfflineCapableMutation({
        request: async () => await http.post("/suppliers", payload),
        queueTableName: "suppliers",
        queuePayload: payload,
        successMessage: "Fournisseur cree avec succes.",
        queuedMessage: "Fournisseur mis en attente localement pour synchronisation."
      }),
    onSuccess: (result) => {
      pushNotification({ type: result.status, title: "Fournisseurs", message: result.message });
      setForm(initialForm);
      queryClient.invalidateQueries({ queryKey: ["suppliers"] });
    },
    onError: (error) => {
      pushNotification({ type: "error", title: "Fournisseurs", message: error.message });
    }
  });

  const updateSupplier = useMutation({
    mutationFn: async ({ id, payload }) =>
      runOfflineCapableMutation({
        request: async () => await http.patch(`/suppliers/${id}`, payload),
        queueTableName: "suppliers",
        queueOperation: "UPDATE",
        queuePayload: payload,
        queueRecordId: id,
        successMessage: "Fournisseur mis a jour avec succes.",
        queuedMessage: "Modification du fournisseur mise en attente localement pour synchronisation."
      }),
    onSuccess: () => {
      pushNotification({
        type: "success",
        title: "Fournisseurs",
        message: "Fournisseur mis a jour avec succes."
      });
      setForm(initialForm);
      setEditingSupplierId(null);
      queryClient.invalidateQueries({ queryKey: ["suppliers"] });
      queryClient.invalidateQueries({ queryKey: ["purchases"] });
    },
    onError: (error) => {
      pushNotification({ type: "error", title: "Fournisseurs", message: error.message });
    }
  });

  const deleteSupplier = useMutation({
    mutationFn: async (id) =>
      runOfflineCapableMutation({
        request: async () => await http.delete(`/suppliers/${id}`),
        queueTableName: "suppliers",
        queueOperation: "DELETE",
        queuePayload: { id },
        queueRecordId: id,
        successMessage: "Fournisseur supprime avec succes.",
        queuedMessage: "Suppression du fournisseur mise en attente localement pour synchronisation."
      }),
    onSuccess: () => {
      pushNotification({
        type: "success",
        title: "Fournisseurs",
        message: "Fournisseur supprime avec succes."
      });
      if (editingSupplierId) {
        setForm(initialForm);
        setEditingSupplierId(null);
      }
      setPendingDeleteSupplier(null);
      queryClient.invalidateQueries({ queryKey: ["suppliers"] });
      queryClient.invalidateQueries({ queryKey: ["purchases"] });
    },
    onError: (error) => {
      pushNotification({ type: "error", title: "Fournisseurs", message: error.message });
    }
  });

  function resetForm() {
    setForm(initialForm);
    setEditingSupplierId(null);
  }

  function startEditing(supplier) {
    setEditingSupplierId(supplier.id);
    setForm({
      code: supplier.code || "",
      name: supplier.name || "",
      email: supplier.email || "",
      phone: supplier.phone || "",
      address: supplier.address || ""
    });
  }

  function handleDelete(supplier) {
    if (!supplier) {
      return;
    }

    deleteSupplier.mutate(supplier.id);
  }

  function handleSubmit(event) {
    event.preventDefault();

    const payload = {
      code: form.code.trim(),
      name: form.name.trim(),
      email: form.email.trim() || null,
      phone: form.phone.trim() || null,
      address: form.address.trim() || null
    };

    if (editingSupplierId) {
      updateSupplier.mutate({ id: editingSupplierId, payload });
      return;
    }

    createSupplier.mutate(payload);
  }

  if (!canRead) {
    return (
      <AppLayout title="Fournisseurs" description="Referentiel des partenaires utilises pour les commandes d'achat.">
        <AccessNotice message="Votre role ne permet pas de consulter les fournisseurs." />
      </AppLayout>
    );
  }

  const columns = [
    { key: "code", label: "Code" },
    { key: "name", label: "Nom" },
    { key: "email", label: "Email" },
    { key: "phone", label: "Telephone" }
  ];

  if (canUpdate || canDelete) {
    columns.push({
      key: "actions",
      label: "Actions",
      render: (row) => (
        <div className="flex gap-2">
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
              onClick={() => setPendingDeleteSupplier(row)}
            >
              Supprimer
            </button>
          ) : null}
        </div>
      )
    });
  }

  return (
    <AppLayout title="Fournisseurs" description="Referentiel des partenaires utilises pour les commandes d'achat.">
      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <div>
          {isLoading ? (
            <Panel className="p-8">Chargement des fournisseurs...</Panel>
          ) : (
            <Panel
              title="Fournisseurs"
              description="Liste des partenaires et fournisseurs enregistrés dans le système."
            >
              <DataTable columns={columns} rows={data} />
            </Panel>
          )}
        </div>

        {canCreate || editingSupplierId ? (
          <FormCard
            title={editingSupplierId ? "Modifier le fournisseur" : "Nouveau fournisseur"}
            description="Utiliser un code au format SUP-XXXX. Les creations hors ligne restent synchronisables automatiquement."
          >
            <form className="space-y-4" onSubmit={handleSubmit}>
              <div className="grid gap-4 md:grid-cols-2">
                <input
                  className="rounded-2xl border border-slate-200 px-4 py-3"
                  placeholder="Code"
                  value={form.code}
                  onChange={(event) => setForm({ ...form, code: event.target.value })}
                />
                <input
                  className="rounded-2xl border border-slate-200 px-4 py-3"
                  placeholder="Nom"
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                />
                <input
                  className="rounded-2xl border border-slate-200 px-4 py-3"
                  placeholder="Email"
                  value={form.email}
                  onChange={(event) => setForm({ ...form, email: event.target.value })}
                />
                <input
                  className="rounded-2xl border border-slate-200 px-4 py-3"
                  placeholder="Telephone"
                  value={form.phone}
                  onChange={(event) => setForm({ ...form, phone: event.target.value })}
                />
              </div>
              <textarea
                className="min-h-28 w-full rounded-2xl border border-slate-200 px-4 py-3"
                placeholder="Adresse"
                value={form.address}
                onChange={(event) => setForm({ ...form, address: event.target.value })}
              />
              <button
                type="submit"
                className="rounded-full bg-ink px-5 py-3 text-white disabled:opacity-60"
                disabled={createSupplier.isPending || updateSupplier.isPending || deleteSupplier.isPending}
              >
                {createSupplier.isPending || updateSupplier.isPending
                  ? "Enregistrement..."
                  : editingSupplierId
                    ? "Mettre a jour le fournisseur"
                    : "Ajouter le fournisseur"}
              </button>
              {editingSupplierId ? (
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
          <AccessNotice message="Votre role permet la consultation des fournisseurs, mais pas leur creation ou leur modification." />
        )}
      </div>

      <ConfirmDialog
        open={Boolean(pendingDeleteSupplier)}
        title={pendingDeleteSupplier ? `Supprimer ${pendingDeleteSupplier.code}` : ""}
        description={
          pendingDeleteSupplier
            ? `Cette action retire le fournisseur ${pendingDeleteSupplier.name} du referentiel utilise dans les achats.`
            : ""
        }
        confirmLabel="Confirmer la suppression"
        onConfirm={() => handleDelete(pendingDeleteSupplier)}
        onCancel={() => setPendingDeleteSupplier(null)}
        isPending={deleteSupplier.isPending}
      />
    </AppLayout>
  );
}
