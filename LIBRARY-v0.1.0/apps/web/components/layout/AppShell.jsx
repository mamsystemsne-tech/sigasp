"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  BadgeCheck, Bell, CalendarDays, ChartNoAxesCombined, ChevronDown, CloudSun,
  CircleHelp, ClipboardList, FileText, LayoutDashboard, LifeBuoy, ListPlus, Maximize2, Menu,
  MessageCircle, MessageSquareText, Search, Sparkles, Star, Users, X, Grid2X2, Settings, Command, ListChecks,
  Tag, Shapes, TableProperties, Square, ShoppingBag, PanelTop, Languages,
} from "lucide-react";

const navigation = [
  { label: "Tableau de bord V1", href: "/dashboard/v1", icon: LayoutDashboard, migrated: true, group: "Espace de travail" },
  { label: "Tableau de bord V2", href: "/dashboard/v2", icon: LayoutDashboard, migrated: true, group: "Espace de travail" },
  { label: "Tableau de bord V3", href: "/dashboard/v3", icon: LayoutDashboard, migrated: true, group: "Espace de travail" },
  { label: "Tableau de bord V4", href: "/dashboard/v4", icon: LayoutDashboard, migrated: true, group: "Espace de travail" },
  { label: "Calendrier", href: "/calendar", icon: CalendarDays, migrated: true, group: "Espace de travail" },
  { label: "Liste de tâches", href: "/todo", icon: ListChecks, migrated: true, group: "Espace de travail" },
  { label: "Messages", href: "/chat", icon: MessageCircle, migrated: true, group: "Espace de travail" },
  { label: "Boîte de réception", href: "/inbox", icon: Bell, migrated: true, group: "Espace de travail" },
  { label: "Factures", href: "/invoice", icon: FileText, migrated: true, group: "Espace de travail" },
  { label: "Finance", href: "/finance", icon: ChartNoAxesCombined, migrated: true, group: "Espace de travail" },
  { label: "Contacts", href: "/contacts", icon: Users, migrated: true, group: "Gestion" },
  { label: "Formulaires", href: "/forms/basic", icon: ClipboardList, migrated: true, group: "Gestion" },
  { label: "Validation des formulaires", href: "/forms/validation", icon: ClipboardList, migrated: true, group: "Gestion" },
  { label: "Masque de saisie", href: "/forms/input-mask", icon: ClipboardList, migrated: true, group: "Gestion" },
  { label: "Image cropper", href: "/forms/img-cropper", icon: Shapes, migrated: true, group: "Gestion" },
  { label: "Groupes de champs", href: "/forms/input-groups", icon: ListPlus, migrated: true, group: "Gestion" },
  { label: "Dispositions de formulaires", href: "/forms/layouts", icon: Grid2X2, migrated: true, group: "Gestion" },
  { label: "Saisie de tags", href: "/forms/tags", icon: Tag, migrated: true, group: "Gestion" },
  { label: "Assistant à étapes", href: "/forms/wizard", icon: ListChecks, migrated: true, group: "Gestion" },
  { label: "Icônes", href: "/icons", icon: Shapes, migrated: true, group: "Gestion" },
  { label: "Catalogue Iconsmind", href: "/icons/iconsmind", icon: Shapes, migrated: true, group: "Gestion" },
  { label: "Tables", href: "/tables", icon: TableProperties, migrated: true, group: "Gestion" },
  { label: "Styles de tableaux", href: "/tables/styles", icon: TableProperties, migrated: true, group: "Gestion" },
  { label: "Filtre de table", href: "/tables/filter", icon: TableProperties, migrated: true, group: "Gestion" },
  { label: "Table plein écran", href: "/tables/full", icon: Maximize2, migrated: true, group: "Gestion" },
  { label: "Liste de table", href: "/tables/list", icon: TableProperties, migrated: true, group: "Gestion" },
  { label: "Pagination de table", href: "/tables/paging", icon: TableProperties, migrated: true, group: "Gestion" },
  { label: "Boutons", href: "/uikits/buttons", icon: Square, migrated: true, group: "Gestion" },
  { label: "Buttons loading", href: "/uikits/buttons-loading", icon: Square, migrated: true, group: "Gestion" },
  { label: "Cartes", href: "/uikits/cards", icon: Grid2X2, migrated: true, group: "Gestion" },
  { label: "Cards metrics", href: "/uikits/cards-metrics", icon: ChartNoAxesCombined, migrated: true, group: "Gestion" },
  { label: "Cards widget", href: "/uikits/cards-widget", icon: LayoutDashboard, migrated: true, group: "Gestion" },
  { label: "Cards ecommerce", href: "/uikits/cards-ecommerce", icon: Grid2X2, migrated: true, group: "Gestion" },
  { label: "Badges", href: "/uikits/badges", icon: BadgeCheck, migrated: true, group: "Gestion" },
  { label: "Fenêtres modales", href: "/uikits/modals", icon: MessageSquareText, migrated: true, group: "Gestion" },
  { label: "Popover", href: "/uikits/popover", icon: MessageSquareText, migrated: true, group: "Gestion" },
  { label: "Rating", href: "/uikits/rating", icon: Star, migrated: true, group: "Gestion" },
  { label: "Loaders", href: "/uikits/loaders", icon: Sparkles, migrated: true, group: "Gestion" },
  { label: "Blank page", href: "/uikits/blank", icon: Square, migrated: true, group: "Gestion" },
  { label: "Board", href: "/uikits/board", icon: LayoutDashboard, migrated: true, group: "Gestion" },
  { label: "Arborescences", href: "/uikits/tree", icon: Shapes, migrated: true, group: "Gestion" },
  { label: "Alertes", href: "/uikits/alerts", icon: Bell, migrated: true, group: "Gestion" },
  { label: "Accordéons", href: "/uikits/accordions", icon: ChevronDown, migrated: true, group: "Gestion" },
  { label: "Bordures", href: "/uikits/borders", icon: Shapes, migrated: true, group: "Gestion" },
  { label: "Widgets", href: "/widgets/app", icon: LayoutDashboard, migrated: true, group: "Gestion" },
  { label: "Listes de widgets", href: "/widgets/list", icon: ListChecks, migrated: true, group: "Gestion" },
  { label: "Cartes de widgets", href: "/widgets/card", icon: Grid2X2, migrated: true, group: "Gestion" },
  { label: "Widgets météo", href: "/widgets/weather", icon: CloudSun, migrated: true, group: "Gestion" },
  { label: "Statistiques de widgets", href: "/widgets/statistics", icon: ChartNoAxesCombined, migrated: true, group: "Gestion" },
  { label: "Éditeur de texte", href: "/editor", icon: FileText, migrated: true, group: "Gestion" },
  { label: "Recherche", href: "/search", icon: Search, migrated: true, group: "Gestion" },
  { label: "Gestion des tâches", href: "/tasks/board", icon: ListChecks, migrated: true, group: "Gestion" },
  { label: "Liste des tâches", href: "/tasks/list", icon: ClipboardList, migrated: true, group: "Gestion" },
  { label: "Utilisateurs", href: "/pages/profile", icon: Users, migrated: true, group: "Gestion" },
  { label: "Rapports", href: "/charts/apex-line", icon: ChartNoAxesCombined, migrated: true, group: "Gestion" },
  { label: "Graphiques radar", href: "/charts/apex-radar", icon: ChartNoAxesCombined, migrated: true, group: "Gestion" },
  { label: "Graphiques en aires", href: "/charts/apex-area", icon: ChartNoAxesCombined, migrated: true, group: "Gestion" },
  { label: "Graphiques à barres", href: "/charts/apex-bar", icon: ChartNoAxesCombined, migrated: true, group: "Gestion" },
  { label: "Graphiques à bulles", href: "/charts/apex-bubble", icon: ChartNoAxesCombined, migrated: true, group: "Gestion" },
  { label: "Graphiques en chandeliers", href: "/charts/apex-candlestick", icon: ChartNoAxesCombined, migrated: true, group: "Gestion" },
  { label: "Graphiques en colonnes", href: "/charts/apex-column", icon: ChartNoAxesCombined, migrated: true, group: "Gestion" },
  { label: "Graphiques combinés", href: "/charts/apex-mix", icon: ChartNoAxesCombined, migrated: true, group: "Gestion" },
  { label: "Graphiques circulaires", href: "/charts/apex-pie-donut", icon: ChartNoAxesCombined, migrated: true, group: "Gestion" },
  { label: "Graphiques radiaux", href: "/charts/apex-radial-bar", icon: ChartNoAxesCombined, migrated: true, group: "Gestion" },
  { label: "Graphiques de dispersion", href: "/charts/apex-scatter", icon: ChartNoAxesCombined, migrated: true, group: "Gestion" },
  { label: "Mini-graphiques", href: "/charts/apex-sparkline", icon: ChartNoAxesCombined, migrated: true, group: "Gestion" },
  { label: "Graphiques Chart.js", href: "/charts/chartjs", icon: ChartNoAxesCombined, migrated: true, group: "Gestion" },
  { label: "Graphiques ECharts", href: "/charts/echarts", icon: ChartNoAxesCombined, migrated: true, group: "Gestion" },
  { label: "Graphiques Toast UI", href: "/charts/toast-ui", icon: ChartNoAxesCombined, migrated: true, group: "Gestion" },
  { label: "Catalogue produits", href: "/products", icon: ShoppingBag, migrated: true, group: "Applications" },
  { label: "Panier", href: "/cart", icon: ShoppingBag, migrated: true, group: "Applications" },
  { label: "Commande", href: "/checkout", icon: ShoppingBag, migrated: true, group: "Applications" },
  { label: "Typographie", href: "/uikits/typography", icon: Shapes, migrated: true, group: "Gestion" },
  { label: "Couleurs", href: "/uikits/colors", icon: Shapes, migrated: true, group: "Gestion" },
  { label: "Barres de progression", href: "/uikits/progress", icon: ChartNoAxesCombined, migrated: true, group: "Gestion" },
  { label: "Curseurs", href: "/uikits/sliders", icon: ListPlus, migrated: true, group: "Gestion" },
  { label: "Affichage", href: "/uikits/display", icon: Shapes, migrated: true, group: "Gestion" },
  { label: "Flex", href: "/uikits/flex", icon: Shapes, migrated: true, group: "Gestion" },
  { label: "Onglets", href: "/uikits/tabs", icon: Shapes, migrated: true, group: "Gestion" },
  { label: "Onglets Bootstrap", href: "/uikits/bootstrap-tabs", icon: Shapes, migrated: true, group: "Gestion" },
  { label: "Listes UI", href: "/uikits/lists", icon: ListPlus, migrated: true, group: "Gestion" },
  { label: "Pagination UI", href: "/uikits/pagination", icon: ListChecks, migrated: true, group: "Gestion" },
  { label: "Carrousel", href: "/uikits/carousel", icon: Grid2X2, migrated: true, group: "Gestion" },
  { label: "Toast Bootstrap", href: "/uikits/bootstrap-toast", icon: Bell, migrated: true, group: "Gestion" },
  { label: "Toastr", href: "/uikits/toastr", icon: Bell, migrated: true, group: "Gestion" },
  { label: "Menus déroulants", href: "/uikits/dropdowns", icon: ChevronDown, migrated: true, group: "Gestion" },
  { label: "Info-bulles", href: "/uikits/tooltips", icon: CircleHelp, migrated: true, group: "Gestion" },
  { label: "Sélection de fichiers", href: "/uikits/upload", icon: FileText, migrated: true, group: "Gestion" },
  { label: "Parcours guidé", href: "/uikits/tour", icon: CircleHelp, migrated: true, group: "Gestion" },
  { label: "FAQ", href: "/uikits/faq", icon: CircleHelp, migrated: true, group: "Gestion" },
  { label: "Grille tarifaire", href: "/uikits/pricing", icon: Tag, migrated: true, group: "Gestion" },
];

function NavSection({ title, items, pathname, onNavigate }) {
  return (
    <section className="mt-7" aria-label={title}>
      <p className="px-4 text-[10px] font-extrabold uppercase tracking-[0.16em] text-slate-400">{title}</p>
      <nav aria-label={title} className="mt-2 space-y-1">
        {items.map(({ label, href, icon: Icon, migrated }) => {
          const active = pathname === href || (href === "/dashboard/v1" && pathname === "/dashboard");
          const content = <><Icon size={18} strokeWidth={1.8} aria-hidden="true" /><span className="min-w-0 flex-1">{label}</span>{!migrated && <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-semibold text-slate-500">À migrer</span>}</>;
          return <div key={href}>
            {migrated ? <Link onClick={onNavigate} href={href} aria-current={active ? "page" : undefined} className={`flex items-center gap-3 rounded-lg px-4 py-2.5 text-sm transition-colors ${active ? "bg-[#f0ebf5] font-bold text-[#665c70]" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`}>{content}</Link> : <div title="Écran en cours de migration" className="flex cursor-not-allowed items-center gap-3 rounded-lg px-4 py-2.5 text-sm text-slate-400" aria-disabled="true">{content}</div>}
          </div>;
        })}
      </nav>
    </section>
  );
}

function PopoverPanel({ children, className = "" }) {
  return <div className={`absolute end-0 top-full z-50 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-3 shadow-xl ${className}`}>{children}</div>;
}

const compactSections = [
  { id: "dashboard", label: "Tableau de bord", icon: LayoutDashboard },
  { id: "uikits", label: "UI kits", icon: Shapes },
  { id: "apps", label: "Applications", icon: Grid2X2 },
  { id: "forms", label: "Formulaires", icon: ClipboardList },
  { id: "tables", label: "Tables de données", icon: TableProperties },
  { id: "pages", label: "Pages", icon: Users },
  { id: "icons", label: "Icônes", icon: Sparkles },
];

function getCompactSectionId(pathname) {
  if (pathname.startsWith("/dashboard")) return "dashboard";
  if (pathname.startsWith("/uikits")) return "uikits";
  if (pathname.startsWith("/forms")) return "forms";
  if (pathname.startsWith("/tables")) return "tables";
  if (pathname.startsWith("/pages")) return "pages";
  if (pathname.startsWith("/icons")) return "icons";
  return "apps";
}

function getCompactSectionForItem(item) {
  return getCompactSectionId(item.href);
}

function CompactNavigation({ pathname, selectedSection, mobileOpen, onSelectSection, onNavigate, onSearch, rtl }) {
  const activeSection = compactSections.find((section) => section.id === selectedSection) ?? compactSections[0];
  const items = navigation.filter((item) => getCompactSectionForItem(item) === activeSection.id);

  return (
    <aside id="primary-sidebar" className={`fixed inset-y-0 start-0 border-e z-50 flex w-[320px] border-slate-200 bg-white transition-transform duration-200 lg:translate-x-0 ${mobileOpen ? "translate-x-0" : rtl ? "translate-x-full" : "-translate-x-full"}`}>
      <nav aria-label="Navigation principale" className="flex w-[76px] shrink-0 flex-col items-center border-e border-slate-100 bg-slate-50 py-3">
        <Link href="/dashboard/v1" aria-label="LIBRARY, tableau de bord" onClick={onNavigate} className="mb-4 flex size-12 items-center justify-center rounded-lg bg-white">
          <Image src="/gull-assets/images/logo.png" alt="" width={36} height={36} className="max-h-9 max-w-9 object-contain" />
        </Link>
        <div className="flex w-full flex-col gap-1 px-2">
          {compactSections.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              aria-label={`Afficher les pages : ${label}`}
              aria-pressed={activeSection.id === id}
              title={label}
              onClick={() => onSelectSection(id)}
              className={`flex min-h-12 w-full items-center justify-center rounded-lg transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 ${activeSection.id === id ? "bg-[#665c70] text-white" : "text-slate-500 hover:bg-white hover:text-slate-900"}`}
            >
              <Icon size={20} aria-hidden="true" />
            </button>
          ))}
        </div>
      </nav>
      <div className="flex min-w-0 flex-1 flex-col overflow-y-auto px-3 pb-4 pt-5">
        <div className="flex items-center justify-between px-2">
          <h2 className="text-sm font-bold text-slate-800">{activeSection.label}</h2>
          <button type="button" onClick={onNavigate} aria-label="Fermer le menu" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600 lg:hidden">
            <X size={17} aria-hidden="true" />
          </button>
        </div>
        <button type="button" onClick={onSearch} aria-haspopup="dialog" className="mt-4 flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 text-start text-xs text-slate-500 hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600">
          <Search size={15} aria-hidden="true" />
          Rechercher une page
        </button>
        <nav aria-label={`Pages : ${activeSection.label}`} className="mt-4 space-y-1">
          {items.map(({ label, href, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-10 items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600 ${active ? "bg-[#f0ebf5] font-bold text-[#665c70]" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`}
              >
                <Icon size={17} strokeWidth={1.8} aria-hidden="true" />
                <span className="min-w-0">{label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto border-t border-slate-100 px-2 pt-4">
          <p className="text-xs font-bold text-slate-700">Migration Gull</p>
          <p className="mt-1 text-[11px] leading-4 text-slate-500">Les modules sont activés après leur migration et leur validation.</p>
        </div>
      </div>
    </aside>
  );
}

function HorizontalNavigation({ pathname, openMenu, onToggle, onNavigate, rtl }) {
  const activeSection = getCompactSectionId(pathname);
  const openSectionId = typeof openMenu === "string" && openMenu.startsWith("horizontal:") ? openMenu.slice("horizontal:".length) : null;
  const openSection = compactSections.find((section) => section.id === openSectionId);
  const openItems = openSection ? navigation.filter((item) => getCompactSectionForItem(item) === openSection.id) : [];
  return (
    <nav aria-label="Navigation horizontale" className="sticky top-[70px] z-20 border-b border-slate-200 bg-white shadow-sm">
      <div className="flex min-h-12 items-center gap-1 overflow-x-auto px-3 sm:px-6">
        {compactSections.map(({ id, label, icon: Icon }) => {
          const panelId = `horizontal-nav-${id}`;
          const isOpen = openMenu === `horizontal:${id}`;
          return (
            <div key={id} className="shrink-0 py-1">
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                aria-current={activeSection === id ? "true" : undefined}
                onClick={() => onToggle(`horizontal:${id}`)}
                className={`flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600 ${activeSection === id ? "bg-violet-50 text-violet-800" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`}
              >
                <Icon size={17} aria-hidden="true" />
                {label}
                <ChevronDown size={14} aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
      {openSection && (
        <div id={`horizontal-nav-${openSection.id}`} className="absolute start-3 top-full z-50 mt-1 max-h-[min(70vh,32rem)] w-[min(24rem,calc(100vw-1.5rem))] overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
          <h2 className="px-3 py-2 text-xs font-bold uppercase tracking-wide text-slate-400">{openSection.label}</h2>
          <div className="grid gap-1 sm:grid-cols-2">
            {openItems.map(({ label: itemLabel, href, icon: ItemIcon }) => (
              <Link key={href} href={href} onClick={onNavigate} aria-current={pathname === href ? "page" : undefined} className={`flex min-h-10 items-center gap-2 rounded-lg px-3 py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600 ${pathname === href ? "bg-violet-50 font-semibold text-violet-800" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`}>
                <ItemIcon size={16} aria-hidden="true" />
                <span>{itemLabel}</span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </nav>
  );
}

export function AppShell({ children, user }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarMode, setSidebarMode] = useState("large");
  const [selectedCompactSection, setSelectedCompactSection] = useState(() => getCompactSectionId(pathname));
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [openMenu, setOpenMenu] = useState(null);
  const searchRef = useRef(null);
  const searchDialogRef = useRef(null);
  const searchOpenerRef = useRef(null);
  const filteredNavigation = useMemo(() => navigation.filter((item) => item.label.toLowerCase().includes(query.trim().toLowerCase())), [query]);
  const compactSectionFromPath = getCompactSectionId(pathname);
  useEffect(() => {
    setSelectedCompactSection(compactSectionFromPath);
  }, [compactSectionFromPath]);
  const openSearch = () => {
    searchOpenerRef.current = mobileOpen
      ? document.querySelector('button[aria-label="Ouvrir le menu"]')
      : document.activeElement;
    setSearchOpen(true);
    setMobileOpen(false);
    setOpenMenu(null);
  };

  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (!searchOpen) {
          searchOpenerRef.current = mobileOpen
            ? document.querySelector('button[aria-label="Ouvrir le menu"]')
            : document.activeElement;
          setSearchOpen(true);
          setMobileOpen(false);
          setOpenMenu(null);
        }
      }
      if (event.key === "Escape") {
        setSearchOpen(false);
        setMobileOpen(false);
        setOpenMenu(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen, searchOpen]);

  useEffect(() => {
    if (!searchOpen) {
      if (searchOpenerRef.current?.isConnected) searchOpenerRef.current.focus();
      searchOpenerRef.current = null;
      return;
    }

    searchRef.current?.focus();
    const dialog = searchDialogRef.current;
    const trapTabFocus = (event) => {
      if (event.key !== "Tab" || !dialog) return;
      const focusable = [...dialog.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )].filter((element) => element.getClientRects().length > 0);
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    };
    dialog?.addEventListener("keydown", trapTabFocus);
    return () => dialog?.removeEventListener("keydown", trapTabFocus);
  }, [searchOpen]);

  const toggleMenu = (menu) => setOpenMenu((current) => current === menu ? null : menu);
  const closeAll = () => { setOpenMenu(null); setSearchOpen(false); setMobileOpen(false); };
  const toggleSidebarMode = () => {
    setSidebarMode((mode) => mode === "large" ? "compact" : "large");
    setMobileOpen(false);
  };

  const [rtl, setRtl] = useState(false);

  return <div dir={rtl ? "rtl" : "ltr"} data-layout-direction={rtl ? "rtl" : "ltr"} className="min-h-screen bg-[#f8f9fa] text-slate-800">
    {mobileOpen && <button aria-label="Fermer le menu" onClick={() => setMobileOpen(false)} className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden" />}
    {sidebarMode === "compact" ? (
      <CompactNavigation
        pathname={pathname}
        selectedSection={selectedCompactSection}
        mobileOpen={mobileOpen}
        onSelectSection={setSelectedCompactSection}
        onNavigate={closeAll}
        onSearch={openSearch}
        rtl={rtl}
      />
    ) : <aside id="primary-sidebar" className={`fixed inset-y-0 start-0 border-e z-50 flex w-[260px] flex-col border-slate-200 bg-white px-4 pb-5 pt-6 transition-transform duration-200 lg:translate-x-0 ${mobileOpen ? "translate-x-0" : rtl ? "translate-x-full" : "-translate-x-full"}`}>
      <div className="flex items-center justify-between px-2">
        <Link href="/dashboard/v1" className="flex items-center gap-3" onClick={closeAll} aria-label="LIBRARY, tableau de bord">
          <span className="flex size-10 items-center justify-center rounded-lg bg-white"><Image src="/gull-assets/images/logo.png" alt="" width={36} height={36} className="max-h-9 max-w-9 object-contain" /></span>
          <span><strong className="block text-[17px] leading-5 tracking-tight">LIBRARY</strong><span className="text-[10px] font-semibold uppercase tracking-[0.13em] text-slate-400">Gull HTML</span></span>
        </Link>
        <button onClick={() => setMobileOpen(false)} aria-label="Fermer le menu" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"><X size={18}/></button>
      </div>
      <div data-sidebar-scroll-area className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <button type="button" onClick={openSearch} aria-haspopup="dialog" aria-expanded={searchOpen} aria-controls="global-search-dialog" className="mt-8 flex w-full items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-start text-xs text-slate-500 hover:border-slate-300 hover:bg-white" aria-label="Rechercher dans la navigation">
          <Search size={15}/><span className="flex-1">Rechercher…</span><kbd className="flex items-center gap-0.5 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px]"><Command size={10}/> K</kbd>
        </button>
        {compactSections.map(({ id, label }) => (
          <NavSection key={id} title={label} items={navigation.filter((item) => getCompactSectionForItem(item) === id)} pathname={pathname} onNavigate={closeAll}/>
        ))}
      </div>
      <div className="mt-auto rounded-xl bg-[#f5f1f8] p-4">
        <div className="flex items-center gap-2 text-[#47404f]"><LifeBuoy size={17}/><span className="text-sm font-bold">Migration Gull</span></div>
        <p className="mt-2 text-xs leading-5 text-[#47404f]/70">Les modules sont activés au fur et à mesure de leur migration et de leur validation.</p>
        <Link href="/" onClick={closeAll} className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#665c70]">État du projet <CircleHelp size={13}/></Link>
      </div>
    </aside>}

    <div className={`min-w-0 ${sidebarMode === "horizontal" ? "" : rtl ? sidebarMode === "compact" ? "lg:pe-[320px]" : "lg:pe-[260px]" : sidebarMode === "compact" ? "lg:ps-[320px]" : "lg:ps-[260px]"}`}>
      <header className="sticky top-0 z-30 flex h-[70px] items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-7">
        <div className="flex min-w-0 items-center gap-3">
          {sidebarMode !== "horizontal" && <button onClick={() => setMobileOpen(true)} aria-controls="primary-sidebar" aria-expanded={mobileOpen} aria-label="Ouvrir le menu" className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"><Menu size={20}/></button>}
          <div className="min-w-0"><p className="truncate text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">Gull · Administration</p><p className="truncate text-sm font-bold">{navigation.find((item) => item.href === pathname)?.label ?? "Espace de travail"}</p></div>
        </div>
        <div className="flex items-center gap-1 sm:gap-3">
          <button type="button" onClick={() => { setSidebarMode((mode) => mode === "horizontal" ? "large" : "horizontal"); setMobileOpen(false); setOpenMenu(null); }} aria-pressed={sidebarMode === "horizontal"} aria-label={sidebarMode === "horizontal" ? "Revenir à la navigation latérale" : "Activer la navigation horizontale"} title={sidebarMode === "horizontal" ? "Revenir à la navigation latérale" : "Activer la navigation horizontale"} className="rounded-full p-2 text-slate-500 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600"><PanelTop size={18}/></button>
          <button type="button" onClick={toggleSidebarMode} aria-pressed={sidebarMode === "compact"} aria-label={sidebarMode === "large" ? "Activer la navigation compacte" : "Activer la navigation classique"} title={sidebarMode === "large" ? "Activer la navigation compacte" : "Activer la navigation classique"} className="rounded-full p-2 text-slate-500 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600"><Menu size={18}/></button>
          <button type="button" onClick={() => { setRtl((value) => !value); setMobileOpen(false); setOpenMenu(null); }} aria-pressed={rtl} aria-label={rtl ? "Passer en direction gauche à droite" : "Passer en direction droite à gauche"} title={rtl ? "Direction gauche à droite" : "Direction droite à gauche"} className="rounded-full p-2 text-slate-500 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600"><Languages size={18}/></button>
          <button onClick={openSearch} aria-haspopup="dialog" aria-expanded={searchOpen} aria-controls="global-search-dialog" aria-label="Ouvrir la recherche" className="rounded-full p-2 text-slate-500 hover:bg-slate-100"><Search size={18}/></button>
          <button onClick={async () => { try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen(); else await document.exitFullscreen(); } catch { /* Fullscreen may be unavailable in embedded browsers. */ } }} aria-label="Basculer en plein écran" className="hidden rounded-full p-2 text-slate-500 hover:bg-slate-100 md:inline-flex"><Maximize2 size={17}/></button>
          <div className="relative">
            <button onClick={() => toggleMenu("apps")} aria-label="Ouvrir le menu des applications" aria-expanded={openMenu === "apps"} className="rounded-full p-2 text-slate-500 hover:bg-slate-100"><Grid2X2 size={18}/></button>
            {openMenu === "apps" && <PopoverPanel><p className="px-2 pb-2 text-xs font-bold uppercase tracking-wide text-slate-400">Raccourcis</p><div className="grid grid-cols-2 gap-2">{[{ label: "Dashboard", icon: LayoutDashboard, href: "/dashboard/v1" }, { label: "Calendrier", icon: CalendarDays }, { label: "Messages", icon: MessageCircle, href: "/chat" }, { label: "Boîte de réception", icon: Bell, href: "/inbox" }, { label: "Rapports", icon: ChartNoAxesCombined, href: "/charts/apex-line" }].map(({label, icon: Icon, href}) => href ? <Link key={label} href={href} onClick={closeAll} className="flex flex-col items-center gap-2 rounded-lg p-3 text-xs text-slate-600 hover:bg-violet-50"><Icon size={20}/>{label}</Link> : <div key={label} className="flex cursor-not-allowed flex-col items-center gap-2 rounded-lg p-3 text-xs text-slate-400" aria-disabled="true" title="À migrer"><Icon size={20}/>{label}<span className="text-[9px]">À migrer</span></div>)}</div></PopoverPanel>}
          </div>
          <div className="relative">
            <button onClick={() => toggleMenu("notifications")} aria-label="Notifications" aria-expanded={openMenu === "notifications"} className="relative rounded-full p-2 text-slate-500 hover:bg-slate-100"><Bell size={18}/><span className="absolute end-1.5 top-1.5 size-1.5 rounded-full bg-violet-500"/></button>
            {openMenu === "notifications" && <PopoverPanel><div className="flex items-center justify-between px-2 pb-2"><p className="text-sm font-bold text-slate-800">Notifications</p><span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-500">Non connecté</span></div><div className="rounded-lg bg-slate-50 px-3 py-5 text-center"><Bell className="mx-auto text-slate-300" size={22}/><p className="mt-2 text-sm font-semibold text-slate-600">Aucune notification disponible</p><p className="mt-1 text-xs leading-5 text-slate-400">Les notifications seront affichées quand leur source sera intégrée.</p></div></PopoverPanel>}
          </div>
          <span className="hidden h-7 w-px bg-slate-200 sm:block"/>
          <div className="relative">
            <button onClick={() => toggleMenu("account")} aria-label="Menu du compte" aria-expanded={openMenu === "account"} className="flex items-center gap-2 rounded-lg p-1.5 text-start hover:bg-slate-50"><span className="flex size-8 items-center justify-center rounded-full bg-violet-100 text-xs font-extrabold text-[#665c70]">{user.name.slice(0, 1).toUpperCase()}</span><span className="hidden sm:block"><span className="block text-xs font-bold">{user.name}</span><span className="block text-[10px] text-slate-400">{user.role}</span></span><ChevronDown size={14} className="hidden text-slate-400 sm:block"/></button>
            {openMenu === "account" && <PopoverPanel className="w-60"><div className="border-b border-slate-100 px-2 pb-3"><p className="text-sm font-bold">{user.name}</p><p className="mt-1 text-xs text-slate-500">{user.email}</p></div><div className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm text-slate-400" aria-disabled="true"><Settings size={16}/> Paramètres <span className="ms-auto text-[10px]">À migrer</span></div><form action="/api/auth/logout" method="post" className="mt-2 border-t border-slate-100 pt-2"><button type="submit" className="w-full rounded-lg px-2 py-2 text-start text-sm font-medium text-rose-700 hover:bg-rose-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700">Se déconnecter</button></form></PopoverPanel>}
          </div>
        </div>
      </header>
      {sidebarMode === "horizontal" && <HorizontalNavigation pathname={pathname} openMenu={openMenu} onToggle={toggleMenu} onNavigate={closeAll} rtl={rtl} />}
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[1600px] p-4 sm:p-6 lg:p-8">{children}</main>
    </div>

    {searchOpen && <div className="fixed inset-0 z-[100] flex items-start justify-center bg-slate-950/40 px-4 pt-[12vh]" onMouseDown={(event) => { if (event.target === event.currentTarget) setSearchOpen(false); }}>
      <section id="global-search-dialog" ref={searchDialogRef} role="dialog" aria-modal="true" aria-labelledby="global-search-title" className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <h2 id="global-search-title" className="sr-only">Recherche dans LIBRARY</h2>
        <div className="flex items-center gap-3 border-b border-slate-100 px-4"><Search size={19} className="shrink-0 text-slate-400"/><input ref={searchRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher une page…" className="h-14 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400" aria-label="Rechercher une page"/><button onClick={() => { setSearchOpen(false); setQuery(""); }} aria-label="Fermer la recherche" className="rounded-md border border-slate-200 px-2 py-1 text-xs text-slate-500 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700">Échap</button></div>
        <div className="max-h-[55vh] overflow-y-auto p-2"><p className="px-3 py-2 text-[10px] font-extrabold uppercase tracking-[0.15em] text-slate-400">Pages</p>{filteredNavigation.length ? filteredNavigation.map(({label, href, icon: Icon, migrated}) => migrated ? <Link key={href} href={href} onClick={() => { searchOpenerRef.current = document.getElementById("main-content"); setSearchOpen(false); setQuery(""); }} className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-slate-700 hover:bg-violet-50 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-violet-700"><Icon size={17} className="text-slate-400"/><span className="flex-1">{label}</span><span className="text-[10px] text-slate-400">Ouvrir ↵</span></Link> : <div key={href} className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-slate-400" aria-disabled="true"><Icon size={17}/><span className="flex-1">{label}</span><span className="text-[10px]">À migrer</span></div>) : <p className="px-3 py-8 text-center text-sm text-slate-500">Aucune page trouvée.</p>}</div>
        <div className="border-t border-slate-100 px-4 py-3 text-[11px] text-slate-400">Astuce : utilisez Ctrl+K ou ⌘K pour ouvrir la recherche.</div>
      </section>
    </div>}
  </div>;
}
