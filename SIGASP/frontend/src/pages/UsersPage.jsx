import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AccessNotice } from "../components/AccessNotice";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { DataTable } from "../components/DataTable";
import { FormCard } from "../components/FormCard";
import AppLayout from "../layouts/AppLayout";
import { Panel } from "../components/Panel";
import { http } from "../services/httpClient";
import { formatRole, getAssignableRoles, hasPermission, normalizeRole } from "../services/rbac";
import { useAuthStore } from "../store/authStore";
import { pushNotification } from "../store/notificationStore";

const initialForm = {
  fullName: "",
  email: "",
  password: "",
  role: "VIEWER"
};

const roleFilterOptions = [
  "SUPER_ADMIN",
  "ORG_ADMIN",
  "PROCUREMENT",
  "FINANCE",
  "PHARMACY",
  "WAREHOUSE",
  "AUDITOR",
  "VIEWER",
  "AGENT",
  "ADMIN",
  "MANAGER"
];

const roleDescriptions = {
  SUPER_ADMIN: "Administration plateforme et organisations.",
  ORG_ADMIN: "Administration complete dans l'organisation.",
  PROCUREMENT: "Achats, fournisseurs, demandes et commandes.",
  FINANCE: "Paiements, budgets, finance et rapports.",
  PHARMACY: "Catalogue, stock pharmacie et demandes.",
  WAREHOUSE: "Stock, entrepots et mouvements.",
  AUDITOR: "Lecture seule, journaux et controles.",
  VIEWER: "Consultation operationnelle limitee.",
  AGENT: "Role legacy conserve en compatibilite."
};

export function UsersPage() {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const [form, setForm] = useState(initialForm);
  const [editingUserId, setEditingUserId] = useState(null);
  const [pendingDeleteUser, setPendingDeleteUser] = useState(null);
  const [passwordTargetUser, setPasswordTargetUser] = useState(null);
  const [passwordForm, setPasswordForm] = useState({ password: "", confirmPassword: "" });
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");

  const canRead = hasPermission(user?.role, "auth:read");
  const canManage = hasPermission(user?.role, "auth:manage");
  const isEditing = Boolean(editingUserId);
  const assignableRoles = getAssignableRoles(user?.role);

  const { data = [], isLoading } = useQuery({
    queryKey: ["users"],
    queryFn: async () => await http.get("/auth/users"),
    enabled: canRead
  });

  const normalizedSearch = search.trim().toLowerCase();
  const filteredUsers = data
    .filter((entry) => (roleFilter === "ALL" ? true : normalizeRole(entry.role) === roleFilter || entry.role === roleFilter))
    .filter((entry) => {
      if (!normalizedSearch) {
        return true;
      }

      return [entry.fullName, entry.email, entry.role, formatRole(entry.role)]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(normalizedSearch));
    })
    .sort((left, right) => {
      const leftDate = new Date(left.createdAt || 0).getTime();
      const rightDate = new Date(right.createdAt || 0).getTime();
      return rightDate - leftDate;
    });

  const createUser = useMutation({
    mutationFn: async (payload) => await http.post("/auth/users", payload),
    onSuccess: () => {
      pushNotification({
        type: "success",
        title: "Utilisateurs",
        message: "Utilisateur cree avec succes."
      });
      setForm(initialForm);
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
    onError: (error) => {
      pushNotification({ type: "error", title: "Utilisateurs", message: error.message });
    }
  });

  const updateUser = useMutation({
    mutationFn: async ({ id, payload }) => await http.patch(`/auth/users/${id}`, payload),
    onSuccess: () => {
      pushNotification({
        type: "success",
        title: "Utilisateurs",
        message: "Utilisateur mis a jour avec succes."
      });
      resetForm();
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
    onError: (error) => {
      pushNotification({ type: "error", title: "Utilisateurs", message: error.message });
    }
  });

  const deleteUser = useMutation({
    mutationFn: async (id) => await http.delete(`/auth/users/${id}`),
    onSuccess: () => {
      pushNotification({
        type: "success",
        title: "Utilisateurs",
        message: "Utilisateur supprime avec succes."
      });
      setPendingDeleteUser(null);
      if (editingUserId) {
        resetForm();
      }
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
    onError: (error) => {
      pushNotification({ type: "error", title: "Utilisateurs", message: error.message });
    }
  });

  const resetPassword = useMutation({
    mutationFn: async ({ id, password }) =>
      await http.patch(`/auth/users/${id}/password`, { password }),
    onSuccess: () => {
      pushNotification({
        type: "success",
        title: "Utilisateurs",
        message: "Mot de passe reinitialise avec succes."
      });
      setPasswordTargetUser(null);
      setPasswordForm({ password: "", confirmPassword: "" });
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
    onError: (error) => {
      pushNotification({ type: "error", title: "Utilisateurs", message: error.message });
    }
  });

  function resetForm() {
    setForm(initialForm);
    setEditingUserId(null);
  }

  function startEditing(selectedUser) {
    setEditingUserId(selectedUser.id);
    setForm({
      fullName: selectedUser.fullName || "",
      email: selectedUser.email || "",
      password: "",
      role: normalizeRole(selectedUser.role || "VIEWER")
    });
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (isEditing) {
      updateUser.mutate({
        id: editingUserId,
        payload: {
          fullName: form.fullName.trim(),
          email: form.email.trim(),
          role: form.role
        }
      });
      return;
    }

    createUser.mutate({
      fullName: form.fullName.trim(),
      email: form.email.trim(),
      password: form.password,
      role: form.role
    });
  }

  function handleDelete(selectedUser) {
    if (!selectedUser) {
      return;
    }
    deleteUser.mutate(selectedUser.id);
  }

  function openPasswordReset(selectedUser) {
    setPasswordTargetUser(selectedUser);
    setPasswordForm({ password: "", confirmPassword: "" });
  }

  function canManageTarget(selectedUser) {
    if (!selectedUser || Number(selectedUser.id) === Number(user?.id)) {
      return false;
    }

    const targetRole = normalizeRole(selectedUser.role);
    if (targetRole === "SUPER_ADMIN" && normalizeRole(user?.role) !== "SUPER_ADMIN") {
      return false;
    }

    return canManage;
  }

  function handlePasswordResetSubmit(event) {
    event.preventDefault();

    if (!passwordTargetUser) {
      return;
    }

    if (passwordForm.password.trim().length < 8) {
      pushNotification({
        type: "error",
        title: "Utilisateurs",
        message: "Le mot de passe doit contenir au moins 8 caracteres."
      });
      return;
    }

    if (passwordForm.password !== passwordForm.confirmPassword) {
      pushNotification({
        type: "error",
        title: "Utilisateurs",
        message: "La confirmation du mot de passe ne correspond pas."
      });
      return;
    }

    resetPassword.mutate({ id: passwordTargetUser.id, password: passwordForm.password });
  }

  const columns = [
    { key: "fullName", label: "Nom complet" },
    { key: "email", label: "Email" },
    {
      key: "role",
      label: "Role",
      render: (row) => (
        <div className="min-w-[12rem]">
          <span className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
            {formatRole(row.role)}
          </span>
          {row.role !== normalizeRole(row.role) ? (
            <p className="mt-1 text-[11px] text-amber-600">Legacy: {row.role}</p>
          ) : null}
        </div>
      )
    }
  ];

  if (canManage) {
    columns.push({
      key: "actions",
      label: "Actions",
      render: (row) => (
        <div className="flex gap-2">
          <button
            type="button"
            className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700"
            disabled={!canManageTarget(row) && Number(row.id) !== Number(user?.id)}
            onClick={() => startEditing(row)}
          >
            Modifier
          </button>
          <button
            type="button"
            className="rounded-full border border-red-200 px-3 py-1 text-xs font-medium text-red-700 disabled:cursor-not-allowed disabled:opacity-40"
            disabled={!canManageTarget(row)}
            onClick={() => setPendingDeleteUser(row)}
          >
            Supprimer
          </button>
          <button
            type="button"
            className="rounded-full border border-amber-200 px-3 py-1 text-xs font-medium text-amber-700 disabled:cursor-not-allowed disabled:opacity-40"
            disabled={!canManageTarget(row)}
            onClick={() => openPasswordReset(row)}
          >
            Reset MDP
          </button>
        </div>
      )
    });
  }

  if (!canRead) {
    return (
      <div className="space-y-6">
      
        <AppLayout title="Utilisateurs" description="Gestion des comptes applicatifs et des roles d'acces.">
        <AccessNotice message="Votre role ne permet pas de consulter les utilisateurs." />
        </AppLayout>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AppLayout title="Utilisateurs" description="Gestion des comptes applicatifs et des roles d'acces.">
      <Panel className="p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-slate-700">Filtres utilisateurs</p>
          <p className="text-xs text-slate-500">{filteredUsers.length} resultat(s)</p>
        </div>
        <div className="grid gap-3 md:grid-cols-[2fr_1fr_auto]">
          <input
            className="rounded-2xl border border-slate-200 px-4 py-3"
            placeholder="Rechercher par nom, email ou role"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <select
            className="rounded-2xl border border-slate-200 px-4 py-3"
            value={roleFilter}
            onChange={(event) => setRoleFilter(event.target.value)}
          >
            <option value="ALL">Tous les roles</option>
            {roleFilterOptions.map((role) => (
              <option key={role} value={role}>
                {formatRole(role)}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="rounded-full border border-slate-200 px-4 py-2 text-sm text-slate-700"
            onClick={() => {
              setSearch("");
              setRoleFilter("ALL");
            }}
          >
            Reinitialiser
          </button>
        </div>
      </Panel>
      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div>
          {isLoading ? (
            <Panel className="p-8">Chargement des utilisateurs...</Panel>
          ) : (
            <DataTable columns={columns} rows={filteredUsers} emptyMessage="Aucun utilisateur trouve." />
          )}
        </div>

        {canManage || isEditing ? (
          <FormCard
            title={isEditing ? "Modifier l'utilisateur" : "Nouvel utilisateur"}
            description="Les mots de passe doivent contenir au moins 8 caracteres."
          >
            <form className="space-y-4" onSubmit={handleSubmit}>
              <div className="grid gap-4">
                <input
                  className="rounded-2xl border border-slate-200 px-4 py-3"
                  placeholder="Nom complet"
                  value={form.fullName}
                  onChange={(event) => setForm({ ...form, fullName: event.target.value })}
                  required
                />
                <input
                  className="rounded-2xl border border-slate-200 px-4 py-3"
                  type="email"
                  placeholder="Email"
                  value={form.email}
                  onChange={(event) => setForm({ ...form, email: event.target.value })}
                  required
                />
                {!isEditing ? (
                  <input
                    className="rounded-2xl border border-slate-200 px-4 py-3"
                    type="password"
                    placeholder="Mot de passe"
                    value={form.password}
                    minLength={8}
                    onChange={(event) => setForm({ ...form, password: event.target.value })}
                    required
                  />
                ) : null}
                <div>
                  <select
                    className="w-full rounded-2xl border border-slate-200 px-4 py-3"
                    value={form.role}
                    onChange={(event) => setForm({ ...form, role: event.target.value })}
                  >
                    {assignableRoles.map((role) => (
                      <option key={role} value={role}>
                        {formatRole(role)}
                      </option>
                    ))}
                  </select>
                  <p className="mt-2 text-xs text-slate-500">
                    {roleDescriptions[form.role] || "Role compatible avec les anciens comptes."}
                  </p>
                </div>
              </div>
              <button
                type="submit"
                className="rounded-full bg-ink px-5 py-3 text-white disabled:opacity-60"
                disabled={createUser.isPending || updateUser.isPending || deleteUser.isPending}
              >
                {createUser.isPending || updateUser.isPending
                  ? "Enregistrement..."
                  : isEditing
                    ? "Mettre a jour l'utilisateur"
                    : "Ajouter l'utilisateur"}
              </button>
              {isEditing ? (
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
          <AccessNotice message="Votre role permet la consultation des utilisateurs, mais pas leur gestion." />
        )}
      </div>

      {canManage && passwordTargetUser ? (
        <FormCard
          title={`Reset mot de passe - ${passwordTargetUser.fullName}`}
          description={`Compte cible: ${passwordTargetUser.email}`}
        >
          <form className="space-y-4" onSubmit={handlePasswordResetSubmit}>
            <input
              className="w-full rounded-2xl border border-slate-200 px-4 py-3"
              type="password"
              placeholder="Nouveau mot de passe"
              minLength={8}
              value={passwordForm.password}
              onChange={(event) => setPasswordForm({ ...passwordForm, password: event.target.value })}
              required
            />
            <input
              className="w-full rounded-2xl border border-slate-200 px-4 py-3"
              type="password"
              placeholder="Confirmer le nouveau mot de passe"
              minLength={8}
              value={passwordForm.confirmPassword}
              onChange={(event) =>
                setPasswordForm({
                  ...passwordForm,
                  confirmPassword: event.target.value
                })
              }
              required
            />
            <button
              type="submit"
              className="rounded-full bg-amber-600 px-5 py-3 text-white disabled:opacity-60"
              disabled={resetPassword.isPending}
            >
              {resetPassword.isPending ? "Reinitialisation..." : "Confirmer le reset"}
            </button>
            <button
              type="button"
              className="ml-3 rounded-full border border-slate-200 px-5 py-3 text-slate-700"
              onClick={() => {
                setPasswordTargetUser(null);
                setPasswordForm({ password: "", confirmPassword: "" });
              }}
            >
              Annuler
            </button>
          </form>
        </FormCard>
      ) : null}

      <ConfirmDialog
        open={Boolean(pendingDeleteUser)}
        title={pendingDeleteUser ? `Supprimer ${pendingDeleteUser.fullName}` : ""}
        description={
          pendingDeleteUser
            ? `Cette action supprime definitivement le compte ${pendingDeleteUser.email}.`
            : ""
        }
        confirmLabel="Confirmer la suppression"
        onConfirm={() => handleDelete(pendingDeleteUser)}
        onCancel={() => setPendingDeleteUser(null)}
        isPending={deleteUser.isPending}
      />
      </AppLayout>
    </div>
  );
}
