import { getRequestSessionUser } from "@/lib/auth/session";
import { ProfilePage } from "@/components/profile/ProfilePage";

export const metadata = { title: "Profil utilisateur | LIBRARY" };

export default async function UserProfilePage() {
  const user = await getRequestSessionUser();

  return <ProfilePage user={user} />;
}
