import { Bell, ChartNoAxesColumn, LayoutGrid, ListTodo, MessageSquare, TableProperties, UsersRound } from "lucide-react";

const panels = [
  ["Work List", ListTodo, "No task source is connected."],
  ["Developer Total Earning", ChartNoAxesColumn, "No earnings source is connected."],
  ["Travel Different Countries", ChartNoAxesColumn, "No travel metrics are connected."],
  ["Mutual Friends", UsersRound, "No contact source is connected."],
  ["Notification", Bell, "No notification source is connected."],
  ["Recent Comments", MessageSquare, "No comment source is connected."],
  ["Recent Messages", MessageSquare, "No message source is connected."],
  ["Order", TableProperties, "No order source is connected."],
  ["Currency Trading", ChartNoAxesColumn, "No currency data source is connected."],
  ["Feedback", MessageSquare, "No feedback source is connected."],
  ["Social Profile", UsersRound, "No social account is connected."],
  ["Poll", ListTodo, "No poll is configured."],
  ["Browser Status", ChartNoAxesColumn, "No browser analytics source is connected."],
];

function WidgetPanel({ title, icon: Icon, children, className = "" }) {
  return (
    <section aria-labelledby={`widget-${title.toLowerCase().replaceAll(" ", "-")}`} className={`min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.025)] ${className}`}>
      <header className="flex min-h-14 items-center justify-between gap-3 border-b border-slate-100 px-5 py-3">
        <h2 id={`widget-${title.toLowerCase().replaceAll(" ", "-")}`} className="text-base font-semibold text-slate-700">{title}</h2>
        {Icon ? <Icon size={17} className="shrink-0 text-violet-600" aria-hidden="true" /> : null}
      </header>
      <div className="p-5">{children}</div>
    </section>
  );
}

function EmptyWidget({ children }) {
  return <p className="flex min-h-28 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 text-center text-sm leading-6 text-slate-500">{children}</p>;
}

export function WidgetAppPage() {
  return (
    <main className="min-w-0 space-y-6">
      <header className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-400">Widgets / Gull</p>
          <h1 className="mt-1 text-[28px] font-normal tracking-tight text-slate-700">App</h1>
        </div>
        <span className="inline-flex items-center gap-2 rounded-sm border border-violet-100 bg-violet-50 px-3 py-2 text-xs font-medium text-violet-800">
          <LayoutGrid size={14} aria-hidden="true" />État des sources de widgets
        </span>
      </header>

      <div className="grid min-w-0 gap-5 xl:grid-cols-3">
        <WidgetPanel title="Projects" icon={TableProperties} className="xl:col-span-1">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[28rem] border-collapse text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th scope="col" className="px-3 py-3">Developer</th><th scope="col" className="px-3 py-3">Name</th><th scope="col" className="px-3 py-3">Priority</th><th scope="col" className="px-3 py-3">Budget</th></tr></thead>
              <tbody><tr><td colSpan={4} className="px-3 py-10 text-center text-sm text-slate-500">No project data is connected.</td></tr></tbody>
            </table>
          </div>
        </WidgetPanel>

        {panels.slice(0, 2).map(([title, Icon, empty]) => <WidgetPanel key={title} title={title} icon={Icon}><EmptyWidget>{empty}</EmptyWidget></WidgetPanel>)}

        <WidgetPanel title="Travel Different Countries" icon={ChartNoAxesColumn}>
          <div className="grid gap-3 sm:grid-cols-2"><EmptyWidget>No country totals are available.</EmptyWidget><EmptyWidget>No travel metrics are connected.</EmptyWidget></div>
        </WidgetPanel>

        {panels.slice(3, 4).map(([title, Icon, empty]) => <WidgetPanel key={title} title={title} icon={Icon}><EmptyWidget>{empty}</EmptyWidget></WidgetPanel>)}

        {panels.slice(4).map(([title, Icon, empty]) => <WidgetPanel key={title} title={title} icon={Icon}><EmptyWidget>{empty}</EmptyWidget></WidgetPanel>)}
      </div>

      <p className="text-xs leading-5 text-slate-500">Widget structure follows the Gull page. Project, task, contact, finance, social, and analytics content remains empty until a real LIBRARY data source is connected.</p>
    </main>
  );
}
