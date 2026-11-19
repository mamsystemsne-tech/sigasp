export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white/90 px-4 py-4 text-sm text-slate-500 backdrop-blur lg:px-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p>© 2025 TEMPLATE. Administration réutilisable.</p>
        <div className="flex items-center gap-4">
          <a href="/dashboard/v1" className="hover:text-[#663399]">Accueil</a>
          <a href="/finance" className="hover:text-[#663399]">Finance</a>
          <a href="/forms/basic" className="hover:text-[#663399]">Formulaires</a>
        </div>
      </div>
    </footer>
  );
}
