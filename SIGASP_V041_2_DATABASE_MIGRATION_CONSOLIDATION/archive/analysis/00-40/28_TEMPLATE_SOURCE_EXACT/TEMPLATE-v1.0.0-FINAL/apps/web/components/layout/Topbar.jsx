"use client";

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { IconButton, Avatar, Tooltip, Menu, MenuItem, Divider, ListItemIcon, ListItemText, Box, InputBase, Paper } from '@mui/material';
import { Menu as MenuIcon, Search, NotificationsNone, Close, Fullscreen, Settings, Logout, Person, KeyboardArrowDown, Circle } from '@mui/icons-material';
import { navigation } from '@/lib/navigation';
import { apiClient, session } from '@/lib/api';

function flattenNavigation(items) {
  return items.flatMap((item) => {
    if (item.children) return item.children.flatMap((child) => [{ ...child, group: item.label }]);
    return [{ ...item, group: item.label }];
  });
}

const notifications = [
  { title: 'Paiement reçu', detail: 'Facture 2025-104 • 4 min', tone: 'success' },
  { title: 'Rappel RH', detail: 'Contrat à relancer • 1h', tone: 'warning' },
  { title: 'Mise à jour', detail: 'Synchronisation terminée • aujourd’hui', tone: 'neutral' },
];

const userActions = [
  { label: 'Profil', href: '/pages/profile', Icon: Person },
  { label: 'Paramètres', href: '/sessions/signup', Icon: Settings },
];

export function Topbar({ menuOpen, onMenu, onCustomizerOpen }) {
  const router = useRouter();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const [notificationAnchor, setNotificationAnchor] = useState(null);
  const [userAnchor, setUserAnchor] = useState(null);
  const [megaAnchor, setMegaAnchor] = useState(null);

  const searchResults = useMemo(() => {
    const items = flattenNavigation(navigation).filter((item) => item.label.toLowerCase().includes(searchValue.toLowerCase()));
    return searchValue ? items : flattenNavigation(navigation).slice(0, 6);
  }, [searchValue]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setSearchOpen(false);
        setNotificationAnchor(null);
        setUserAnchor(null);
        setMegaAnchor(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <>
      <header className="sticky top-0 z-40 flex h-[70px] items-center gap-3 border-b border-slate-100 bg-white/95 px-4 backdrop-blur lg:h-20 lg:px-6">
        <IconButton onClick={onMenu} aria-label="Ouvrir la navigation" aria-controls="primary-sidebar" aria-expanded={menuOpen} className="lg:!hidden">
          <MenuIcon />
        </IconButton>

        <div className="hidden sm:block">
          <p className="text-sm font-semibold text-slate-800">Administration</p>
          <p className="text-[11px] text-slate-600">TEMPLATE · Gull migration</p>
        </div>

        <div className="ml-auto flex items-center gap-1">
          <Tooltip title="Mega Menu">
            <IconButton aria-label="Mega Menu" aria-haspopup="menu" aria-controls={megaAnchor ? 'mega-menu' : undefined} onClick={(event) => setMegaAnchor(event.currentTarget)} className="hidden md:inline-flex">
              <KeyboardArrowDown />
            </IconButton>
          </Tooltip>

          <Tooltip title="Rechercher">
            <IconButton aria-label="Rechercher" onClick={() => setSearchOpen(true)}>
              <Search />
            </IconButton>
          </Tooltip>

          <Tooltip title="Notifications">
            <IconButton aria-label="Notifications" aria-haspopup="menu" aria-controls={notificationAnchor ? 'notifications-menu' : undefined} onClick={(event) => setNotificationAnchor(event.currentTarget)}>
              <NotificationsNone />
            </IconButton>
          </Tooltip>

          <Tooltip title="Paramètres">
            <IconButton aria-label="Paramètres" onClick={onCustomizerOpen}>
              <Settings />
            </IconButton>
          </Tooltip>

          <Tooltip title="Plein écran">
            <IconButton aria-label="Plein écran" onClick={() => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.()}>
              <Fullscreen />
            </IconButton>
          </Tooltip>

          <Tooltip title="Compte utilisateur">
            <IconButton aria-label="Compte utilisateur" aria-haspopup="menu" aria-controls={userAnchor ? 'user-menu' : undefined} onClick={(event) => setUserAnchor(event.currentTarget)} className="ml-2">
              <div className="flex items-center gap-2 border-l border-slate-100 pl-3 max-sm:w-10 max-sm:justify-center max-sm:border-l-0 max-sm:pl-0">
                <Avatar sx={{ bgcolor: '#f2eafa', color: '#663399', width: 36, height: 36, fontSize: 13 }}>GT</Avatar>
                <div className="hidden sm:block text-left">
                  <p className="text-sm font-semibold text-slate-800">Template Admin</p>
                  <p className="text-xs text-slate-600">Administrator</p>
                </div>
                <KeyboardArrowDown fontSize="small" className="hidden text-slate-400 sm:block" />
              </div>
            </IconButton>
          </Tooltip>
        </div>
      </header>

      <Menu id="mega-menu" anchorEl={megaAnchor} open={Boolean(megaAnchor)} onClose={() => setMegaAnchor(null)} MenuListProps={{ 'aria-label': 'Mega Menu' }} transformOrigin={{ horizontal: 'right', vertical: 'top' }} anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}>
        {navigation.slice(0, 4).map((item) => (
          <MenuItem key={item.label} component={Link} href={item.href || item.children?.[0]?.href || '/'} onClick={() => setMegaAnchor(null)}>
            <ListItemText primary={item.label} secondary={item.children ? `${item.children.length} vues` : undefined} />
          </MenuItem>
        ))}
      </Menu>

      <Menu id="notifications-menu" anchorEl={notificationAnchor} open={Boolean(notificationAnchor)} onClose={() => setNotificationAnchor(null)} MenuListProps={{ 'aria-label': 'Notifications' }} transformOrigin={{ horizontal: 'right', vertical: 'top' }} anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}>
        {notifications.map((notification) => (
          <MenuItem key={notification.title} onClick={() => setNotificationAnchor(null)} sx={{ minWidth: 260 }}>
            <ListItemIcon><Circle fontSize="small" color={notification.tone === 'success' ? 'success' : notification.tone === 'warning' ? 'warning' : 'disabled'} /></ListItemIcon>
            <ListItemText primary={notification.title} secondary={notification.detail} />
          </MenuItem>
        ))}
      </Menu>

      <Menu id="user-menu" anchorEl={userAnchor} open={Boolean(userAnchor)} onClose={() => setUserAnchor(null)} MenuListProps={{ 'aria-label': 'Compte utilisateur' }} transformOrigin={{ horizontal: 'right', vertical: 'top' }} anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}>
        {userActions.map(({ label, href, Icon }) => (
          <MenuItem key={label} component={Link} href={href} onClick={() => setUserAnchor(null)}>
            <ListItemIcon><Icon fontSize="small" /></ListItemIcon>
            <ListItemText>{label}</ListItemText>
          </MenuItem>
        ))}
        <MenuItem onClick={async () => { try { await apiClient.logout(); } finally { session.clear(); router.push('/sessions/signin'); } }}>
          <ListItemIcon><Logout fontSize="small" /></ListItemIcon>
          <ListItemText>Déconnexion</ListItemText>
        </MenuItem>
      </Menu>

      {searchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/40 p-4 pt-20" onClick={() => setSearchOpen(false)}>
          <div role="dialog" aria-label="Recherche rapide" className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-2xl" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3">
              <Search className="text-slate-400" />
              <InputBase
                autoFocus
                fullWidth
                value={searchValue}
                onChange={(event) => setSearchValue(event.target.value)}
                placeholder="Rechercher une page ou une vue..."
                inputProps={{ 'aria-label': 'Rechercher une page ou une vue' }}
              />
              <IconButton aria-label="Fermer la recherche" onClick={() => setSearchOpen(false)}>
                <Close />
              </IconButton>
            </div>

            <div className="max-h-[420px] overflow-y-auto p-2">
              {searchResults.length > 0 ? searchResults.map((item) => (
                <Link key={`${item.group}-${item.href}`} href={item.href} onClick={() => setSearchOpen(false)} className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-slate-50">
                  <div>
                    <p className="text-sm font-medium text-slate-800">{item.label}</p>
                    <p className="text-xs text-slate-500">{item.group}</p>
                  </div>
                  <div className="flex items-center gap-2 text-slate-400">
                    <Fullscreen fontSize="small" />
                  </div>
                </Link>
              )) : <div className="px-3 py-6 text-sm text-slate-500">Aucun résultat pour “{searchValue}”.</div>}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
