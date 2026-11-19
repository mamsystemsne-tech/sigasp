import { PageHeader } from './PageHeader';
export function FeaturePage({ title, subtitle, actions, children }) {
  return <div className="space-y-6"><PageHeader title={title} subtitle={subtitle} actions={actions} />{children}</div>;
}
