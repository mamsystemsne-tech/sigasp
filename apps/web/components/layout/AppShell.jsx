"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeftRight,
  Activity,
  Boxes,
  Building2,
  Check,
  ChevronDown,
  Cloud,
  CircleHelp,
  Command,
  FileText,
  GitBranch,
  Grid2X2,
  Landmark,
  KeyRound,
  Languages,
  Maximize2,
  Menu,
  PanelLeft,
  PanelLeftClose,
  PanelTop,
  PackageCheck,
  ReceiptText,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { describeApiError } from "../../lib/api-errors.js";
import { useAuth } from "../auth/AuthProvider.jsx";
import { SessionFrame } from "../auth/SessionFrame.jsx";
import { AlertMessage } from "../ui/AlertMessage.jsx";
import { Button } from "../ui/button.jsx";

const navigation = [
  {
    href: "#suppliers",
    label: "Fournisseurs",
    group: "Procurement",
    icon: Building2,
    permission: "procurement:read",
  },
  {
    href: "#purchase-requests",
    label: "Demandes d’achat",
    group: "Procurement",
    icon: FileText,
    permission: "procurement:read",
  },
  {
    href: "#orders",
    label: "Réceptions de commandes",
    group: "Procurement",
    icon: PackageCheck,
    permission: "procurement:orders:read",
  },
  {
    href: "#supplier-invoices",
    label: "Factures fournisseurs",
    group: "Procurement",
    icon: ReceiptText,
    permission: "procurement:invoices:read",
  },
  {
    href: "#stock",
    label: "État du stock",
    group: "Stock",
    icon: Boxes,
    permission: "stock:read",
  },
  {
    href: "#transfers",
    label: "Transferts",
    group: "Transferts",
    icon: ArrowLeftRight,
    permission: "transfers:read",
  },
  {
    href: "#workflow",
    label: "Workflow",
    group: "Workflow",
    icon: GitBranch,
    permission: "workflow:read",
  },
  {
    href: "#lots",
    label: "Lots",
    group: "Lots",
    icon: Boxes,
    permission: "lots:read",
  },
  {
    href: "#finance",
    label: "Finance",
    group: "Finance",
    icon: Landmark,
    permission: "finance:accounts:read",
  },
  {
    href: "#offline",
    label: "Synchronisation hors ligne",
    group: "Offline",
    icon: Cloud,
    permission: "offline:sync",
  },
  {
    href: "#mfa-policy",
    label: "Politique MFA",
    group: "Sécurité",
    icon: ShieldCheck,
    permission: "auth:mfa:manage",
  },
  {
    href: "#mfa-recovery-requests",
    label: "Récupérations MFA",
    group: "Sécurité",
    icon: ShieldCheck,
    permission: "users:mfa:recover",
  },
  {
    href: "#user-directory",
    label: "Répertoire utilisateurs",
    group: "Sécurité",
    icon: ShieldCheck,
    permission: "users:read",
  },
  {
    href: "#user-provisioning",
    label: "Créer un utilisateur",
    group: "Sécurité",
    icon: ShieldCheck,
    permission: "users:create",
  },
  {
    href: "#my-access",
    label: "Mon accès",
    group: "Sécurité",
    icon: ShieldCheck,
    permission: "auth:read",
  },
  {
    href: "#service-health",
    label: "État des services",
    group: "Plateforme",
    icon: Activity,
  },
  {
    href: "#api-keys",
    label: "Clés API",
    group: "Sécurité",
    icon: KeyRound,
    permission: "api-keys:manage",
  },
];

const workspace = {
  label: "Opérations",
  icon: PackageCheck,
  description: "Fournisseurs, demandes, offres, commandes, factures, stock, transferts, Workflow, lots, Finance, synchronisation hors ligne, sécurité Auth et profil d’accès",
};

function getInitials(user) {
  const words = (user?.displayName || user?.email || "SIGASP")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  return words.slice(0, 2).map((word) => word[0].toUpperCase()).join("");
}

function NavLink({ item, activeHref, onNavigate, compact = false }) {
  const Icon = item.icon;
  const active = item.href === activeHref;
  return (
    <a
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      title={compact ? item.label : undefined}
      className={`gull-nav-link${active ? " is-active" : ""}${compact ? " is-compact" : ""}`}
    >
      <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
      {!compact && <span>{item.label}</span>}
      {active && compact && <span className="gull-sr-only">{item.label}</span>}
    </a>
  );
}

function Popover({ children, className = "" }) {
  return <div className={`gull-popover ${className}`}>{children}</div>;
}

export function AppShell({ children }) {
  const { user, mfaEnrollmentRequired, signOut } = useAuth();
  const [logoutError, setLogoutError] = useState(null);
  const [utilityError, setUtilityError] = useState("");
  const [sidebarMode, setSidebarMode] = useState("large");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [rtl, setRtl] = useState(false);
  const [activeHref, setActiveHref] = useState("#orders");
  const [openMenu, setOpenMenu] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const menuTriggerRef = useRef(null);
  const popoverTriggerRef = useRef(null);
  const drawerCloseRef = useRef(null);
  const searchInputRef = useRef(null);
  const searchDialogRef = useRef(null);
  const searchOpenerRef = useRef(null);
  const wasMobileOpen = useRef(false);
  const popoverRef = useRef(null);

  const availableNavigation = useMemo(() => (
    navigation.filter((item) => (
      !item.permission
      || (Array.isArray(user?.permissions) && user.permissions.includes(item.permission))
    ))
  ), [user]);

  const filteredNavigation = useMemo(() => (
    availableNavigation.filter((item) => item.label.toLowerCase().includes(query.trim().toLowerCase()))
  ), [availableNavigation, query]);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 900px)");
    const updateViewport = () => {
      setIsMobile(mediaQuery.matches);
      if (!mediaQuery.matches) setMobileOpen(false);
    };

    updateViewport();
    mediaQuery.addEventListener("change", updateViewport);
    return () => mediaQuery.removeEventListener("change", updateViewport);
  }, []);

  useEffect(() => {
    const updateHash = () => {
      const current = window.location.hash ? `#${window.location.hash.slice(1)}` : "";
      const fallback = availableNavigation[0]?.href || "#orders";
      const target = availableNavigation.some((item) => item.href === current)
        ? current
        : fallback;
      setActiveHref(target);
      const currentIsUnavailableNavigation = navigation.some((item) => item.href === current)
        && !availableNavigation.some((item) => item.href === current);
      if ((!current && fallback !== "#orders") || currentIsUnavailableNavigation) {
        window.location.hash = target;
      }
    };
    window.addEventListener("hashchange", updateHash);
    updateHash();
    return () => window.removeEventListener("hashchange", updateHash);
  }, [availableNavigation]);

  useEffect(() => {
    if (!isMobile || !mobileOpen || sidebarMode === "horizontal") return undefined;

    const drawer = document.getElementById("primary-sidebar");
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
        return;
      }
      if (event.key !== "Tab") return;

      const focusable = [...drawer.querySelectorAll(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )].filter((element) => element.getClientRects().length > 0);
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || !drawer.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !drawer.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    };

    drawerCloseRef.current?.focus();
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isMobile, mobileOpen, sidebarMode]);

  useEffect(() => {
    if (!isMobile) {
      wasMobileOpen.current = false;
      return;
    }

    if (mobileOpen) {
      wasMobileOpen.current = true;
    } else if (wasMobileOpen.current) {
      menuTriggerRef.current?.focus();
      wasMobileOpen.current = false;
    }
  }, [isMobile, mobileOpen]);

  useEffect(() => {
    if (!searchOpen) return undefined;

    searchInputRef.current?.focus();
    const dialog = searchDialogRef.current;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setSearchOpen(false);
        setQuery("");
        return;
      }
      if (event.key !== "Tab" || !dialog) return;

      const focusable = [...dialog.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled])',
      )].filter((element) => element.getClientRects().length > 0);
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [searchOpen]);

  useEffect(() => {
    if (!searchOpen && searchOpenerRef.current?.isConnected) {
      searchOpenerRef.current.focus();
      searchOpenerRef.current = null;
    }
  }, [searchOpen]);

  useEffect(() => {
    if (!openMenu) return undefined;
    const handlePointerDown = (event) => {
      if (!popoverRef.current?.contains(event.target)) {
        popoverTriggerRef.current = null;
        setOpenMenu("");
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        const trigger = popoverTriggerRef.current;
        popoverTriggerRef.current = null;
        setOpenMenu("");
        if (trigger?.isConnected) trigger.focus();
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openMenu]);

  useEffect(() => {
    const handleShellShortcuts = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (!searchOpen) openSearch();
      }
      if (event.key === "Escape") {
        setOpenMenu("");
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", handleShellShortcuts);
    return () => window.removeEventListener("keydown", handleShellShortcuts);
  }, [searchOpen]);

  useEffect(() => {
    if (sidebarMode !== "horizontal") setMobileOpen(false);
  }, [sidebarMode]);

  function openSearch() {
    searchOpenerRef.current = document.activeElement;
    setOpenMenu("");
    setMobileOpen(false);
    setSearchOpen(true);
  }

  function closeSearch() {
    setSearchOpen(false);
    setQuery("");
  }

  function closeNavigation() {
    setMobileOpen(false);
    popoverTriggerRef.current = null;
    setOpenMenu("");
  }

  function togglePopover(menu, event) {
    const nextMenu = openMenu === menu ? "" : menu;
    popoverTriggerRef.current = nextMenu ? event.currentTarget : null;
    setOpenMenu(nextMenu);
  }

  async function handleSignOut() {
    const error = await signOut();
    setLogoutError(error ? describeApiError(error) : null);
    closeNavigation();
  }

  async function toggleFullscreen() {
    setUtilityError("");
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      setUtilityError("Le mode plein écran n’est pas disponible dans ce navigateur.");
    }
  }

  const isSidebar = sidebarMode !== "horizontal";
  const sidebarVisible = isSidebar && (!isMobile || mobileOpen);
  const appClass = [
    "gull-shell",
    `gull-shell--${sidebarMode}`,
    rtl ? "gull-shell--rtl" : "",
  ].filter(Boolean).join(" ");
  const navigationLinks = availableNavigation.map((item) => (
    <NavLink
      key={item.href}
      item={item}
      activeHref={activeHref}
      onNavigate={closeNavigation}
    />
  ));
  const activePage = availableNavigation.find((item) => item.href === activeHref)
    || availableNavigation[0];

  if (!user || mfaEnrollmentRequired) {
    return (
      <div className="gull-public-shell">
        <a className="skip-link" href="#main-content">Aller au contenu</a>
        <header className="gull-public-header">
          <a href="/" aria-label="SIGASP, accueil">
            <img src="/gull-assets/images/logo.png" alt="" width={38} height={38} />
            <span>
              <strong>SIGASP</strong>
              <small>Approvisionnements</small>
            </span>
          </a>
          <span>Accès sécurisé</span>
        </header>
        <main id="main-content" className="gull-public-content">
          <SessionFrame>{children}</SessionFrame>
        </main>
        <footer className="gull-public-footer">SIGASP · Espace opérationnel</footer>
      </div>
    );
  }

  return (
    <div className={appClass} dir={rtl ? "rtl" : "ltr"} data-layout-direction={rtl ? "rtl" : "ltr"}>
      <a className="skip-link" href="#main-content">Aller au contenu</a>

      {sidebarVisible && mobileOpen && (
        <button
          className="gull-mobile-backdrop"
          type="button"
          tabIndex={-1}
          aria-label="Fermer le menu"
          onClick={closeNavigation}
        />
      )}

      {isSidebar && (
        <aside
          id="primary-sidebar"
          className="gull-sidebar"
          aria-label="Navigation SIGASP"
          aria-hidden={isMobile && !mobileOpen ? "true" : undefined}
          aria-modal={isMobile && mobileOpen ? "true" : undefined}
          role={isMobile && mobileOpen ? "dialog" : undefined}
          aria-labelledby={isMobile && mobileOpen ? "sidebar-title" : undefined}
          data-mobile-open={mobileOpen}
          inert={isMobile && !mobileOpen}
        >
          <div className="gull-sidebar-brand">
            <a href="#main-content" aria-label="SIGASP, accueil" onClick={closeNavigation}>
              <img src="/gull-assets/images/logo.png" alt="" width={38} height={38} />
              <span>
                <strong id="sidebar-title">SIGASP</strong>
                <small>Approvisionnements</small>
              </span>
            </a>
            <button
              ref={drawerCloseRef}
              className="gull-icon-button gull-sidebar-close"
              type="button"
              aria-label="Fermer le menu"
              onClick={closeNavigation}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <div className="gull-sidebar-scroll">
            <button
              className="gull-search-trigger"
              type="button"
              aria-haspopup="dialog"
              aria-expanded={searchOpen}
              aria-controls="global-search-dialog"
              onClick={openSearch}
            >
              <Search size={16} aria-hidden="true" />
              <span>Rechercher…</span>
              <kbd><Command size={11} aria-hidden="true" /> K</kbd>
            </button>

            {sidebarMode === "compact" ? (
              <div className="gull-compact-navigation">
                <nav aria-label="Domaines">
                  <button
                    className="gull-compact-section"
                    type="button"
                    aria-label="Afficher les pages : Opérations"
                    aria-pressed="true"
                    title="Opérations"
                  >
                    <PackageCheck size={20} aria-hidden="true" />
                  </button>
                </nav>
                <div className="gull-compact-pages">
                  <p className="gull-nav-heading">Opérations</p>
                  <nav aria-label="Pages : Opérations">{navigationLinks}</nav>
                </div>
              </div>
            ) : (
              <section className="gull-nav-section" aria-label="Espace de travail">
                <p className="gull-nav-heading">Espace de travail</p>
                <nav aria-label="Espace de travail">{navigationLinks}</nav>
              </section>
            )}
          </div>

          <div className="gull-sidebar-footer">
            <div className="gull-footer-icon"><CircleHelp size={17} aria-hidden="true" /></div>
            <div>
              <strong>Plateforme SIGASP</strong>
              <p>Les modules et actions dépendent des contrats actifs et de vos permissions.</p>
            </div>
          </div>
        </aside>
      )}

      <div className="gull-main">
        <header className="gull-topbar">
          <div className="gull-topbar-start">
            {isSidebar && (
              <button
                ref={menuTriggerRef}
                className="gull-icon-button gull-mobile-menu-button"
                type="button"
                aria-controls="primary-sidebar"
                aria-expanded={mobileOpen}
                aria-label={mobileOpen ? "Fermer la navigation" : "Ouvrir la navigation"}
                onClick={() => setMobileOpen((open) => !open)}
              >
                <Menu size={20} aria-hidden="true" />
              </button>
            )}
            <div className="gull-page-context">
              <p>SIGASP · {activePage?.group || "Approvisionnements"}</p>
              <p className="gull-page-title">{activePage?.label || "Espace métier"}</p>
            </div>
          </div>

          <div className="gull-topbar-actions" ref={popoverRef}>
            <button
              className="gull-icon-button gull-layout-button"
              type="button"
              aria-label={sidebarMode === "horizontal"
                ? "Revenir à la navigation latérale"
                : "Activer la navigation horizontale"}
              aria-pressed={sidebarMode === "horizontal"}
              title={sidebarMode === "horizontal"
                ? "Navigation latérale"
                : "Navigation horizontale"}
              onClick={() => setSidebarMode((mode) => (
                mode === "horizontal" ? "large" : "horizontal"
              ))}
            >
              <PanelTop size={18} aria-hidden="true" />
            </button>
            <button
              className="gull-icon-button gull-layout-button"
              type="button"
              aria-label={sidebarMode === "compact"
                ? "Revenir à la navigation classique"
                : "Activer la navigation compacte"}
              aria-pressed={sidebarMode === "compact"}
              title={sidebarMode === "compact"
                ? "Navigation classique"
                : "Navigation compacte"}
              onClick={() => setSidebarMode((mode) => (
                mode === "compact" ? "large" : "compact"
              ))}
            >
              {sidebarMode === "compact"
                ? <PanelLeft size={18} aria-hidden="true" />
                : <PanelLeftClose size={18} aria-hidden="true" />}
            </button>
            <button
              className="gull-icon-button gull-direction-button"
              type="button"
              aria-label={rtl ? "Passer en direction gauche à droite" : "Passer en direction droite à gauche"}
              aria-pressed={rtl}
              title={rtl ? "Direction gauche à droite" : "Direction droite à gauche"}
              onClick={() => setRtl((direction) => !direction)}
            >
              <Languages size={18} aria-hidden="true" />
            </button>
            <button
              className="gull-icon-button gull-search-button"
              type="button"
              aria-label="Ouvrir la recherche"
              aria-haspopup="dialog"
              aria-expanded={searchOpen}
              onClick={openSearch}
            >
              <Search size={18} aria-hidden="true" />
            </button>
            <button
              className="gull-icon-button gull-fullscreen-button"
              type="button"
              aria-label="Basculer en plein écran"
              onClick={toggleFullscreen}
            >
              <Maximize2 size={17} aria-hidden="true" />
            </button>
            <div className="gull-popover-anchor gull-app-switcher-anchor">
              <button
                className="gull-icon-button"
                type="button"
                aria-label="Ouvrir le menu des applications"
                aria-expanded={openMenu === "apps"}
                onClick={(event) => togglePopover("apps", event)}
              >
                <Grid2X2 size={18} aria-hidden="true" />
              </button>
              {openMenu === "apps" && (
                <Popover className="gull-apps-popover">
                  <p className="gull-popover-heading">Applications</p>
                  <a
                    href={availableNavigation[0]?.href || "#orders"}
                    onClick={closeNavigation}
                    className="gull-app-shortcut"
                  >
                    <span><PackageCheck size={20} aria-hidden="true" /></span>
                    <strong>{workspace.label}</strong>
                    <small>{workspace.description}</small>
                  </a>
                </Popover>
              )}
            </div>
            <span className="gull-toolbar-divider" aria-hidden="true" />
            <div className="gull-popover-anchor gull-account-anchor">
              <button
                className="gull-account-button"
                type="button"
                aria-label="Menu du compte"
                aria-expanded={openMenu === "account"}
                onClick={(event) => togglePopover("account", event)}
              >
                <span className="gull-avatar" aria-hidden="true">{getInitials(user)}</span>
                <span className="gull-account-copy">
                  <strong>{user?.displayName || "Visiteur"}</strong>
                  <small>{user?.roles?.join(", ") || "Connexion requise"}</small>
                </span>
                <ChevronDown size={14} aria-hidden="true" />
              </button>
              {openMenu === "account" && (
                <Popover className="gull-account-popover">
                  <div className="gull-account-summary">
                    <strong>{user?.displayName || "Visiteur"}</strong>
                    <span>{user?.email || "Aucune session active"}</span>
                  </div>
                  {user && (
                    <Button
                      className="gull-signout-button"
                      variant="quiet"
                      onClick={handleSignOut}
                    >
                      Se déconnecter
                    </Button>
                  )}
                </Popover>
              )}
            </div>
          </div>
        </header>

        {sidebarMode === "horizontal" && (
          <nav className="gull-horizontal-navigation" aria-label="Navigation principale">
            <span className="gull-horizontal-group">{workspace.label}</span>
            {navigationLinks}
          </nav>
        )}

        <main id="main-content" className="gull-content" tabIndex="-1">
          {logoutError && (
            <AlertMessage title="Session locale fermée">
              La révocation côté serveur n’a pas pu être confirmée : {logoutError.message}
            </AlertMessage>
          )}
          {utilityError && <AlertMessage title="Option indisponible">{utilityError}</AlertMessage>}
          {children}
        </main>
      </div>

      {searchOpen && (
        <div
          className="gull-search-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeSearch();
          }}
        >
          <section
            id="global-search-dialog"
            ref={searchDialogRef}
            className="gull-search-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="global-search-title"
          >
            <h2 id="global-search-title" className="gull-sr-only">Recherche dans SIGASP</h2>
            <div className="gull-search-field">
              <Search size={19} aria-hidden="true" />
              <input
                ref={searchInputRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Rechercher une page…"
                aria-label="Rechercher une page"
              />
              <button type="button" onClick={closeSearch} aria-label="Fermer la recherche">
                <X size={17} aria-hidden="true" />
              </button>
            </div>
            <p className="gull-search-label">Pages disponibles</p>
            <div className="gull-search-results">
              {filteredNavigation.length ? filteredNavigation.map((item) => {
                const Icon = item.icon;
                return (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => {
                      setActiveHref(item.href);
                      closeSearch();
                    }}
                  >
                    <Icon size={17} aria-hidden="true" />
                    <span>{item.label}</span>
                    <Check size={15} aria-hidden="true" />
                  </a>
                );
              }) : (
                <p className="gull-search-empty">Aucune page disponible ne correspond à cette recherche.</p>
              )}
            </div>
            <footer className="gull-search-footer">
              <span><kbd>Esc</kbd> Fermer</span>
              <span><kbd>Ctrl</kbd> + <kbd>K</kbd> Rechercher</span>
            </footer>
          </section>
        </div>
      )}
    </div>
  );
}
