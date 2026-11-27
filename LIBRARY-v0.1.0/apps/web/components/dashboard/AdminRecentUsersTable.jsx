const userDateFormatter = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeZone: "UTC" });

export function AdminRecentUsersTable({ directory }) {
  if (!directory?.authorized) {
    return <p className="rounded-sm bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">Liste réservée aux administrateurs.</p>;
  }
  if (!directory.users.length) {
    return <p className="rounded-sm bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">Aucun compte utilisateur à afficher.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table aria-label="Comptes utilisateurs récemment créés" className="w-full min-w-[600px] text-left text-sm">
        <thead>
          <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
            <th scope="col" className="px-3 py-3">Nom</th>
            <th scope="col" className="px-3 py-3">E-mail</th>
            <th scope="col" className="px-3 py-3">Rôle</th>
            <th scope="col" className="px-3 py-3">État</th>
            <th scope="col" className="px-3 py-3">Créé le (UTC)</th>
          </tr>
        </thead>
        <tbody>
          {directory.users.map((user) => (
            <tr key={user.id} className="border-t border-slate-100">
              <th scope="row" className="px-3 py-3 font-medium text-slate-700">{user.name}</th>
              <td className="px-3 py-3 text-slate-600">{user.email}</td>
              <td className="px-3 py-3 text-slate-600">{user.role}</td>
              <td className="px-3 py-3 text-slate-600">{user.isActive ? "Actif" : "Désactivé"}</td>
              <td className="px-3 py-3 tabular-nums text-slate-600">{userDateFormatter.format(user.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
