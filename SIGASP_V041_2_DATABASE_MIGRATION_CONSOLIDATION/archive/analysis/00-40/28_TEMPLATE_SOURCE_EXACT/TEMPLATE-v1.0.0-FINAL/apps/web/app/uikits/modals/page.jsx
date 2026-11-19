"use client";

import { useState } from 'react';
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField } from '@mui/material';
import { FeaturePage } from '@/components/ui/FeaturePage';
import { Card } from '@/components/ui/Card';

export default function Page() {
  const [open, setOpen] = useState(false);

  return (
    <FeaturePage title="Modals" subtitle="Dialog overlays for actions and forms">
      <Card>
        <Button variant="contained" onClick={() => setOpen(true)}>
          Open modal
        </Button>
        <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle>Update profile</DialogTitle>
          <DialogContent>
            <TextField autoFocus margin="dense" label="Name" fullWidth variant="outlined" defaultValue="Alex Morgan" />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={() => setOpen(false)} variant="contained">Save</Button>
          </DialogActions>
        </Dialog>
      </Card>
    </FeaturePage>
  );
}
