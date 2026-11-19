"use client";

import { useState } from 'react';
import { Button, Popover, Typography } from '@mui/material';
import { FeaturePage } from '@/components/ui/FeaturePage';
import { Card } from '@/components/ui/Card';

export default function Page() {
  const [anchorEl, setAnchorEl] = useState(null);
  const open = Boolean(anchorEl);

  return (
    <FeaturePage title="Popover" subtitle="Contextual floating panels">
      <Card>
        <Button variant="outlined" onClick={(event) => setAnchorEl(event.currentTarget)}>
          Open popover
        </Button>
        <Popover
          open={open}
          anchorEl={anchorEl}
          onClose={() => setAnchorEl(null)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
          transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        >
          <div className="p-4">
            <Typography variant="subtitle2">Quick actions</Typography>
            <Typography variant="body2" className="mt-1 text-slate-600">Edit, share, or archive the selected item.</Typography>
          </div>
        </Popover>
      </Card>
    </FeaturePage>
  );
}
