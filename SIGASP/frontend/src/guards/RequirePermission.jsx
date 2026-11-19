import { AccessNotice } from "../components/AccessNotice";
import { usePermissions } from "../hooks/usePermissions";

export function RequirePermission({ permission, children }) {
  const { can } = usePermissions();

  if (!can(permission)) {
    return <AccessNotice />;
  }

  return children;
}
