import { FeaturePage } from '@/components/ui/FeaturePage';
import { Card } from '@/components/ui/Card';
import { Alert } from '@mui/material';
export default function Page(){return <FeaturePage title="Alerts" subtitle="Feedback states"><Card><div className="space-y-3"><Alert severity="success">Operation completed successfully.</Alert><Alert severity="info">Information message.</Alert><Alert severity="warning">Please review this action.</Alert><Alert severity="error">Something went wrong.</Alert></div></Card></FeaturePage>}
