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
  name: "",
  originalName: "",
  mimeType: "application/pdf",
  sizeBytes: "1",
  filePath: "",
  fileUrl: "",
  type: "OTHER",
  linkedModule: "",
  linkedEntityId: "",
  description: ""
};

export function DocumentsModulePage() {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const [filters, setFilters] = useState({ type: "", status: "" });
  const [form, setForm] = useState(initialForm);
  const [editingDocument, setEditingDocument] = useState(null);

  const canRead = hasPermission(user?.role, "documents:read");
  const canCreate = hasPermission(user?.role, "documents:create");
  const canUpdate = hasPermission(user?.role, "documents:update");
  const canDelete = hasPermission(user?.role, "documents:delete");

  const { data: documents = [], isLoading } = useQuery({
    queryKey: ["documents", filters],
    queryFn: async () =>
      (await http.raw.get("/documents", {
        params: {
          ...(filters.type ? { type: filters.type } : {}),
          ...(filters.status ? { status: filters.status } : {})
        }
      })).data,
    enabled: canRead
  });

  const stats = useMemo(() => ({
    total: documents.length,
    invoices: documents.filter((document) => document.type === "INVOICE").length,
    processing: documents.filter((document) => document.status === "PROCESSING").length,
    processed: documents.filter((document) => document.status === "PROCESSED").length
  }), [documents]);

  const createDocument = useMutation({
    mutationFn: async (payload) => await http.post("/documents", payload),
    onSuccess: () => {
      pushNotification({ type: "success", title: "Documents", message: "Document reference avec succes." });
      setForm(initialForm);
      setEditingDocument(null);
      queryClient.invalidateQueries({ queryKey: ["documents"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error) => pushNotification({ type: "error", title: "Documents", message: error.message })
  });

  const updateDocument = useMutation({
    mutationFn: async ({ id, payload }) => await http.patch(`/documents/${id}`, payload),
    onSuccess: () => {
      pushNotification({ type: "success", title: "Documents", message: "Document mis a jour." });
      setForm(initialForm);
      setEditingDocument(null);
      queryClient.invalidateQueries({ queryKey: ["documents"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error) => pushNotification({ type: "error", title: "Documents", message: error.message })
  });

  const deleteDocument = useMutation({
    mutationFn: async (id) => await http.delete(`/documents/${id}`),
    onSuccess: () => {
      pushNotification({ type: "success", title: "Documents", message: "Document supprime." });
      queryClient.invalidateQueries({ queryKey: ["documents"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error) => pushNotification({ type: "error", title: "Documents", message: error.message })
  });

  function handleSubmit(event) {
    event.preventDefault();
    const payload = {
      name: form.name.trim(),
      originalName: form.originalName.trim() || form.name.trim(),
      mimeType: form.mimeType.trim(),
      sizeBytes: Number(form.sizeBytes),
      filePath: form.filePath.trim(),
      ...(form.fileUrl.trim() ? { fileUrl: form.fileUrl.trim() } : {}),
      type: form.type,
      ...(form.linkedModule.trim() ? { linkedModule: form.linkedModule.trim() } : {}),
      ...(form.linkedEntityId ? { linkedEntityId: Number(form.linkedEntityId) } : {}),
      description: form.description.trim() || undefined
    };

    if (editingDocument) {
      updateDocument.mutate({ id: editingDocument.id, payload });
    } else {
      createDocument.mutate(payload);
    }
  }

  if (!canRead) {
    return (
      <AppLayout title="Documents" description="Index documentaire de l'organisation.">
        <AccessNotice message="Votre role ne permet pas de consulter les documents." />
      </AppLayout>
    );
  }

  const columns = [
    { key: "name", label: "Nom" },
    { key: "type", label: "Type" },
    { key: "status", label: "Etat" },
    { key: "sizeBytes", label: "Taille", render: (row) => `${(Number(row.sizeBytes || 0) / 1024).toFixed(1)} Ko` },
    { key: "description", label: "Description" },
    {
      key: "actions",
      label: "Actions",
      render: (row) => (canUpdate || canDelete) ? (
        <div className="flex flex-wrap gap-2">
          {canUpdate ? (
            <button
              type="button"
              className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700"
              onClick={() => {
                setEditingDocument(row);
                setForm({
                  name: row.name || "",
                  originalName: row.originalName || row.name || "",
                  mimeType: row.mimeType || "application/pdf",
                  sizeBytes: row.sizeBytes ?? "1",
                  filePath: row.filePath || "",
                  fileUrl: row.fileUrl || "",
                  type: row.type || "OTHER",
                  linkedModule: row.linkedModule || "",
                  linkedEntityId: row.linkedEntityId ? String(row.linkedEntityId) : "",
                  description: row.description || ""
                });
              }}
            >
              Editer
            </button>
          ) : null}
          {canDelete ? (
            <button
              type="button"
              className="rounded-full border border-red-200 px-3 py-1 text-xs font-medium text-red-700"
              onClick={() => {
                if (window.confirm("Supprimer ce document ?")) {
                  deleteDocument.mutate(row.id);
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
    <div className="space-y-6">
      <AppLayout title="Documents" description="Reference, classement et suivi des pieces liees aux achats et paiements.">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Documents" value={stats.total} accent="bg-ocean" />
        <StatCard label="Factures" value={stats.invoices} accent="bg-coral" />
        <StatCard label="En traitement" value={stats.processing} accent="bg-gold" />
        <StatCard label="Traites" value={stats.processed} accent="bg-ink" />
      </div>
      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-4">
          <Panel className="p-5" title="Filtres" description="Affinez la liste des documents par type et état.">
            <div className="grid gap-3 md:grid-cols-2">
              <select className="rounded-2xl border border-slate-200 px-4 py-3" value={filters.type} onChange={(event) => setFilters({ ...filters, type: event.target.value })}>
                <option value="">Tous les types</option>
                <option value="INVOICE">Facture</option>
                <option value="RECEIPT">Recu</option>
                <option value="CONTRACT">Contrat</option>
                <option value="REPORT">Rapport</option>
                <option value="OTHER">Autre</option>
              </select>
              <select className="rounded-2xl border border-slate-200 px-4 py-3" value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })}>
                <option value="">Tous les etats</option>
                <option value="UPLOADED">Reference</option>
                <option value="PROCESSING">En traitement</option>
                <option value="PROCESSED">Traite</option>
                <option value="ERROR">Erreur</option>
              </select>
            </div>
          </Panel>
          {isLoading ? (
            <Panel className="p-8">Chargement des documents...</Panel>
          ) : (
            <Panel title="Documents" description="Documents référencés de l'organisation">
              <DataTable columns={columns} rows={documents} />
            </Panel>
          )}
        </div>
        {canCreate || canUpdate ? (
          <FormCard
            title={editingDocument ? "Modifier un document" : "Referencer un document"}
            description={editingDocument ? "Modifiez les informations puis sauvegardez." : "Le stockage fichier n'est pas encore active : on reference le chemin ou l'URL existante."}
          >
            <form className="space-y-4" onSubmit={handleSubmit}>
              <input className="w-full rounded-2xl border border-slate-200 px-4 py-3" placeholder="Nom interne" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
              <input className="w-full rounded-2xl border border-slate-200 px-4 py-3" placeholder="Nom original" value={form.originalName} onChange={(event) => setForm({ ...form, originalName: event.target.value })} />
              <div className="grid gap-4 md:grid-cols-2">
                <select className="rounded-2xl border border-slate-200 px-4 py-3" value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}>
                  <option value="INVOICE">Facture</option>
                  <option value="RECEIPT">Recu</option>
                  <option value="CONTRACT">Contrat</option>
                  <option value="REPORT">Rapport</option>
                  <option value="OTHER">Autre</option>
                </select>
                <input className="rounded-2xl border border-slate-200 px-4 py-3" placeholder="MIME type" value={form.mimeType} onChange={(event) => setForm({ ...form, mimeType: event.target.value })} />
              </div>
              <input className="w-full rounded-2xl border border-slate-200 px-4 py-3" placeholder="/documents/facture.pdf" value={form.filePath} onChange={(event) => setForm({ ...form, filePath: event.target.value })} />
              <input className="w-full rounded-2xl border border-slate-200 px-4 py-3" placeholder="URL publique optionnelle" value={form.fileUrl} onChange={(event) => setForm({ ...form, fileUrl: event.target.value })} />
              <div className="grid gap-4 md:grid-cols-3">
                <input className="rounded-2xl border border-slate-200 px-4 py-3" type="number" min="1" value={form.sizeBytes} onChange={(event) => setForm({ ...form, sizeBytes: event.target.value })} />
                <input className="rounded-2xl border border-slate-200 px-4 py-3" placeholder="Module lie" value={form.linkedModule} onChange={(event) => setForm({ ...form, linkedModule: event.target.value })} />
                <input className="rounded-2xl border border-slate-200 px-4 py-3" type="number" min="1" placeholder="ID lie" value={form.linkedEntityId} onChange={(event) => setForm({ ...form, linkedEntityId: event.target.value })} />
              </div>
              <textarea className="min-h-20 w-full rounded-2xl border border-slate-200 px-4 py-3" placeholder="Description" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
              <div className="flex items-center gap-3">
                <button type="submit" className="rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white" disabled={(editingDocument ? updateDocument.isPending : createDocument.isPending)}>
                  {editingDocument ? "Sauvegarder" : "Referencer"}
                </button>
                {editingDocument ? (
                  <button
                    type="button"
                    className="rounded-full border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700"
                    onClick={() => {
                      setEditingDocument(null);
                      setForm(initialForm);
                    }}
                  >
                    Annuler
                  </button>
                ) : null}
              </div>
            </form>
          </FormCard>
        ) : null}
      </div>
      </AppLayout>
    </div>
  );
}
