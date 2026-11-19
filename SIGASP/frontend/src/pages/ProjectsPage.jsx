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
  name: "",
  description: "",
  status: "ACTIVE"
};

const STATUS_OPTIONS = [
  { value: "ACTIVE", label: "Actif" },
  { value: "COMPLETED", label: "Terminé" },
  { value: "CANCELLED", label: "Annulé" }
];

export function ProjectsPage() {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const [form, setForm] = useState(initialForm);
  const [editingProjectId, setEditingProjectId] = useState(null);
  const [pendingDeleteProject, setPendingDeleteProject] = useState(null);

  const canRead = hasPermission(user?.role, "projects:read");
  const canCreate = hasPermission(user?.role, "projects:create");
  const canUpdate = hasPermission(user?.role, "projects:update");
  const canDelete = hasPermission(user?.role, "projects:delete");

  const { data = [], isLoading } = useQuery({
    queryKey: ["projects"],
    queryFn: async () => await http.get("/projects"),
    enabled: canRead
  });

  const createProject = useMutation({
    mutationFn: async (payload) => await http.post("/projects", payload),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      pushNotification({
        type: "success",
        message: "Projet créé avec succès."
      });
      setForm(initialForm);
    },
    onError: (error) => {
      pushNotification({
        type: "error",
        message: error.response?.data?.error || "Erreur lors de la création du projet."
      });
    }
  });

  const updateProject = useMutation({
    mutationFn: async ({ id, payload }) => await http.put(`/projects/${id}`, payload),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      pushNotification({
        type: "success",
        message: "Projet mis à jour avec succès."
      });
      setForm(initialForm);
      setEditingProjectId(null);
    },
    onError: (error) => {
      pushNotification({
        type: "error",
        message: error.response?.data?.error || "Erreur lors de la mise à jour du projet."
      });
    }
  });

  const deleteProject = useMutation({
    mutationFn: async (id) => await http.raw.delete(`/projects/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      pushNotification({
        type: "success",
        message: "Projet supprimé avec succès."
      });
      setPendingDeleteProject(null);
    },
    onError: (error) => {
      pushNotification({
        type: "error",
        message: error.response?.data?.error || "Erreur lors de la suppression du projet."
      });
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();

    if (editingProjectId) {
      updateProject.mutate({ id: editingProjectId, payload: form });
    } else {
      createProject.mutate(form);
    }
  };

  const handleEdit = (project) => {
    setForm({
      name: project.name,
      description: project.description || "",
      status: project.status
    });
    setEditingProjectId(project.id);
  };

  const handleCancel = () => {
    setForm(initialForm);
    setEditingProjectId(null);
  };

  const handleDelete = (project) => {
    setPendingDeleteProject(project);
  };

  const confirmDelete = () => {
    if (pendingDeleteProject) {
      deleteProject.mutate(pendingDeleteProject.id);
    }
  };

  const columns = [
    { key: "name", header: "Nom", sortable: true },
    {
      key: "description",
      header: "Description",
      render: (value) => value ? (value.length > 50 ? `${value.substring(0, 50)}...` : value) : "-"
    },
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

  if (!canRead) {
    return <AccessNotice />;
  }

  return (
    <div className="space-y-6">
      <AppLayout title="Projets" description="Gérer les projets de l'organisation">

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <FormCard
            title={editingProjectId ? "Modifier le projet" : "Nouveau projet"}
            onSubmit={handleSubmit}
            submitLabel={editingProjectId ? "Mettre à jour" : "Créer"}
            onCancel={editingProjectId ? handleCancel : undefined}
            isSubmitting={createProject.isPending || updateProject.isPending}
            canSubmit={canCreate || (editingProjectId && canUpdate)}
          >
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nom *
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Statut
                </label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {STATUS_OPTIONS.map(option => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </FormCard>
        </div>

        <div className="lg:col-span-2">
          <Panel
            title="Projets existants"
            description="Suivez l'état des projets et leur progression."
          >
            <DataTable
              data={data}
              columns={columns}
              isLoading={isLoading}
              onEdit={canUpdate ? handleEdit : undefined}
              onDelete={canDelete ? handleDelete : undefined}
              emptyMessage="Aucun projet trouvé"
            />
          </Panel>
        </div>
      </div>

      <ConfirmDialog
        isOpen={!!pendingDeleteProject}
        title="Supprimer le projet"
        message={`Êtes-vous sûr de vouloir supprimer le projet "${pendingDeleteProject?.name}" ? Cette action est irréversible.`}
        confirmLabel="Supprimer"
        cancelLabel="Annuler"
        onConfirm={confirmDelete}
        onCancel={() => setPendingDeleteProject(null)}
        isLoading={deleteProject.isPending}
        variant="danger"
      />
      </AppLayout>
    </div>
  );
}
