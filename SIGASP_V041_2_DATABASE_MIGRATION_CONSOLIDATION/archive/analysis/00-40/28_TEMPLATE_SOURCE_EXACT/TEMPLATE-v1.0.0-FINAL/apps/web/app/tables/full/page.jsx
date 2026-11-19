"use client";

import { useState } from 'react';
import { Button, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow } from '@mui/material';
import { FeaturePage } from '@/components/ui/FeaturePage';

const rows = [
  { id: 'ALPHA-01', account: 'Alpha', value: '$90', status: 'Active' },
  { id: 'BETA-02', account: 'Beta', value: '$110', status: 'Pending' },
  { id: 'GAMMA-03', account: 'Gamma', value: '$250', status: 'Active' },
  { id: 'DELTA-04', account: 'Delta', value: '$320', status: 'Blocked' },
];

export default function Page() {
  const [fullscreen, setFullscreen] = useState(false);

  return (
    <FeaturePage title="DataTable fullscreen" subtitle="Gestion du mode plein écran et évènement clavier">
      <Paper sx={fullscreen ? { p: 2, minHeight: '70vh' } : { p: 2 }}>
        <div className="mb-3 flex justify-between">
          <strong>Mode plein écran</strong>
          <Button variant="contained" aria-label="Plein écran" onClick={() => setFullscreen((value) => !value)}>
            {fullscreen ? 'Quitter' : 'Activer'}
          </Button>
        </div>
        {fullscreen && <p>Mode plein écran activé</p>}
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>ID</TableCell>
                <TableCell>Compte</TableCell>
                <TableCell>Valeur</TableCell>
                <TableCell>Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id} hover>
                  <TableCell>{row.id}</TableCell>
                  <TableCell>{row.account}</TableCell>
                  <TableCell>{row.value}</TableCell>
                  <TableCell>{row.status}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </FeaturePage>
  );
}
