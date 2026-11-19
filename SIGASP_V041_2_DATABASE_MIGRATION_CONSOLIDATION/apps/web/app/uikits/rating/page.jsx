"use client";

import { Rating } from '@mui/material';
import { FeaturePage } from '@/components/ui/FeaturePage';
import { Card } from '@/components/ui/Card';

export default function Page() {
  return (
    <FeaturePage title="Rating" subtitle="User feedback controls">
      <Card>
        <div className="space-y-3">
          <div>
            <div className="mb-2 text-sm text-slate-600">Customer satisfaction</div>
            <Rating defaultValue={4} precision={0.5} size="large" />
          </div>
          <div>
            <div className="mb-2 text-sm text-slate-600">Product quality</div>
            <Rating defaultValue={3} size="medium" />
          </div>
        </div>
      </Card>
    </FeaturePage>
  );
}
