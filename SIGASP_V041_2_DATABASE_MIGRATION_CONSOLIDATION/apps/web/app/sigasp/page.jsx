import Link from 'next/link';
import { StatCard } from '@/components/ui/StatCard';
import { PageHeader } from '@/components/ui/PageHeader';

export default function SigaspHome() {
  return <div className="space-y-6">
    <PageHeader title="SIGASP" subtitle="Achats, stocks, paiements et traçabilité opérationnelle." />
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      <StatCard title="Demandes d'achat" value="12" detail="À traiter" />
      <StatCard title="Commandes" value="8" detail="En cours" />
      <StatCard title="Réceptions" value="5" detail="Cette période" />
      <StatCard title="Écritures" value="24" detail="À contrôler" />
    </div>
    <div className="grid gap-4 lg:grid-cols-2">
      {[
        ['/sigasp/achats/demandes','Achats','Demandes, validation et commandes'],
        ['/sigasp/stocks','Stocks','Réceptions, mouvements, CUMP/FIFO/FEFO'],
        ['/sigasp/finance','Finance & comptabilité','Événements et journal SYSCOHADA révisé'],
        ['/sigasp/audit','Audit & traçabilité','Événements d’audit et contrôles']
      ].map(([href,title,detail]) => <Link key={href} href={href} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
        <h2 className="font-semibold text-slate-900">{title}</h2><p className="mt-1 text-sm text-slate-600">{detail}</p>
      </Link>)}
    </div>
  </div>;
}