import { PageHeader } from "../components/PageHeader";

export function AppLayout({ title, description, actions, children }) {
  return (
    <div className="space-y-6">
      {title ? (
        <PageHeader title={title} description={description} actions={actions} />
      ) : null}
      <div className="px-4 sm:px-6 lg:px-8">{children}</div>
    </div>
  );
}

export default AppLayout;
