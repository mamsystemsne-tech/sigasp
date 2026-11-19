import { hasPermission } from "../services/rbac";
import { useAuthStore } from "../store/authStore";

export function usePermissions() {
  const user = useAuthStore((state) => state.user);

  function can(permission) {
    if (!permission) {
      return true;
    }

    return hasPermission(user?.role, permission, user?.permissions);
  }

  return {
    can,
    permissions: user?.permissions || [],
    role: user?.role || null,
    user
  };
}
