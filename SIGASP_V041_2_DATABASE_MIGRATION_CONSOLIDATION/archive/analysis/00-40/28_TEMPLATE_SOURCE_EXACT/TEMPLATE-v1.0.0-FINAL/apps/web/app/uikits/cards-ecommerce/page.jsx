import { Button, Grid } from '@mui/material';
import { FeaturePage } from '@/components/ui/FeaturePage';
import { Card } from '@/components/ui/Card';

const products = [
  { name: 'Portable Speaker', price: '$120', tag: 'Audio' },
  { name: 'Featured Watch', price: '$430', tag: 'Wearables' },
  { name: 'Travel Backpack', price: '$64', tag: 'Accessories' },
];

export default function Page() {
  return (
    <FeaturePage title="Cards ecommerce" subtitle="Marketplace product cards">
      <Grid container spacing={3}>
        {products.map((product) => (
          <Grid item xs={12} md={4} key={product.name}>
            <Card>
              <div className="overflow-hidden rounded-xl bg-slate-100">
                <div className="flex h-40 items-center justify-center bg-gradient-to-br from-violet-100 to-violet-200 text-3xl text-violet-700">◌</div>
              </div>
              <div className="mt-4 flex items-start justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-600">{product.tag}</div>
                  <h3 className="mt-2 text-lg font-semibold text-slate-800">{product.name}</h3>
                </div>
                <div className="text-lg font-bold text-slate-800">{product.price}</div>
              </div>
              <Button variant="contained" className="mt-4 w-full" fullWidth>
                Add to cart
              </Button>
            </Card>
          </Grid>
        ))}
      </Grid>
    </FeaturePage>
  );
}
