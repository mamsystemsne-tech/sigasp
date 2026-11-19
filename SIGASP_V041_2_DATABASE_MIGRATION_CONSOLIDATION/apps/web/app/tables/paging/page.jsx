"use client";

import { useMemo, useState } from 'react';
import { Button, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow } from '@mui/material';
import { FeaturePage } from '@/components/ui/FeaturePage';

const rows = Array.from({ length: 12 }, (_, index) => ({
  id: `P-${index + 1}`,
  name: `Lot ${Math.floor(index / 4) + 1} - Item ${index + 1}`,
  value: `$${(index + 1) * 45}`,
}));

export default function Page() {
  const [page, setPage] = useState(1);
  const pageSize = 4;
  const totalPages = Math.ceil(rows.length / pageSize);
  const pageRows = useMemo(() => rows.slice((page - 1) * pageSize, page * pageSize), [page]);

  return (
    <FeaturePage title="DataTable paging" subtitle="Pagination avec navigation et états de page">
      <Paper sx={{ p: 2 }}>
        <div className="mb-3 text-sm font-medium text-slate-700">Page {page}</div>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>ID</TableCell>
                <TableCell>Libellé</TableCell>
                <TableCell>Valeur</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {pageRows.map((row) => (
                <TableRow key={row.id} hover>
                  <TableCell>{row.id}</TableCell>
                  <TableCell>{row.name}</TableCell>
                  <TableCell>{row.value}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button aria-label="Précédent" disabled={page === 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>Précédent</Button>
          <Button aria-label="Suivant" disabled={page === totalPages} onClick={() => setPage((value) => Math.min(totalPages, value + 1))}>Suivant</Button>
        </div>
      </Paper>
    </FeaturePage>
  );
}
