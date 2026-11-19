"use client";
import { useState } from 'react';
import { IconButton } from '@mui/material';
import { Tune } from '@mui/icons-material';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { Footer } from './Footer';
import { Customizer } from './Customizer';

export function AppShell({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [customizerOpen, setCustomizerOpen] = useState(false);

  return <div className="min-h-screen bg-[#f8f9fb]">
    <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
    <div className="lg:pl-[340px]">
      <Topbar menuOpen={mobileOpen} onMenu={() => setMobileOpen(true)} customizerOpen={customizerOpen} onCustomizerOpen={() => setCustomizerOpen(true)} />
      <main id="main-content" className="min-h-[calc(100vh-70px)] p-4 lg:min-h-[calc(100vh-80px)] lg:p-6">{children}</main>
      <Footer />
    </div>
    <div className="fixed bottom-5 right-5 z-40">
      <IconButton aria-label="Ouvrir le customizer" color="primary" onClick={() => setCustomizerOpen(true)} sx={{ bgcolor: 'white', boxShadow: 2 }}>
        <Tune />
      </IconButton>
    </div>
    <Customizer open={customizerOpen} onClose={() => setCustomizerOpen(false)} />
  </div>;
}
