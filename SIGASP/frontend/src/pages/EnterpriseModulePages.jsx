import {
  Badge,
  Button,
  Card,
  MetricCard,
  ReportPageTemplate,
  Section,
  WorkflowPageTemplate
} from "../design-system";
import {
  IconAccounting,
  IconAnalytics,
  IconCash,
  IconCompliance,
  IconCrm,
  IconDonor,
  IconInvoice,
  IconNotification,
  IconPharmacy,
  IconProgram,
  IconPurchase,
  IconSales,
  IconWarehouse
} from "../design-system/icons";

const workflowSteps = ["Draft", "Submitted", "Reviewed", "Approved", "Executed", "Closed"];

const moduleDefinitions = {
  crm: {
    title: "CRM",
    description: "Gestion des organisations partenaires, contacts, opportunites et relations institutionnelles.",
    icon: IconCrm,
    tone: "info",
    metrics: [
      ["Partenaires", "128", "Organisations suivies"],
      ["Contacts", "642", "Points focaux qualifies"],
      ["Actions", "37", "Relances ouvertes"]
    ],
    capabilities: ["Segmentation partenaires", "Historique des interactions", "Qualification des opportunites", "Documents relationnels"],
    records: ["ONG partenaire - Due diligence a jour", "Ministere sante - Convention en revision", "Fournisseur cadre - Evaluation annuelle"]
  },
  pharmacy: {
    title: "Pharmacie",
    description: "Pilotage des produits pharmaceutiques, lots, peremptions, chaine du froid et produits controles.",
    icon: IconPharmacy,
    tone: "success",
    metrics: [
      ["Lots actifs", "1 284", "FEFO obligatoire"],
      ["Alerte froid", "4", "Sites a verifier"],
      ["Peremptions", "27", "Lots sous 90 jours"]
    ],
    capabilities: ["Traçabilite lots", "Gestion FEFO", "Chaine du froid", "Produits narcotiques"],
    records: ["Amoxicilline 500mg - lot AMX-24-071", "Vaccin RR - sonde temperature a valider", "Moustiquaires - distribution programme"]
  },
  sales: {
    title: "Sales",
    description: "Suivi des ventes, devis clients, commandes sortantes et engagements commerciaux.",
    icon: IconSales,
    tone: "warning",
    metrics: [
      ["Devis", "46", "En negociation"],
      ["Commandes", "18", "A preparer"],
      ["CA prevu", "82 kEUR", "Projection mensuelle"]
    ],
    capabilities: ["Devis client", "Commande sortante", "Reservation stock", "Facturation associee"],
    records: ["Devis DV-2026-014 - Programme nutrition", "Commande CL-2026-088 - expedition planifiee", "Client institutionnel - paiement attendu"]
  },
  invoicing: {
    title: "Invoicing",
    description: "Emission, validation et suivi des factures clients et fournisseurs.",
    icon: IconInvoice,
    tone: "brand",
    metrics: [
      ["Factures", "213", "Exercice courant"],
      ["A valider", "19", "Workflow finance"],
      ["En retard", "8", "Relance requise"]
    ],
    capabilities: ["Cycle facture", "Taxes et retenues", "Rapprochement paiement", "Export comptable"],
    records: ["FAC-2026-1021 - en validation", "FAC-2026-1008 - paiement partiel", "Avoir AV-2026-004 - approuve"]
  },
  cash: {
    title: "Cash Management",
    description: "Gestion de caisse, banques, avances terrain, rapprochements et controles de tresorerie.",
    icon: IconCash,
    tone: "success",
    metrics: [
      ["Caisses", "12", "Sites actifs"],
      ["Avances", "31", "Justification attendue"],
      ["Ecarts", "2", "A investiguer"]
    ],
    capabilities: ["Livre de caisse", "Avances operationnelles", "Rapprochement bancaire", "Separation des roles"],
    records: ["Caisse Bamako - cloture journaliere", "Avance terrain AVT-438 - pieces attendues", "Compte banque EUR - rapprochement J+1"]
  },
  accounting: {
    title: "Accounting",
    description: "Comptabilite generale et analytique, ecritures, journaux, plans bailleurs et clotures.",
    icon: IconAccounting,
    tone: "info",
    metrics: [
      ["Ecritures", "4 821", "Mois courant"],
      ["A lettrer", "74", "Comptes tiers"],
      ["Cloture", "86%", "Controle mensuel"]
    ],
    capabilities: ["Plan comptable", "Axes analytiques", "Lettrage", "Exports auditables"],
    records: ["Journal achats - controle TVA", "Axe bailleur ECHO - ventilation", "Cloture juin - justification comptes"]
  },
  donor: {
    title: "Donor Management",
    description: "Gestion des bailleurs, conventions, budgets affectes, restrictions et obligations de reporting.",
    icon: IconDonor,
    tone: "warning",
    metrics: [
      ["Bailleurs", "24", "Portefeuille actif"],
      ["Grants", "58", "Conventions ouvertes"],
      ["Rapports dus", "11", "Sous 30 jours"]
    ],
    capabilities: ["Conventions bailleurs", "Restrictions budgetaires", "Calendrier reporting", "Audit trail bailleur"],
    records: ["Grant GFFO-2026-03 - rapport trimestriel", "UNICEF - budget pharmacie", "ECHO - controle eligibilite depenses"]
  },
  compliance: {
    title: "Compliance",
    description: "Controle conformite, workflow, audit, documents obligatoires et exceptions.",
    icon: IconCompliance,
    tone: "danger",
    metrics: [
      ["Score", "94%", "Conformite globale"],
      ["Exceptions", "6", "A traiter"],
      ["Audits", "14", "En cours"]
    ],
    capabilities: ["Regles de conformite", "Pistes d'audit", "Revues documentaires", "Plans de remediation"],
    records: ["Achat sans trois devis - justification requise", "Piece fournisseur expiree", "Controle segregation roles OK"]
  },
  analytics: {
    title: "Analytics",
    description: "KPI enterprise, tableaux de bord, tendances operationnelles et analyses bailleurs.",
    icon: IconAnalytics,
    tone: "brand",
    metrics: [
      ["KPIs", "42", "Actifs"],
      ["Dashboards", "9", "Publies"],
      ["Exports", "128", "Derniers 30 jours"]
    ],
    capabilities: ["KPI operationnels", "Analyse budget-stock", "Export CSV/PDF", "Indicateurs bailleurs"],
    records: ["Budget consomme par programme", "Stock critique multi-entrepots", "Delai moyen achat-reception"]
  },
  programs: {
    title: "Program Management",
    description: "Pilotage des programmes, activites, sites, beneficiaires et consommations terrain.",
    icon: IconProgram,
    tone: "info",
    metrics: [
      ["Programmes", "17", "Actifs"],
      ["Sites", "93", "Operationnels"],
      ["Demandes", "41", "A traiter"]
    ],
    capabilities: ["Planification programme", "Sites et beneficiaires", "Consommation terrain", "Lien budget-stock"],
    records: ["Nutrition Sahel - distribution mensuelle", "Clinique mobile - demande stock", "WASH - rapport activite terrain"]
  },
  notifications: {
    title: "Notifications",
    description: "Centre de notifications, escalades workflow, alertes metier et messages offline.",
    icon: IconNotification,
    tone: "warning",
    metrics: [
      ["Non lues", "32", "Tous modules"],
      ["Escalades", "7", "Workflow"],
      ["Sync", "5", "Operations terrain"]
    ],
    capabilities: ["Notifications workflow", "Alertes stock et budget", "Escalades RBAC", "File offline"],
    records: ["Approbation commande requise", "Lot expirant a isoler", "Sync terrain en erreur"]
  },
  procurement: {
    title: "Procurement Workspace",
    description: "Vue consolidee du cycle demande, RFQ, offres, commandes et receptions.",
    icon: IconPurchase,
    tone: "brand",
    metrics: [
      ["Demandes", "84", "Cycle actif"],
      ["RFQ", "23", "En consultation"],
      ["Commandes", "39", "A suivre"]
    ],
    capabilities: ["Demande d'achat", "RFQ et analyse offres", "Commande", "Reception controlee"],
    records: ["PR-2026-091 - soumis", "RFQ-2026-022 - trois offres recues", "PO-2026-140 - reception partielle"]
  },
  supplyChain: {
    title: "Supply Chain",
    description: "Pilotage bout en bout approvisionnement, transport, entreposage et distribution.",
    icon: IconWarehouse,
    tone: "success",
    metrics: [
      ["Flux actifs", "63", "Multi-sites"],
      ["Retards", "5", "Transport"],
      ["OTIF", "91%", "Livraison conforme"]
    ],
    capabilities: ["Plan de distribution", "Transferts", "Transport", "Suivi reception-stock"],
    records: ["Route Bamako-Kayes - depart planifie", "Transfert WH-2026-018 - en transit", "Distribution district - confirmee"]
  }
};

function ModuleWorkspace({ definition }) {
  const Icon = definition.icon;

  return (
    <ReportPageTemplate
      title={definition.title}
      description={definition.description}
      actions={
        <>
          <Button variant="secondary">Exporter</Button>
          <Button>Nouvelle entree</Button>
        </>
      }
    >
      <div className="grid gap-4 md:grid-cols-3">
        {definition.metrics.map(([label, value, caption]) => (
          <MetricCard key={label} label={label} value={value} caption={caption} tone={definition.tone} icon={<Icon />} />
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr,0.8fr]">
        <Section title="Capacites metier" description="Surface fonctionnelle ciblee pour le domaine, a relier aux use cases applicatifs.">
          <div className="grid gap-3 md:grid-cols-2">
            {definition.capabilities.map((capability) => (
              <Card key={capability} className="flex items-center gap-3">
                <span className="rounded-2xl bg-brand-50 p-2 text-brand-700">
                  <Icon />
                </span>
                <span className="text-sm font-semibold text-slate-800">{capability}</span>
              </Card>
            ))}
          </div>
        </Section>

        <Section title="Controles transverses" description="Chaque ecran reste aligne avec RBAC, audit, workflow et offline sync.">
          <div className="space-y-3">
            {["RBAC applique", "Audit event requis", "Workflow compatible", "Offline sync prepare"].map((item) => (
              <div key={item} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3">
                <span className="text-sm font-medium text-slate-700">{item}</span>
                <Badge tone="success">Actif</Badge>
              </div>
            ))}
          </div>
        </Section>
      </div>

      <Section title="Liste de travail" description="Exemple de structure liste enterprise avec statut, proprietaire et prochain controle.">
        <div className="overflow-hidden rounded-[24px] border border-slate-200 bg-white">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-[0.16em] text-slate-500">
              <tr>
                <th className="px-4 py-3">Element</th>
                <th className="px-4 py-3">Workflow</th>
                <th className="px-4 py-3">Responsable</th>
                <th className="px-4 py-3">Controle</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {definition.records.map((record, index) => (
                <tr key={record}>
                  <td className="px-4 py-4 font-medium text-slate-900">{record}</td>
                  <td className="px-4 py-4"><Badge tone={index === 0 ? "warning" : "info"}>{workflowSteps[index + 1]}</Badge></td>
                  <td className="px-4 py-4 text-slate-600">Role domaine</td>
                  <td className="px-4 py-4 text-slate-600">Audit + RLS</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </ReportPageTemplate>
  );
}

export function WorkflowEnginePage() {
  return (
    <WorkflowPageTemplate title="Workflow Engine" description="Definitions, instances, etapes, transitions, actions et historique.">
      <Section title="Cycle standard" description="Cycle enterprise commun a tous les documents SIGASP.">
        <div className="grid gap-3 md:grid-cols-3">
          {workflowSteps.map((step, index) => (
            <Card key={step}>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Etape {index + 1}</p>
              <p className="mt-2 text-lg font-semibold text-slate-900">{step}</p>
              <p className="mt-2 text-sm text-slate-600">Transition historisee, approbation RBAC et evenement audit.</p>
            </Card>
          ))}
        </div>
      </Section>
      <Section title="Moteur" description="Objets techniques attendus pour les prochains use cases.">
        <div className="space-y-3">
          {["workflow_definitions", "workflow_instances", "workflow_steps", "workflow_transitions", "workflow_actions", "workflow_history", "workflow_assignments"].map((table) => (
            <div key={table} className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-800">
              {table}
            </div>
          ))}
        </div>
      </Section>
    </WorkflowPageTemplate>
  );
}

export const CrmPage = () => <ModuleWorkspace definition={moduleDefinitions.crm} />;
export const PharmacyPage = () => <ModuleWorkspace definition={moduleDefinitions.pharmacy} />;
export const SalesPage = () => <ModuleWorkspace definition={moduleDefinitions.sales} />;
export const InvoicingPage = () => <ModuleWorkspace definition={moduleDefinitions.invoicing} />;
export const CashManagementPage = () => <ModuleWorkspace definition={moduleDefinitions.cash} />;
export const AccountingPage = () => <ModuleWorkspace definition={moduleDefinitions.accounting} />;
export const DonorManagementPage = () => <ModuleWorkspace definition={moduleDefinitions.donor} />;
export const CompliancePage = () => <ModuleWorkspace definition={moduleDefinitions.compliance} />;
export const AnalyticsPage = () => <ModuleWorkspace definition={moduleDefinitions.analytics} />;
export const ProgramManagementPage = () => <ModuleWorkspace definition={moduleDefinitions.programs} />;
export const NotificationsPage = () => <ModuleWorkspace definition={moduleDefinitions.notifications} />;
export const ProcurementWorkspacePage = () => <ModuleWorkspace definition={moduleDefinitions.procurement} />;
export const SupplyChainPage = () => <ModuleWorkspace definition={moduleDefinitions.supplyChain} />;
