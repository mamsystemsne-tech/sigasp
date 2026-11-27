"use client";

import { useEffect, useRef, useState } from "react";
import { Biohazard, ClipboardList, CloudDownload, Download, Gift, Home, Info, MapPin, Settings } from "lucide-react";

const examples = {
  gull: {
    title: "Onglets Gull",
    source: "tabs.html",
    groups: [
      { title: "Onglets classiques", tabs: ["Accueil", "Profil", "Contact"] },
      { title: "Onglets avec menu", tabs: ["Accueil", "Profil", "À propos"], menuTabs: ["Favoris", "Archives"] },
      { title: "Onglets avec icônes", tabs: ["Accueil", "Profil", "Contact"], iconTabs: true },
      { title: "Onglets en pilules", tabs: ["Accueil", "Profil", "Contact"], iconTabs: true },
    ],
  },
  bootstrap: {
    title: "Onglets Bootstrap",
    source: "bootstrap-tab.html",
    groups: [
      { title: "Navigation par onglets", tabs: ["Accueil", "Profil", "Contact"] },
      { title: "Navigation avec lien désactivé", tabs: ["Actif", "Lien", "Désactivé"], menuTabs: ["Action", "Autre action", "Autre option", "Lien séparé"], disabledTabs: ["Désactivé"] },
      { title: "Onglets ajustés", tabs: ["Actif", "Lien", "Désactivé"], menuTabs: ["Action", "Autre action", "Autre option", "Lien séparé"], icons: [Biohazard, CloudDownload, ClipboardList], menuIcon: Download, disabledTabs: ["Désactivé"], fill: true },
      { title: "Pilules", tabs: ["Actif", "Lien", "Désactivé"], menuTabs: ["Action", "Autre action", "Autre option", "Lien séparé"], disabledTabs: ["Désactivé"], pill: true },
      { title: "Pilules avec icônes", tabs: ["Actif", "Lien", "Désactivé"], menuTabs: ["Action", "Autre action", "Autre option", "Lien séparé"], icons: [Settings, MapPin, Info], menuIcon: Gift, disabledTabs: ["Désactivé"], pill: true },
      { title: "Pilules ajustées", tabs: ["Accueil", "Profil", "Contact"], pill: true, fill: true },
      { title: "Panneaux d’onglets", tabs: ["Accueil", "Profil", "Contact"] },
    ],
  },
};

function TabGroup({ group, index }) {
  const [selectedTab, setSelectedTab] = useState(0);
  const [selectedMenuAction, setSelectedMenuAction] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const focusLastOnOpen = useRef(false);
  const id = `tab-group-${index}`;
  useEffect(() => {
    if (!menuOpen) return;
    const items = menuRef.current?.querySelectorAll('[role="menuitem"]');
    const initialItem = focusLastOnOpen.current ? items?.[items.length - 1] : items?.[0];
    focusLastOnOpen.current = false;
    initialItem?.focus();
  }, [menuOpen]);
  useEffect(() => {
    function dismiss(event) {
      if (event.key === "Escape" && menuRef.current?.contains(document.activeElement)) {
        event.preventDefault();
        setMenuOpen(false);
        menuRef.current.querySelector("[aria-haspopup='menu']")?.focus();
      } else if (event.type === "pointerdown" && menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("keydown", dismiss);
    document.addEventListener("pointerdown", dismiss);
    return () => {
      document.removeEventListener("keydown", dismiss);
      document.removeEventListener("pointerdown", dismiss);
    };
  }, []);
  function onKeyDown(event) {
    if (!event.target.closest('[role="tab"]')) return;
    const enabled = group.tabs.map((label, index) => group.disabledTabs?.includes(label) ? -1 : index).filter((index) => index >= 0);
    const current = enabled.indexOf(selectedTab);
    let next = current;
    if (event.key === "ArrowRight") next = (current + 1) % enabled.length;
    else if (event.key === "ArrowLeft") next = (current - 1 + enabled.length) % enabled.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = enabled.length - 1;
    else return;
    event.preventDefault();
    setSelectedTab(enabled[next]);
    setSelectedMenuAction(null);
    document.getElementById(`${id}-tab-${enabled[next]}`)?.focus();
  }
  function onMenuTriggerKeyDown(event) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    focusLastOnOpen.current = event.key === "ArrowUp";
    setMenuOpen(true);
  }
  function onMenuKeyDown(event) {
    const items = [...(menuRef.current?.querySelectorAll('[role="menuitem"]') ?? [])];
    const current = items.indexOf(document.activeElement);
    let next = current;
    if (event.key === "ArrowDown") next = (current + 1) % items.length;
    else if (event.key === "ArrowUp") next = (current - 1 + items.length) % items.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = items.length - 1;
    else return;
    event.preventDefault();
    items[next]?.focus();
  }
  return <section className="rounded-md border border-slate-200 bg-white p-5 shadow-sm" aria-labelledby={`${id}-heading`}>
    <h2 className="mb-4 text-sm font-semibold text-slate-700" id={`${id}-heading`}>{group.title}</h2>
    <div role="tablist" aria-label={group.title} onKeyDown={onKeyDown} className={`flex flex-wrap gap-1 border-slate-200 ${group.pill ? "" : "border-b"}`}>
      {group.tabs.map((label, tabIndex) => {
        const disabled = group.disabledTabs?.includes(label) ?? false;
        const TabIcon = group.icons?.[tabIndex] ?? (group.iconTabs ? Home : null);
        return <button key={label} type="button" role="tab" id={`${id}-tab-${tabIndex}`} aria-controls={`${id}-panel`} aria-selected={selectedTab === tabIndex} aria-disabled={disabled || undefined} tabIndex={selectedTab === tabIndex ? 0 : -1} onClick={() => { if (!disabled) { setSelectedTab(tabIndex); setSelectedMenuAction(null); } }} className={`min-h-10 px-4 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600 ${group.pill ? "rounded-full" : "rounded-t"} ${group.fill ? "flex-1" : ""} ${disabled ? "cursor-not-allowed text-slate-400" : selectedTab === tabIndex ? "bg-violet-50 font-semibold text-violet-800" : "text-slate-500 hover:bg-slate-50"}`}><span className="inline-flex items-center gap-1.5">{TabIcon && <TabIcon aria-hidden="true" className="size-4" />}{label}</span></button>;
      })}
      {group.menuTabs?.length > 0 && <div ref={menuRef} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setMenuOpen(false); }} className="relative">
        <button type="button" aria-haspopup="menu" aria-expanded={menuOpen} onKeyDown={onMenuTriggerKeyDown} onClick={() => { focusLastOnOpen.current = false; setMenuOpen((open) => !open); }} className={`min-h-10 px-4 text-sm text-slate-600 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600 ${group.pill ? "rounded-full" : "rounded-t"} ${group.fill ? "w-full" : ""}`}><span className="inline-flex items-center gap-1.5">{group.menuIcon && <group.menuIcon aria-hidden="true" className="size-4" />}Menu</span></button>
        {menuOpen && <div id={`${id}-menu`} role="menu" aria-label="Onglets supplémentaires" onKeyDown={onMenuKeyDown} className="absolute start-0 top-full z-20 min-w-40 rounded-md border border-slate-200 bg-white p-1 shadow-lg">
          {group.menuTabs.map((label, menuIndex) => {
            return <button key={label} id={`${id}-menu-${menuIndex}`} type="button" role="menuitem" onClick={() => { setSelectedMenuAction(label); setMenuOpen(false); menuRef.current?.querySelector("[aria-haspopup='menu']")?.focus(); }} className="block min-h-10 w-full rounded px-3 text-start text-sm text-slate-700 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600">{label}</button>;
          })}
        </div>}
      </div>}
    </div>
    <div role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-tab-${selectedTab}`} tabIndex={0} className="mt-4 min-h-20 rounded border border-slate-100 bg-slate-50 p-4 text-sm leading-6 text-slate-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600">
      Contenu « {group.tabs[selectedTab]} » · exemple d’interface sans données métier.
    </div>
    {selectedMenuAction && <p role="status" className="mt-2 text-sm text-slate-600">Action du menu sélectionnée : {selectedMenuAction}</p>}
  </section>;
}

export function TabsShowcase({ variant }) {
  const config = examples[variant];
  return <main className="mx-auto w-full max-w-7xl space-y-6">
    <header className="border-b border-slate-200 pb-4"><p className="text-xs font-medium text-slate-400">UI Kit / Interactions</p><h1 className="mt-1 text-[26px] font-normal tracking-tight text-slate-700">{config.title}</h1></header>
    <div className="space-y-5">{config.groups.map((group, index) => <TabGroup key={group.title} group={group} index={`${variant}-${index}`} />)}</div>
    <footer className="border-t border-slate-200 pt-4 text-xs text-slate-400">Référence Gull : {config.source}</footer>
  </main>;
}
