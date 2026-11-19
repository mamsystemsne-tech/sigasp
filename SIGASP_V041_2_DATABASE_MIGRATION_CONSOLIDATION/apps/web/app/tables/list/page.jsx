"use client";

import { useMemo, useState } from 'react';
import { Button, TextField, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper } from '@mui/material';
import { FeaturePage } from '@/components/ui/FeaturePage';

const rows = [
  { id: 'INV-1001', name: 'Acme Corp', total: '$4,250', status: 'Paid', owner: 'A. Smith' },
  { id: 'INV-1002', name: 'Globex', total: '$1,990', status: 'Pending', owner: 'J. Doe' },
  { id: 'INV-1003', name: 'Umbrella', total: '$890', status: 'Paid', owner: 'L. Gray' },
  { id: 'INV-1004', name: 'Stark Industries', total: '$2,450', status: 'Refunded', owner: 'M. Hill' },
];

export default function Page() {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => rows.filter((row) => `${row.id} ${row.name} ${row.total} ${row.owner}`.toLowerCase().includes(query.toLowerCase())), [query]);

  return (
    <FeaturePage title="DataTable list" subtitle="Liste réutilisable avec recherche et actions">
      <Paper sx={{ p: 2 }}>
        <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <TextField label="Recherche" aria-label="Recherche" value={query} onChange={(event) => setQuery(event.target.value)} size="small" />
          <Button variant="contained">Exporter</Button>
        </div>

        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>ID</TableCell>
                <TableCell>Client</TableCell>
                <TableCell>Total</TableCell>
                <TableCell>Responsable</TableCell>
                <TableCell>Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filtered.map((row) => (
                <TableRow key={row.id} hover>
                  <TableCell>{row.id}</TableCell>
                  <TableCell>{row.name}</TableCell>
                  <TableCell>{row.total}</TableCell>
                  <TableCell>{row.owner}</TableCell>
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
