import { NavLink } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { SyncStatusPill } from "./SyncStatusPill";
import { useOnlineStatus } from "../hooks/useOnlineStatus";
import { usePermissions } from "../hooks/usePermissions";
import { useSessionExpiry } from "../hooks/useSessionExpiry";
import { moduleRegistry } from "../modules/moduleRegistry";
import { http } from "../services/httpClient";
import { pushNotification } from "../store/notificationStore";
import { useAuthStore } from "../store/authStore";
import { Badge } from "../design-system";

export function AppShell({ children }) {
  const { user, clearSession } = useAuthStore();
  const { can } = usePermissions();
  const isOnline = useOnlineStatus();
  const session = useSessionExpiry();
  const visibleSections = moduleRegistry
    .map((section) => ({
      title: section.section,
      links: section.items.filter((link) => can(link.permission))
    }))
    .filter((section) => section.links.length > 0);

  async function handleLogout() {
    try {
      await http.raw.post("/auth/logout", {});
    } catch {
      // La deconnexion locale doit rester possible meme si le reseau est indisponible.
    }

    clearSession();
    pushNotification({
      type: "info",
      title: "Session fermee",
      message: "Tu as ete deconnecte de l'application."
    });
  }

  const { data: currentOrganization } = useQuery({
    queryKey: ["organization", "current"],
    queryFn: async () => await http.get("/organizations/current"),
    enabled: Boolean(user),
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false
  });

  const connectionClass = isOnline
    ? "border-sky-200 bg-sky-50 text-sky-700"
    : "border-orange-200 bg-orange-50 text-orange-700";
  const sessionClass = session.isExpired
    ? "border-rose-200 bg-rose-50 text-rose-700"
    : session.isExpiringSoon
      ? "border-amber-200 bg-amber-50 text-amber-700"
      : "border-emerald-200 bg-emerald-50 text-emerald-700";

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(86,101,240,0.14),_transparent_28%),radial-gradient(circle_at_bottom_right,_rgba(255,107,107,0.10),_transparent_24%),#f4f7ff] text-slate-900">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-4 lg:flex-row lg:px-6 lg:py-6">
        <aside className="w-full shrink-0 lg:sticky lg:top-6 lg:h-[calc(100vh-3rem)] lg:w-80">
          <div className="flex h-full min-h-0 flex-col rounded-[32px] border border-slate-200/70 bg-white/90 p-5 shadow-soft backdrop-blur">
            <div className="rounded-[28px] border border-slate-200 bg-gradient-to-br from-brand-700 via-slate-900 to-slate-950 p-5 text-white shadow-card">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-display text-2xl font-semibold tracking-tight">SIGASP</p>
                  <p className="mt-2 text-sm leading-6 text-slate-300">
                    SDL • Design Language Enterprise
                  </p>
                </div>
                <Badge tone="info" className="bg-white/15 text-white">
                  v1.0
                </Badge>
              </div>
            </div>

            <nav className="mt-6 min-h-0 flex-1 space-y-6 overflow-y-auto pr-1">
              {visibleSections.map((section) => (
                <div key={section.title} className="space-y-2">
                  <p className="px-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-slate-400">
                    {section.title}
                  </p>
                  {section.links.map((link) => (
                    <NavLink
                      key={link.path}
                      to={link.path}
                      className={({ isActive }) =>
                        `block rounded-2xl px-4 py-3 text-sm transition ${
                          isActive
                            ? "bg-brand-600 text-white shadow-card"
                            : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                        }`
                      }
                    >
                      {link.label}
                    </NavLink>
                  ))}
                </div>
              ))}
            </nav>

            <div className="mt-6 shrink-0 rounded-[24px] border border-slate-200 bg-slate-50/80 p-4 text-sm">
              <p className="font-semibold text-slate-900">{user?.fullName || "Utilisateur"}</p>
              <p className="mt-1 text-slate-600">
                {user?.role}
                {user?.tenantId ? ` · ${String(user.tenantId).slice(0, 8)}` : ""}
              </p>
              <div className="mt-4 space-y-2">
                <div className="rounded-2xl border border-slate-200 bg-white px-3 py-2">
                  <p className="text-[11px] uppercase tracking-[0.2em] text-slate-400">Organisation</p>
                  <p className="mt-1 truncate text-xs text-slate-700">
                    {currentOrganization?.name || user?.organizationId || "non defini"}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white px-3 py-2">
                  <p className="text-[11px] uppercase tracking-[0.2em] text-slate-400">Session</p>
                  <p className="mt-1 text-xs text-slate-700">{session.label}</p>
                </div>
              </div>
              <button
                type="button"
                className="mt-4 rounded-full bg-coral px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-600"
                onClick={handleLogout}
              >
                Se deconnecter
              </button>
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          <div className="mb-4 flex flex-wrap items-center gap-2 rounded-[24px] border border-slate-200/70 bg-white/85 p-4 shadow-soft backdrop-blur lg:hidden">
            <Badge tone={isOnline ? "success" : "warning"}>{isOnline ? "En ligne" : "Hors ligne"}</Badge>
            <Badge tone={session.isExpired ? "danger" : session.isExpiringSoon ? "warning" : "success"}>Session {session.label}</Badge>
            <SyncStatusPill />
          </div>
          <div className="rounded-[32px] border border-slate-200/70 bg-white/80 p-2 shadow-soft backdrop-blur lg:p-3">
            <div className="min-h-[calc(100vh-6rem)] rounded-[28px] bg-transparent p-1 sm:p-2">
              {children}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
