import { Button, Card, EmptyState, EnrichedDataTable, ModalFrame, Section, Stepper, Tabs } from './components';

export function ListPageTemplate({ title, description, actions, stats, filters, children, emptyTitle = 'Aucune donnée', emptyDescription = 'Ajoutez une nouvelle entrée pour démarrer.' }) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-[32px] border border-slate-200/70 bg-white/90 p-5 shadow-soft backdrop-blur sm:flex-row sm:items-end sm:justify-between sm:p-6">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-slate-900">{title}</h1>
          {description ? <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">{description}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      {stats ? <div className="grid gap-4 md:grid-cols-3">{stats}</div> : null}
      {filters ? <Card>{filters}</Card> : null}
      {children || <EmptyState title={emptyTitle} description={emptyDescription} action={<Button>Créer un élément</Button>} />}
    </div>
  );
}

export function DashboardPageTemplate({ title, description, actions, metrics, children }) {
  return (
    <div className="space-y-6">
      <div className="rounded-[32px] border border-slate-200/70 bg-gradient-to-br from-brand-600 via-slate-900 to-slate-950 p-6 text-white shadow-soft">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-brand-100">SIGASP Design Language</p>
            <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight">{title}</h1>
            {description ? <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300">{description}</p> : null}
          </div>
          {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
        </div>
      </div>
      {metrics ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">{metrics}</div> : null}
      {children}
    </div>
  );
}

export function FormPageTemplate({ title, description, actions, children }) {
  return (
    <div className="space-y-6">
      <div className="rounded-[32px] border border-slate-200/70 bg-white/90 p-6 shadow-soft backdrop-blur">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="font-display text-3xl font-semibold tracking-tight text-slate-900">{title}</h1>
            {description ? <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">{description}</p> : null}
          </div>
          {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
        </div>
      </div>
      <Section title="Données principales" description="Formulaire cohérent, accessible et prêt pour le workflow.">{children}</Section>
    </div>
  );
}

export function WorkflowPageTemplate({ title, description, children }) {
  return (
    <div className="space-y-6">
      <div className="rounded-[32px] border border-slate-200/70 bg-white/90 p-6 shadow-soft backdrop-blur">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-slate-900">{title}</h1>
        {description ? <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">{description}</p> : null}
      </div>
      <div className="grid gap-6 xl:grid-cols-[1.4fr,0.8fr]">{children}</div>
    </div>
  );
}

export function ReportPageTemplate({ title, description, actions, children }) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-[32px] border border-slate-200/70 bg-white/90 p-6 shadow-soft backdrop-blur md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-slate-900">{title}</h1>
          {description ? <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">{description}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      {children}
    </div>
  );
}

export function TabPageTemplate({ title, description, tabs, activeKey, onTabChange, children }) {
  return (
    <div className="space-y-6">
      <div className="rounded-[32px] border border-slate-200/70 bg-white/90 p-6 shadow-soft backdrop-blur">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-slate-900">{title}</h1>
        {description ? <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">{description}</p> : null}
      </div>
      <Tabs tabs={tabs} activeKey={activeKey} onChange={onTabChange} />
      <Section>{children}</Section>
    </div>
  );
}

export function StepPageTemplate({ title, description, steps, currentStep = 0, actions, children }) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-[32px] border border-slate-200/70 bg-white/90 p-6 shadow-soft backdrop-blur md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-slate-900">{title}</h1>
          {description ? <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">{description}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      <Stepper steps={steps} current={currentStep} />
      <Section>{children}</Section>
    </div>
  );
}

export function ModalPageTemplate({ title, description, modalTitle, modalDescription, modalActions, children }) {
  return (
    <div className="space-y-6">
      <div className="rounded-[32px] border border-slate-200/70 bg-white/90 p-6 shadow-soft backdrop-blur">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-slate-900">{title}</h1>
        {description ? <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">{description}</p> : null}
      </div>
      <div className="rounded-[32px] bg-slate-900/10 p-4">
        <ModalFrame title={modalTitle} description={modalDescription} actions={modalActions}>
          {children}
        </ModalFrame>
      </div>
    </div>
  );
}

export function DataTablePageTemplate({ title, description, columns, rows, actions, tableActions }) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-[32px] border border-slate-200/70 bg-white/90 p-6 shadow-soft backdrop-blur md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-slate-900">{title}</h1>
          {description ? <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">{description}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      <EnrichedDataTable columns={columns} rows={rows} actions={tableActions} />
    </div>
  );
}
