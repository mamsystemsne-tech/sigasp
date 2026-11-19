import { Button, CircularProgress, Stack } from '@mui/material';
import { FeaturePage } from '@/components/ui/FeaturePage';
import { Card } from '@/components/ui/Card';

export default function Page() {
  return (
    <FeaturePage title="Buttons loading" subtitle="Loading and action states">
      <Card>
        <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
          <Button variant="contained" startIcon={<CircularProgress size={16} color="inherit" />}>
            Loading
          </Button>
          <Button variant="outlined" color="secondary">Secondary</Button>
          <Button variant="contained" color="success">Success</Button>
          <Button variant="contained" disabled>
            Disabled
          </Button>
        </Stack>
      </Card>
    </FeaturePage>
  );
}
