import { TableProperties } from "lucide-react";

const variants = [
  { title: "Basic Table", tone: "light" },
  { title: "Basic Dark Table", tone: "dark" },
  { title: "Striped rows", tone: "striped" },
  { title: "Dark Striped Table", tone: "dark-striped" },
  { title: "Light Bordered Table", tone: "bordered" },
  { title: "Dark Bordered Table", tone: "dark-bordered" },
  { title: "Light Borderless Table", tone: "borderless" },
  { title: "Dark Borderless Table", tone: "dark-borderless" },
  { title: "Light Hoverable Table", tone: "hover" },
  { title: "Dark Hoverable Table", tone: "dark-hover" },
  { title: "Light Small Table", tone: "compact" },
  { title: "Dark Small Table", tone: "dark-compact" },
  { title: "Light Table With Contextual classes", tone: "contextual" },
  { title: "Dark Table With Background", tone: "dark-background" },
  { title: "Light Table Caption", tone: "caption" },
  { title: "Dark Table With Caption", tone: "dark-caption" },
  { title: "Light Responsive Table", tone: "responsive" },
  { title: "Dark Responsive Table", tone: "dark-responsive" },
];

function tableClasses(tone) {
  const dark = tone.startsWith("dark");
  const compact = tone.includes("compact");
  const spacing = compact ? "px-2 py-1.5" : "px-3 py-2.5";
  const table = dark ? "bg-slate-800 text-slate-100" : "bg-white text-slate-700";
  const head = dark ? "bg-slate-900 text-slate-100" : "bg-slate-50 text-slate-600";
  const border = tone.includes("bordered") ? (dark ? "border border-slate-600" : "border border-slate-200") : "";
  const lines = tone.includes("borderless") ? "" : dark ? "divide-y divide-slate-700" : "divide-y divide-slate-100";
  const stripes = tone.includes("striped") ? (dark ? "odd:bg-slate-800 even:bg-slate-700" : "odd:bg-white even:bg-slate-50") : "";
  const hover = tone.includes("hover") ? (dark ? "hover:bg-slate-700" : "hover:bg-violet-50") : "";
  return { dark, spacing, table, head, border, lines, stripes, hover };
}

function TableVariant({ title, tone }) {
  const styles = tableClasses(tone);
  const columns = ["#", "Name", "Date", "Value", "Status"];

  return (
    <section aria-labelledby={`table-style-${tone}`} className={`min-w-0 overflow-hidden rounded-xl border ${styles.dark ? "border-slate-700 bg-slate-800" : "border-slate-200 bg-white"} shadow-[0_2px_8px_rgba(0,0,0,0.025)]`}>
      <header className={`border-b px-5 py-4 ${styles.dark ? "border-slate-700" : "border-slate-100"}`}>
        <h2 id={`table-style-${tone}`} className={`text-base font-semibold ${styles.dark ? "text-slate-100" : "text-slate-700"}`}>{title}</h2>
      </header>
      <div className="overflow-x-auto p-4">
        <table className={`w-full min-w-[34rem] border-collapse text-left text-sm ${styles.table} ${styles.border}`}>
          {tone.includes("caption") ? <caption className={`caption-bottom px-3 py-2 text-left text-xs ${styles.dark ? "text-slate-300" : "text-slate-500"}`}>Tableau de démonstration ; aucune donnée métier connectée.</caption> : null}
          <thead className={styles.head}>
            <tr>{columns.map((column) => <th key={column} scope="col" className={`${styles.spacing} font-semibold ${styles.border}`}>{column}</th>)}</tr>
          </thead>
          <tbody className={styles.lines}>
            <tr className={`${styles.stripes} ${styles.hover}`}>
              <td colSpan={columns.length} className={`${styles.spacing} text-center text-sm ${styles.dark ? "text-slate-300" : "text-slate-500"}`}>Aucune donnée à afficher.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function TableStylesPage() {
  return (
    <main className="min-w-0 space-y-6">
      <header className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-400">Tables / Présentation</p>
          <h1 className="mt-1 text-[28px] font-normal tracking-tight text-slate-700">Tableaux HTML</h1>
        </div>
        <span className="inline-flex items-center gap-2 rounded-sm border border-violet-100 bg-violet-50 px-3 py-2 text-xs font-medium text-violet-800"><TableProperties size={14} aria-hidden="true" />Styles Gull</span>
      </header>

      <aside className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">Galerie de styles uniquement. Les lignes fictives de produits et de commandes de la référence sont supprimées ; aucune source de données n’est connectée.</aside>

      <div className="grid min-w-0 gap-5 xl:grid-cols-2">
        {variants.map((variant) => <TableVariant key={variant.tone} {...variant} />)}
      </div>
    </main>
  );
}
