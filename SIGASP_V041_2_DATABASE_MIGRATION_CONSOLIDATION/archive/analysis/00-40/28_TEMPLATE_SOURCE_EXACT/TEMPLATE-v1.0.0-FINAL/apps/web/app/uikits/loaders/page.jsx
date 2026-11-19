import { CircularProgress, Stack } from '@mui/material';
import { FeaturePage } from '@/components/ui/FeaturePage';
import { Card } from '@/components/ui/Card';

export default function Page() {
  return (
    <FeaturePage title="Loaders" subtitle="Progress and status feedback">
      <Card>
        <Stack direction="row" spacing={4} alignItems="center" flexWrap="wrap" useFlexGap>
          <CircularProgress size={28} />
          <CircularProgress size={40} color="secondary" />
          <CircularProgress size={52} color="success" />
        </Stack>
      </Card>
    </FeaturePage>
  );
}
