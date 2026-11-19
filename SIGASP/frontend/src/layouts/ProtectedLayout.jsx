import { useEffect } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "../components/AppShell";
import { RequirePermission } from "../guards/RequirePermission";
import { routeModules } from "../modules/moduleRegistry";
import { http } from "../services/httpClient";
import { useAuthStore } from "../store/authStore";
import { useAutoSync } from "../sync/useAutoSync";

export function ProtectedLayout() {
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const setSession = useAuthStore((state) => state.setSession);

  useAutoSync();

  useEffect(() => {
    if (!token) {
      return undefined;
    }

    let isMounted = true;

    http
      .get("/auth/me")
      .then((data) => {
        if (!isMounted) {
          return;
        }

        if (
          data?.id !== user?.id ||
          data?.email !== user?.email ||
          data?.role !== user?.role ||
          data?.fullName !== user?.fullName ||
          data?.tenantId !== user?.tenantId
        ) {
          setSession({ token, user: data });
        }
      })
      .catch(() => undefined);

    return () => {
      isMounted = false;
    };
  }, [setSession, token, user?.email, user?.fullName, user?.id, user?.role, user?.tenantId]);

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return (
    <AppShell>
      <Routes>
        {routeModules.map(({ path, routePath, permission, component: Page }) => (
          <Route
            key={routePath || path}
            path={routePath || path}
            element={
              <RequirePermission permission={permission}>
                <Page />
              </RequirePermission>
            }
          />
        ))}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  );
}
