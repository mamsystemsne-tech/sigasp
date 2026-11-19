"use client";

import { useMemo, useState } from 'react';
import { Button, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField } from '@mui/material';
import { FeaturePage } from '@/components/ui/FeaturePage';

const rows = [
  { id: 'A-100', account: 'Alpha', region: 'West' },
  { id: 'B-200', account: 'Bravo', region: 'North' },
  { id: 'C-300', account: 'Charlie', region: 'South' },
  { id: 'D-400', account: 'Delta', region: 'East' },
];

export default function Page() {
  const [filter, setFilter] = useState('');

  const filtered = useMemo(() => rows.filter((row) => `${row.account} ${row.region}`.toLowerCase().includes(filter.toLowerCase())), [filter]);

  return (
    <FeaturePage title="DataTable filter" subtitle="Filtre réactif et reset déterministe">
      <Paper sx={{ p: 2 }}>
        <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <TextField label="Filtre" aria-label="Filtre" value={filter} onChange={(event) => setFilter(event.target.value)} size="small" />
          <Button variant="outlined" aria-label="Effacer" onClick={() => setFilter('')}>Effacer</Button>
        </div>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>ID</TableCell>
                <TableCell>Compte</TableCell>
                <TableCell>Région</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filtered.length ? filtered.map((row) => (
                <TableRow key={row.id} hover>
                  <TableCell>{row.id}</TableCell>
                  <TableCell>{row.account}</TableCell>
                  <TableCell>{row.region}</TableCell>
                </TableRow>
              )) : <TableRow><TableCell colSpan={3}>Aucun résultat</TableCell></TableRow>}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </FeaturePage>
  );
}
