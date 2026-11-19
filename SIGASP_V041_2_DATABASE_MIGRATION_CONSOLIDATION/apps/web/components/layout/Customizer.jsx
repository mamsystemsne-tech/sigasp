"use client";

import { Drawer, Box, Typography, Button, Stack, Divider, IconButton, Chip } from '@mui/material';
import { Close, Palette, DarkMode, LightMode, ViewCompact, ViewWeek, Check } from '@mui/icons-material';
import { useCustomizer } from './AppProviders';

const accentOptions = [
  { label: 'Violet', value: '#663399' },
  { label: 'Bleu', value: '#2563eb' },
  { label: 'Vert', value: '#15803d' },
  { label: 'Corail', value: '#ea580c' },
];

export function Customizer({ open, onClose }) {
  const { settings, setSettings } = useCustomizer();

  return (
    <Drawer anchor="right" open={open} onClose={onClose} keepMounted>
      <Box sx={{ width: { xs: 300, sm: 340 }, p: 2 }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" mb={2}>
          <Stack direction="row" spacing={1} alignItems="center">
            <Palette color="primary" />
            <Typography variant="h6">Customizer</Typography>
          </Stack>
          <IconButton aria-label="Fermer le customizer" onClick={onClose} size="small">
            <Close />
          </IconButton>
        </Stack>

        <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>Thème</Typography>
        <Stack direction="row" spacing={1} mb={3}>
          <Button
            variant={settings.mode === 'light' ? 'contained' : 'outlined'}
            color="inherit"
            startIcon={<LightMode fontSize="small" />}
            onClick={() => setSettings((current) => ({ ...current, mode: 'light' }))}
          >
            Clair
          </Button>
          <Button
            variant={settings.mode === 'dark' ? 'contained' : 'outlined'}
            color="inherit"
            startIcon={<DarkMode fontSize="small" />}
            onClick={() => setSettings((current) => ({ ...current, mode: 'dark' }))}
          >
            Sombre
          </Button>
        </Stack>

        <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>Palette</Typography>
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap mb={3}>
          {accentOptions.map((option) => (
            <Chip
              key={option.value}
              label={option.label}
              clickable
              color={settings.accent === option.value ? 'primary' : 'default'}
              onClick={() => setSettings((current) => ({ ...current, accent: option.value }))}
              deleteIcon={settings.accent === option.value ? <Check fontSize="small" /> : undefined}
              onDelete={settings.accent === option.value ? () => {} : undefined}
              sx={{ minWidth: 92 }}
            />
          ))}
        </Stack>

        <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>Disposition</Typography>
        <Stack direction="row" spacing={1}>
          <Button
            variant={settings.density === 'comfortable' ? 'contained' : 'outlined'}
            startIcon={<ViewWeek fontSize="small" />}
            onClick={() => setSettings((current) => ({ ...current, density: 'comfortable' }))}
          >
            Standard
          </Button>
          <Button
            variant={settings.density === 'compact' ? 'contained' : 'outlined'}
            startIcon={<ViewCompact fontSize="small" />}
            onClick={() => setSettings((current) => ({ ...current, density: 'compact' }))}
          >
            Compact
          </Button>
        </Stack>

        <Divider sx={{ my: 3 }} />

        <Typography variant="caption" color="text.secondary">
          Les réglages sont persistés localement dans le navigateur pour cette session.
        </Typography>
      </Box>
    </Drawer>
  );
}
