"use client";

import {
  Activity, Airplay, AlertCircle, AlertTriangle, Anchor, Archive, ArrowDown,
  ArrowLeft, ArrowRight, ArrowUp, Bell, CalendarDays, Check, CheckCircle2,
  Circle, Clock3, Code2, Copy, Download, ExternalLink, File, FileText, Heart,
  Home, Info, LayoutDashboard, Link, LockKeyhole, Mail, Maximize2, Menu,
  MessageCircle, Minimize2, Network, Plus, Search, Settings, ShieldCheck,
  ShoppingCart, Star, Trash2, Upload, User, Users, X, Zap,
} from "lucide-react";
import { useMemo, useState } from "react";

const icons = [
  { name: "Activity", category: "Actions", component: Activity },
  { name: "Airplay", category: "Actions", component: Airplay },
  { name: "AlertCircle", category: "Actions", component: AlertCircle },
  { name: "AlertTriangle", category: "Actions", component: AlertTriangle },
  { name: "Anchor", category: "Actions", component: Anchor },
  { name: "Archive", category: "Actions", component: Archive },
  { name: "ArrowDown", category: "Actions", component: ArrowDown },
  { name: "ArrowLeft", category: "Actions", component: ArrowLeft },
  { name: "ArrowRight", category: "Actions", component: ArrowRight },
  { name: "ArrowUp", category: "Actions", component: ArrowUp },
  { name: "Check", category: "Actions", component: Check },
  { name: "CheckCircle2", category: "Actions", component: CheckCircle2 },
  { name: "Copy", category: "Actions", component: Copy },
  { name: "Download", category: "Actions", component: Download },
  { name: "ExternalLink", category: "Actions", component: ExternalLink },
  { name: "Plus", category: "Actions", component: Plus },
  { name: "Search", category: "Actions", component: Search },
  { name: "Trash2", category: "Actions", component: Trash2 },
  { name: "Upload", category: "Actions", component: Upload },
  { name: "X", category: "Actions", component: X },
  { name: "Zap", category: "Actions", component: Zap },
  { name: "Bell", category: "Interface", component: Bell },
  { name: "CalendarDays", category: "Interface", component: CalendarDays },
  { name: "Circle", category: "Interface", component: Circle },
  { name: "Clock3", category: "Interface", component: Clock3 },
  { name: "Code2", category: "Interface", component: Code2 },
  { name: "File", category: "Interface", component: File },
  { name: "FileText", category: "Interface", component: FileText },
  { name: "Home", category: "Interface", component: Home },
  { name: "Info", category: "Interface", component: Info },
  { name: "LayoutDashboard", category: "Interface", component: LayoutDashboard },
  { name: "Link", category: "Interface", component: Link },
  { name: "LockKeyhole", category: "Interface", component: LockKeyhole },
  { name: "Maximize2", category: "Interface", component: Maximize2 },
  { name: "Menu", category: "Interface", component: Menu },
  { name: "Minimize2", category: "Interface", component: Minimize2 },
  { name: "Settings", category: "Interface", component: Settings },
  { name: "ShieldCheck", category: "Interface", component: ShieldCheck },
  { name: "Mail", category: "Communication", component: Mail },
  { name: "MessageCircle", category: "Communication", component: MessageCircle },
  { name: "User", category: "Communication", component: User },
  { name: "Users", category: "Communication", component: Users },
  { name: "Heart", category: "Other", component: Heart },
  { name: "Network", category: "Other", component: Network },
  { name: "ShoppingCart", category: "Other", component: ShoppingCart },
  { name: "Star", category: "Other", component: Star },
];

const categories = ["All", ...new Set(icons.map(({ category }) => category))];
const categoryLabels = {
  All: "Toutes les catégories",
  Actions: "Actions",
  Interface: "Interface",
  Communication: "Communication",
  Other: "Autres",
};

const fontAwesomeEquivalents = [
  { name: "fa-address-book", equivalent: "Users", component: Users },
  { name: "fa-bars", equivalent: "Menu", component: Menu },
  { name: "fa-calendar-alt", equivalent: "CalendarDays", component: CalendarDays },
  { name: "fa-calendar-check", equivalent: "CalendarDays", component: CalendarDays },
  { name: "fa-check", equivalent: "Check", component: Check },
  { name: "fa-circle", equivalent: "Circle", component: Circle },
  { name: "fa-code", equivalent: "Code2", component: Code2 },
  { name: "fa-cog", equivalent: "Settings", component: Settings },
  { name: "fa-comment", equivalent: "MessageCircle", component: MessageCircle },
  { name: "fa-envelope", equivalent: "Mail", component: Mail },
  { name: "fa-file-alt", equivalent: "FileText", component: FileText },
  { name: "fa-home", equivalent: "Home", component: Home },
  { name: "fa-link", equivalent: "Link", component: Link },
  { name: "fa-lock", equivalent: "LockKeyhole", component: LockKeyhole },
  { name: "fa-search", equivalent: "Search", component: Search },
  { name: "fa-shopping-cart", equivalent: "ShoppingCart", component: ShoppingCart },
  { name: "fa-user", equivalent: "User", component: User },
];

function IconCard({ name, Icon }) {
  return (
    <li className="min-w-0 list-none">
      <div className="flex min-h-24 min-w-0 flex-col items-center justify-center gap-2 rounded-md border border-slate-200 bg-white px-2 py-4 text-center transition hover:border-violet-200 hover:bg-violet-50/40">
        <Icon aria-hidden="true" className="text-violet-700" size={22} strokeWidth={1.8} />
        <span className="max-w-full break-all text-xs font-medium text-slate-600">{name}</span>
      </div>
    </li>
  );
}

export function IconCatalogPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const filteredIcons = useMemo(() => icons.filter(({ name, category: iconCategory }) => (
    (category === "All" || iconCategory === category)
    && name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())
  )), [category, query]);

  return (
    <div className="min-w-0 space-y-6">
      <header className="border-b border-slate-200 pb-4">
        <p className="text-xs font-medium text-slate-400">Pages / Bibliothèque d’icônes</p>
        <h1 className="mt-1 text-[26px] font-normal tracking-tight text-slate-700">Icônes</h1>
      </header>

      <section aria-labelledby="icon-usage-title" className="rounded-md border border-slate-200/80 bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.035)]">
        <h2 id="icon-usage-title" className="text-[15px] font-semibold text-slate-700">Utilisation</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          LIBRARY utilise Lucide React. Importez uniquement l’icône nécessaire, puis fournissez un libellé accessible si elle porte une action.
        </p>
        <code className="mt-3 block overflow-x-auto rounded-md bg-slate-50 p-3 text-xs text-violet-800">
          import &#123; ShoppingCart &#125; from &quot;lucide-react&quot;
        </code>
      </section>

      <section aria-labelledby="icon-catalog-title" className="min-w-0 rounded-md border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.035)]">
        <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id="icon-catalog-title" className="text-[15px] font-semibold text-slate-700">Catalogue Lucide</h2>
            <p className="mt-1 text-sm text-slate-500">{filteredIcons.length} icône{filteredIcons.length === 1 ? "" : "s"}</p>
          </div>
          <div className="grid min-w-0 gap-3 sm:grid-cols-2 sm:items-end">
            <label className="block min-w-0 text-sm font-medium text-slate-600" htmlFor="icon-search">
              Rechercher une icône
              <span className="relative mt-1.5 block">
                <Search aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <input
                  className="min-h-11 w-full min-w-0 rounded-md border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-700 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-100"
                  id="icon-search"
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Ex. ShoppingCart"
                  type="search"
                  value={query}
                />
              </span>
            </label>
            <label className="block min-w-0 text-sm font-medium text-slate-600" htmlFor="icon-category">
              Catégorie
              <select
                className="mt-1.5 min-h-11 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-100"
                id="icon-category"
                onChange={(event) => setCategory(event.target.value)}
                value={category}
              >
                {categories.map((item) => <option key={item} value={item}>{categoryLabels[item] ?? item}</option>)}
              </select>
            </label>
          </div>
        </div>
        <div className="p-5">
          {filteredIcons.length ? (
            <ul aria-label="Icônes disponibles" className="grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
              {filteredIcons.map(({ name, component: Icon }) => <IconCard key={name} name={name} Icon={Icon} />)}
            </ul>
          ) : (
            <p className="rounded-md bg-slate-50 px-4 py-8 text-center text-sm text-slate-500" role="status">
              Aucune icône ne correspond à cette recherche.
            </p>
          )}
        </div>
      </section>

      <section aria-labelledby="fontawesome-equivalents-title" className="rounded-md border border-slate-200/80 bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.035)]">
        <h2 id="fontawesome-equivalents-title" className="text-[15px] font-semibold text-slate-700">Correspondances Font Awesome vers Lucide</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">Sélection de 17 équivalents sémantiques pour les glyphes Gull. Les correspondances sont indicatives ; le catalogue Font Awesome complet et sa police ne sont pas inclus.</p>
        <ul className="mt-4 grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
          {fontAwesomeEquivalents.map(({ name, equivalent, component: Icon }) => <IconCard key={name} name={`${name} → ${equivalent}`} Icon={Icon} />)}
        </ul>
      </section>

      <aside className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
        Le catalogue présente une sélection d’icônes Lucide, pas une copie exhaustive des polices et jeux tiers Gull.
      </aside>
      <footer className="border-t border-slate-200 pt-4 text-xs text-slate-400">
        LIBRARY · Catalogue statique ; aucune ressource de police d’icônes legacy n’est chargée.
      </footer>
    </div>
  );
}
