import { Grid } from '@mui/material';
import { FeaturePage } from '@/components/ui/FeaturePage';
import { Card } from '@/components/ui/Card';

const metrics = [
  { label: 'Total users', value: '18,243', delta: '+15.8%' },
  { label: 'Revenue', value: '$84.2K', delta: '+8.4%' },
  { label: 'Avg. ticket', value: '$412', delta: '+3.1%' },
  { label: 'Refund rate', value: '0.8%', delta: '-0.2%' },
];

export default function Page() {
  return (
    <FeaturePage title="Cards metrics" subtitle="Compact KPI cards">
      <Grid container spacing={3}>
        {metrics.map((metric) => (
          <Grid item xs={12} sm={6} md={3} key={metric.label}>
            <Card>
              <div className="text-sm text-slate-500">{metric.label}</div>
              <div className="mt-3 text-3xl font-bold text-slate-800">{metric.value}</div>
              <div className={`mt-3 text-sm font-semibold ${metric.delta.startsWith('-') ? 'text-red-500' : 'text-emerald-600'}`}>
                {metric.delta}
              </div>
            </Card>
          </Grid>
        ))}
      </Grid>
    </FeaturePage>
  );
}
