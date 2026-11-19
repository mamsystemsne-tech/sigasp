import { FeaturePage } from '@/components/ui/FeaturePage';
import { FinanceDashboard } from '@/features/finance/FinanceDashboard';

export default function Page() {
  return (
    <FeaturePage title="Finance & comptabilité" subtitle="Suivi de trésorerie, bilan et compte de résultat">
      <FinanceDashboard />
    </FeaturePage>
  );
}
