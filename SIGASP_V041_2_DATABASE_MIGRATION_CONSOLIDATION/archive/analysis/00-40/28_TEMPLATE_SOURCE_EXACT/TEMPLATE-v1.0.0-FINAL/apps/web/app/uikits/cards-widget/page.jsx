import { Grid } from '@mui/material';
import { FeaturePage } from '@/components/ui/FeaturePage';
import { Card } from '@/components/ui/Card';

const widgets = [
  { title: 'Revenue', value: '$8,420', change: '+12.4%', tone: 'text-emerald-600' },
  { title: 'Orders', value: '2,431', change: '+8.1%', tone: 'text-emerald-600' },
  { title: 'Conversion', value: '4.7%', change: '-1.2%', tone: 'text-red-500' },
];

export default function Page() {
  return (
    <FeaturePage title="Cards widget" subtitle="Widgetized analytics surfaces">
      <Grid container spacing={3}>
        {widgets.map((widget) => (
          <Grid item xs={12} md={4} key={widget.title}>
            <Card title={widget.title}>
              <div className="flex items-baseline justify-between">
                <div className="text-3xl font-bold text-slate-800">{widget.value}</div>
                <div className={`text-sm font-semibold ${widget.tone}`}>{widget.change}</div>
              </div>
              <div className="mt-5 flex h-12 gap-1">
                {[20, 35, 28, 40, 55, 62, 58].map((height, index) => (
                  <span key={index} className="flex-1 rounded-t-md bg-violet-200" style={{ height: `${height}%` }} />
                ))}
              </div>
            </Card>
          </Grid>
        ))}
      </Grid>
    </FeaturePage>
  );
}
