import "./globals.css";

export const metadata = {
  title: { default: "LIBRARY", template: "%s · LIBRARY" },
  description: "Espace de gestion et de consultation de bibliothèque.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
