import AppLayout from "../layouts/AppLayout";
import { Badge, Button, Card, EmptyState, EnrichedDataTable, MetricCard, ModalFrame, Section, Stepper, Tabs } from "../design-system";
import { IconAccounting, IconCompliance, IconDonor, IconFinance, IconPharmacy, IconPurchase, IconWarehouse, IconWorkflow } from "../design-system/icons";

export function DesignSystemShowcasePage() {
  return (
    <AppLayout title="SIGASP Design Language" description="Maison de composants, templates et identité visuelle de la plateforme.">
      <div className="space-y-6">
        <Section title="Identité visuelle" description="Palette, composants et language de communication cohérents dans tout le produit.">
          <div className="flex flex-wrap gap-3">
            <Badge tone="success">Design System</Badge>
            <Badge tone="info">Storybook ready</Badge>
            <Badge tone="warning">Offline first</Badge>
            <Badge tone="danger">WCAG ready</Badge>
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <Card className="bg-brand-50">Primary</Card>
            <Card className="bg-emerald-50">Success</Card>
            <Card className="bg-amber-50">Warning</Card>
            <Card className="bg-rose-50">Error</Card>
          </div>
        </Section>

        <Section title="Composants" description="Boutons, cartes, badges et états d’interface prêts à l’emploi.">
          <div className="flex flex-wrap gap-3">
            <Button variant="primary">Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="outline">Outline</Button>
            <Button variant="ghost">Ghost</Button>
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <MetricCard label="Achats" value="124" tone="info" icon={<IconPurchase />} />
            <MetricCard label="Stock" value="3.7k" tone="success" icon={<IconWarehouse />} />
            <MetricCard label="Pharmacie" value="82" tone="warning" icon={<IconPharmacy />} />
            <MetricCard label="Finance" value="€ 42k" tone="brand" icon={<IconFinance />} />
          </div>
        </Section>

        <Section title="Icônes métier" description="Jeu d’icônes de base couvrant achats, stock, pharmacie, finance, compta, bailleurs et workflow.">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <Card className="flex items-center gap-3"><IconPurchase /> <span>Achats</span></Card>
            <Card className="flex items-center gap-3"><IconWarehouse /> <span>Stock</span></Card>
            <Card className="flex items-center gap-3"><IconPharmacy /> <span>Pharmacie</span></Card>
            <Card className="flex items-center gap-3"><IconFinance /> <span>Finance</span></Card>
            <Card className="flex items-center gap-3"><IconAccounting /> <span>Comptabilité</span></Card>
            <Card className="flex items-center gap-3"><IconDonor /> <span>Bailleurs</span></Card>
            <Card className="flex items-center gap-3"><IconCompliance /> <span>Conformité</span></Card>
            <Card className="flex items-center gap-3"><IconWorkflow /> <span>Workflow</span></Card>
          </div>
        </Section>

        <Section title="Patterns de navigation" description="Onglets, étapes et surfaces modales pour les workflows enterprise.">
          <Tabs
            activeKey="workflow"
            tabs={[
              { key: "list", label: "Liste" },
              { key: "workflow", label: "Workflow" },
              { key: "audit", label: "Audit" }
            ]}
          />
          <div className="mt-4">
            <Stepper steps={["Brouillon", "Soumis", "Revise", "Approuve", "Execute", "Clos"]} current={2} />
          </div>
        </Section>

        <Section title="DataTable enrichie" description="Tableau standard pour les listes métier, rapports et queues de validation.">
          <EnrichedDataTable
            columns={[
              { key: "reference", label: "Reference" },
              { key: "domain", label: "Domaine" },
              { key: "status", label: "Statut", render: (value) => <Badge tone={value === "Approuve" ? "success" : "warning"}>{value}</Badge> }
            ]}
            rows={[
              { id: 1, reference: "PR-2026-014", domain: "Achats", status: "Soumis" },
              { id: 2, reference: "PAY-2026-088", domain: "Finance", status: "Approuve" }
            ]}
            actions={<Button variant="outline">Exporter</Button>}
          />
        </Section>

        <Section title="Modal enterprise" description="Surface de validation pour actions sensibles, approbations et conflits offline.">
          <ModalFrame
            title="Validation de workflow"
            description="Confirmer une action qui produira un evenement d'audit et une transition historisee."
            actions={<Button>Confirmer</Button>}
          >
            <p className="text-sm leading-6 text-slate-600">
              Le contenu modal reste structure autour des tokens SDL et des controles transverses SIGASP.
            </p>
          </ModalFrame>
        </Section>

        <EmptyState title="Templates prêts à être répliqués" description="Liste, formulaire, onglet, stepper, modal, datatable, tableau de bord, workflow et rapport partagent désormais la même logique de composition." action={<Button variant="secondary">Voir la doc Storybook</Button>} />
      </div>
    </AppLayout>
  );
}
