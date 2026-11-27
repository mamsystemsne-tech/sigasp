import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { getRequestSessionUser } from "@/lib/auth/session";

export default async function ProtectedLayout({ children }) {
  const user = await getRequestSessionUser();
  if (!user) redirect("/login?reason=unauthenticated");
  return <AppShell user={{ name: user.name, email: user.email, role: user.role }}>{children}</AppShell>;
}
