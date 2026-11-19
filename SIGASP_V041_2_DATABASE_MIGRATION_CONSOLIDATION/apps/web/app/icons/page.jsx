"use client";

import { useMemo, useState } from 'react';
import { Icon, InputAdornment, TextField } from '@mui/material';
import { Search } from '@mui/icons-material';
import { FeaturePage } from '@/components/ui/FeaturePage';

const iconNames = [
  'home', 'dashboard', 'settings', 'person', 'mail', 'calendar_month', 'search', 'notifications',
  'favorite', 'shopping_cart', 'edit', 'delete', 'check', 'info', 'warning', 'star', 'schedule', 'payments',
  'bar_chart', 'pie_chart', 'language', 'lock', 'cloud', 'download', 'upload', 'group', 'calendar_today'
];

export default function Page() {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return iconNames.filter((name) => !q || name.toLowerCase().includes(q));
  }, [query]);

  return (
    <FeaturePage title="Icons" subtitle="Galerie d’icônes réutilisable et filtrable.">
      <div className="mb-5 max-w-xl">
        <TextField
          fullWidth
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          label="Rechercher une icône"
          placeholder="home, settings, calendar..."
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <Search fontSize="small" />
                </InputAdornment>
              ),
            },
          }}
        />
      </div>

      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
        {filtered.length > 0 ? filtered.map((name) => (
          <div key={name} className="grid place-items-center gap-2 rounded-xl border border-slate-200 bg-white p-4 text-center shadow-sm">
            <Icon className="text-[#663399]">{name}</Icon>
            <span className="text-xs text-slate-500">{name}</span>
          </div>
        )) : (
          <div className="col-span-full rounded-xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500">
            Aucune icône ne correspond à votre recherche.
          </div>
        )}
      </div>
    </FeaturePage>
  );
}
