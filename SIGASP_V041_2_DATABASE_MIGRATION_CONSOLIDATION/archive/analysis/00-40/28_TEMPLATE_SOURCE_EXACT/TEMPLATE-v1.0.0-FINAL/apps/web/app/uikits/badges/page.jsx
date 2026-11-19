import { Chip, Stack } from '@mui/material';
import { FeaturePage } from '@/components/ui/FeaturePage';
import { Card } from '@/components/ui/Card';

export default function Page() {
  return (
    <FeaturePage title="Badges" subtitle="Status indicators and labels">
      <Card>
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          <Chip label="Primary" color="primary" />
          <Chip label="Success" color="success" />
          <Chip label="Warning" color="warning" />
          <Chip label="Error" color="error" />
          <Chip label="Outline" variant="outlined" color="secondary" />
        </Stack>
      </Card>
    </FeaturePage>
  );
}
