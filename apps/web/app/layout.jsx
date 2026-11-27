import "@fontsource/nunito/300.css";
import "@fontsource/nunito/400.css";
import "@fontsource/nunito/600.css";
import "@fontsource/nunito/700.css";
import "@fontsource/nunito/800.css";
import "@fontsource/nunito/900.css";
import "./globals.css";
import { connection } from "next/server";
import { AppShell } from "../components/layout/AppShell.jsx";
import { AuthProvider } from "../components/auth/AuthProvider.jsx";

export const metadata = {
  title: "SIGASP — Approvisionnements",
  description: "Espace opérationnel SIGASP pour les approvisionnements.",
};

export default async function RootLayout({ children }) {
  await connection();

  return (
    <html lang="fr">
      <body>
        <AuthProvider>
          <AppShell>{children}</AppShell>
        </AuthProvider>
      </body>
    </html>
  );
}
