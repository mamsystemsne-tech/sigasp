import {
  Badge,
  Button,
  Card,
  DataTablePageTemplate,
  DashboardPageTemplate,
  InputField,
  ListPageTemplate,
  MetricCard,
  ModalPageTemplate,
  ReportPageTemplate,
  Section,
  SelectField,
  StepPageTemplate,
  TabPageTemplate,
  TextareaField,
  WorkflowPageTemplate
} from "./index";
import {
  IconAccounting,
  IconAnalytics,
  IconAudit,
  IconBudget,
  IconCash,
  IconCompliance,
  IconDashboard,
  IconDelivery,
  IconDonor,
  IconFinance,
  IconInvoice,
  IconPharmacy,
  IconPurchase,
  IconProgram,
  IconReport,
  IconSales,
  IconUsers,
  IconWarehouse,
  IconWorkflow
} from "./icons";

export default {
  title: "SIGASP Design Language/Foundation",
  tags: ["autodocs"]
};

export function Components() {
  return (
    <div className="space-y-6">
      <Section title="Buttons and badges" description="Enterprise controls for repeated SIGASP workflows.">
        <div className="flex flex-wrap gap-3">
          <Button>Primary action</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="outline">Outline</Button>
          <Badge tone="success">Approved</Badge>
          <Badge tone="warning">Pending</Badge>
          <Badge tone="danger">Blocked</Badge>
        </div>
      </Section>
      <div className="grid gap-4 md:grid-cols-3">
        <MetricCard label="Achats" value="84" caption="Demandes actives" tone="brand" icon={<IconPurchase />} />
        <MetricCard label="Stock" value="91%" caption="Disponibilite" tone="success" icon={<IconWarehouse />} />
        <MetricCard label="Finance" value="42 kEUR" caption="Paiements dus" tone="info" icon={<IconFinance />} />
      </div>
    </div>
  );
}

export function BusinessIcons() {
  const icons = [
    ["Achats", <IconPurchase />],
    ["Stock", <IconWarehouse />],
    ["Pharmacie", <IconPharmacy />],
    ["Finance", <IconFinance />],
    ["Comptabilite", <IconAccounting />],
    ["Bailleurs", <IconDonor />],
    ["Audit", <IconAudit />],
    ["Rapport", <IconReport />],
    ["Utilisateurs", <IconUsers />]
  ];

  return (
    <div className="grid gap-4 md:grid-cols-3">
      {icons.map(([label, icon]) => (
        <Card key={label} className="flex items-center gap-3">
          {icon}
          <span className="font-semibold text-slate-800">{label}</span>
        </Card>
      ))}
    </div>
  );
}

export function FormControls() {
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card>
        <h2 className="mb-4 text-xl font-semibold text-slate-900">Form controls</h2>
        <div className="space-y-4">
          <InputField label="Nom du produit" name="name" value="" onChange={() => {}} placeholder="Saisir le nom" help="Nom du produit tel que present dans la base." />
          <SelectField
            label="Domaine"
            name="domain"
            value=""
            onChange={() => {}}
            options={[
              { value: "procurement", label: "Achats" },
              { value: "warehouse", label: "Stock" },
              { value: "pharmacy", label: "Pharmacie" }
            ]}
          />
          <TextareaField label="Description" name="description" value="" onChange={() => {}} placeholder="Détails du produit, usage et stockage" rows={4} />
        </div>
      </Card>
      <Card>
        <h2 className="mb-4 text-xl font-semibold text-slate-900">Statuses</h2>
        <div className="space-y-3">
          <StatusPill label="Approuvé" tone="success" />
          <StatusPill label="A traiter" tone="warning" />
          <StatusPill label="Rejeté" tone="danger" />
          <StatusPill label="Info" tone="info" />
        </div>
      </Card>
      <Card>
        <h2 className="mb-4 text-xl font-semibold text-slate-900">Design tokens</h2>
        <div className="space-y-3 text-sm text-slate-700">
          <div className="rounded-2xl border border-slate-200 p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Brand</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <span className="h-9 w-16 rounded-xl bg-brand-500 text-white flex items-center justify-center text-xs">500</span>
              <span className="h-9 w-16 rounded-xl bg-brand-100 text-slate-900 flex items-center justify-center text-xs">100</span>
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Semantic</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <span className="h-9 w-16 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs">Success</span>
              <span className="h-9 w-16 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center text-xs">Warning</span>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}

export function PageTemplates() {
  return (
    <div className="space-y-8">
      <DashboardPageTemplate
        title="Dashboard Template"
        description="Template pour vues executives et terrain."
        metrics={<MetricCard label="KPI" value="94%" caption="Score conformité" tone="success" />}
      >
        <Section title="Zone analytique">Contenu dashboard.</Section>
      </DashboardPageTemplate>

      <ListPageTemplate title="List Template" description="Template pour listes filtrables." filters={<span className="text-sm text-slate-600">Filtres</span>}>
        <Card>Table enterprise.</Card>
      </ListPageTemplate>

      <ReportPageTemplate title="Report Template" description="Template pour rapports bailleurs et exports.">
        <Card>Rapport structure.</Card>
      </ReportPageTemplate>

      <TabPageTemplate
        title="Tab Template"
        description="Template pour vues multi-onglets."
        tabs={[
          { key: "overview", label: "Synthese" },
          { key: "audit", label: "Audit" }
        ]}
        activeKey="overview"
      >
        Contenu onglet.
      </TabPageTemplate>

      <StepPageTemplate
        title="Step Template"
        description="Template pour assistants et workflows sequentiels."
        steps={["Draft", "Submitted", "Reviewed", "Approved"]}
        currentStep={1}
      >
        Contenu etape.
      </StepPageTemplate>

      <ModalPageTemplate
        title="Modal Template"
        description="Template pour validation d'actions sensibles."
        modalTitle="Confirmer la transition"
        modalDescription="Cette action sera historisee."
        modalActions={<Button>Confirmer</Button>}
      >
        Contenu modal.
      </ModalPageTemplate>

      <DataTablePageTemplate
        title="DataTable Template"
        description="Template pour listes enterprise."
        columns={[
          { key: "reference", label: "Reference" },
          { key: "status", label: "Statut" }
        ]}
        rows={[
          { id: 1, reference: "PO-2026-001", status: "Approved" },
          { id: 2, reference: "GRN-2026-002", status: "Pending" }
        ]}
        tableActions={<Button variant="outline">Exporter</Button>}
      />
    </div>
  );
}
