"use client";

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createElement, useEffect, useMemo, useState } from 'react';
import {
  AccessTime, AccountBalance, Apps, AutoAwesomeMosaic, Autorenew, BarChart, Badge, CalendarMonth,
  ChatBubbleOutline, ChevronRight, Close, Dashboard, DashboardCustomize, Description,
  EditNote, ErrorOutline, FilterAlt, Fullscreen, History, Input, Insights,
  KeyboardDoubleArrowRight, LinearScale, LocalOffer, Login, MailOutline, ManageAccounts,
  MenuOpen, MoreHoriz, Notifications, OpenInNew, Palette, Person, PersonAdd, PersonSearch,
  ReceiptLong, Schedule, Search, Sell, ShoppingCart, SmartButton, Star,
  Sync, TableChart, TableRows, Timeline, ViewDay, ViewQuilt, WaterDrop, Web,
} from '@mui/icons-material';
import { navigation } from '@/lib/navigation';

const icons = { AccessTime, AccountBalance, Apps, AutoAwesomeMosaic, BarChart, Badge, CalendarMonth,
  ChatBubbleOutline, ChevronRight, Close, Dashboard, DashboardCustomize, Description, EditNote,
  ErrorOutline, FilterAlt, Fullscreen, History, Input, Insights, KeyboardDoubleArrowRight,
  LinearScale, LocalOffer, Login, MailOutline, ManageAccounts, MenuOpen, MoreHoriz, Notifications,
  OpenInNew, Palette, Person, PersonAdd, PersonSearch, ReceiptLong, Schedule,
  Search, Sell, ShoppingCart, SmartButton, Star, Sync, TableChart, TableRows, Timeline, ViewDay,
  ViewQuilt, WaterDrop, Web, ProgressActivity: Autorenew };

export function resolveNavigationIcon(name) {
  const Component = icons[name];
  if (!Component) throw new Error(`Unknown navigation icon: ${name}`);
  return Component;
}

function MenuIcon({ name, ...props }) { return createElement(resolveNavigationIcon(name), props); }

export function Sidebar({ mobileOpen, onClose }) {
  const pathname = usePathname();
  const initial = useMemo(() => navigation.find((item) => item.children?.some((child) => pathname.startsWith(child.href)))?.label || 'Dashboard', [pathname]);
  const [selected, setSelected] = useState(initial);
  const activeGroup = navigation.find((item) => item.label === selected);

  useEffect(() => {
    // The current route is an external navigation event; keep the open group in sync.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (initial) setSelected(initial);
  }, [initial]);
  useEffect(() => { if (mobileOpen) document.body.style.overflow = 'hidden'; else document.body.style.overflow = ''; return () => { document.body.style.overflow = ''; }; }, [mobileOpen]);
  useEffect(() => { const closeOnEscape = event => { if (event.key === 'Escape' && mobileOpen) onClose(); }; window.addEventListener('keydown', closeOnEscape); return () => window.removeEventListener('keydown', closeOnEscape); }, [mobileOpen, onClose]);

  return <>
    {mobileOpen && <button aria-label="Fermer la navigation" onClick={onClose} className="fixed inset-0 z-[55] bg-slate-950/45 lg:hidden" />}
    <aside id="primary-sidebar" aria-label="Navigation principale" className={`fixed inset-y-0 left-0 z-[60] flex bg-white shadow-2xl transition-transform duration-200 lg:translate-x-0 ${mobileOpen ? 'translate-x-0' : '-translate-x-full'} lg:w-[340px]`}>
      <div className="flex w-[90px] shrink-0 flex-col border-r lg:w-[120px] border-slate-100 bg-white">
        <div className="flex h-16 items-center justify-center border-b border-slate-100">
          <Link href="/" aria-label="SIGASP accueil" onClick={onClose} className="grid h-10 w-10 place-items-center overflow-hidden rounded-xl bg-[#663399] shadow-sm"><Image src="/gull-assets/images/logo.png" alt="SIGASP" width={32} height={32} className="h-8 w-8 object-contain" /></Link>
        </div>
        <nav className="gull-scrollbar flex-1 overflow-y-auto py-3" aria-label="Sections">
          {navigation.map((item) => {
            const active = selected === item.label;
            return <button key={item.label} type="button" onClick={() => item.children ? setSelected(item.label) : onClose()} aria-current={active ? 'page' : undefined} className={`group mx-1 mb-1 flex w-[78px] lg:mx-2 lg:w-[104px] flex-col items-center gap-1 rounded-lg px-2 py-3 text-center text-[11px] font-medium transition ${active ? 'bg-[#f2eafa] text-[#663399]' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'}`}>
              <MenuIcon name={item.icon} fontSize="small" />
              <span>{item.label}</span>
            </button>;
          })}
        </nav>
        <div className="border-t border-slate-100 p-3 text-center text-[10px] text-slate-600">SIGASP</div>
      </div>

      <div className="flex w-[190px] min-w-0 flex-col bg-white lg:w-[220px]">
        <div className="flex min-h-16 items-center border-b border-slate-100 px-4">
          <div className="min-w-0 flex-1"><p className="text-sm font-semibold text-slate-800">{activeGroup?.label}</p><p className="truncate text-[11px] text-slate-600">{activeGroup?.description || 'Navigation'}</p></div>
          <button type="button" className="ml-2 rounded-lg p-2 text-slate-400 hover:bg-slate-100 lg:hidden" onClick={onClose} aria-label="Fermer"><Close fontSize="small" /></button>
        </div>
        <nav className="gull-scrollbar flex-1 overflow-y-auto px-3 py-4" aria-label={activeGroup?.label || 'Sous-navigation'}>
          <ul className="space-y-1">
            {(activeGroup?.children || []).map((child) => {
              const active = pathname === child.href || pathname.startsWith(`${child.href}/`);
              return <li key={child.href}><Link href={child.href} onClick={onClose} aria-current={active ? 'page' : undefined} className={`flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm transition ${active ? 'bg-[#663399] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}><MenuIcon name={child.icon} fontSize="small" /><span className="min-w-0 flex-1">{child.label}</span>{active && <ChevronRight fontSize="small" />}</Link></li>;
            })}
          </ul>
          {!activeGroup?.children && activeGroup?.href && <Link href={activeGroup.href} onClick={onClose} className="flex items-center gap-2 rounded-lg bg-[#663399] px-3 py-2.5 text-sm text-white"><MenuIcon name={activeGroup.icon} fontSize="small" />{activeGroup.label}</Link>}
        </nav>
        <div className="border-t border-slate-100 p-3 text-xs text-slate-600">SIGASP · Gull sidebar-large · 120 + 220 px</div>
      </div>
    </aside>
  </>;
}
