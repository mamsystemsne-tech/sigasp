import './globals.css';
import { AppProviders } from '@/components/layout/AppProviders';
import { AppShell } from '@/components/layout/AppShell';

export const metadata = { title: 'SIGASP — TEMPLATE intégré', description: 'SIGASP avec AppShell Gull migré vers Next.js' };

export default function RootLayout({ children }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <body>
        <AppProviders>
          <a className="skip-link" href="#main-content">Aller au contenu</a>
          <AppShell>{children}</AppShell>
        </AppProviders>
      </body>
    </html>
  );
}
