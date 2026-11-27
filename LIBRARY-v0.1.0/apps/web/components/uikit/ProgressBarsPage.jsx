const tones = {
  primaire: "#663399",
  succès: "#287c2d",
  information: "#003473",
  avertissement: "#ffc107",
  danger: "#c62828",
};

const values = [10, 25, 50, 75, 100];
const simpleValues = [0, 25, 50, 75, 100];
const labeledValues = [25, 50, 75, 100];
const segments = [
  [[10, "primaire"], [25, "succès"], [50, "information"]],
  [[20, "avertissement"], [35, "primaire"], [40, "danger"]],
  [[15, "succès"], [25, "information"], [30, "avertissement"]],
  [[20, "avertissement"], [20, "primaire"], [50, "danger"]],
  [[15, "succès"], [25, "information"], [30, "avertissement"]],
];

function Panel({ title, description, children }) {
  return <section className="min-w-0 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
    <h2 className="mb-4 text-sm font-semibold text-slate-700">{title}</h2>
    {description ? <p className="mb-4 text-xs leading-5 text-slate-600">{description}</p> : null}
    {children}
  </section>;
}

function Track({ children, label }) {
  return <div className="flex h-5 min-w-0 overflow-hidden rounded bg-slate-100" role="group" aria-label={label}>{children}</div>;
}

function Bar({ value, tone = "primaire", label, striped = false, animated = false, children }) {
  return <div
    className={`flex h-full min-w-0 items-center justify-center overflow-hidden ${value > 0 ? "px-1" : "p-0"} text-[11px] font-semibold ${tone === "avertissement" ? "text-slate-900" : "text-white"} ${striped ? "gull-progress-striped" : ""} ${animated ? "gull-progress-animated" : ""}`}
    style={{ width: `${value}%`, backgroundColor: tones[tone] }}
    role="progressbar"
    aria-label={label}
    aria-valuemin={0}
    aria-valuemax={100}
    aria-valuenow={value}
  >{children}</div>;
}

function ProgressList({ items, label, showLabels = false, striped = false, animated = false }) {
  return <div className="space-y-3">
    {items.map(([value, tone], index) => <Track key={`${value}-${tone}-${index}`} label={`${label} ${index + 1}`}>
      <Bar value={value} tone={tone} label={`${label} : ${value} %`} striped={striped} animated={animated}>{showLabels ? `${value}%` : null}</Bar>
    </Track>)}
  </div>;
}

export function ProgressBarsPage() {
  const defaultBars = simpleValues.map((value) => [value, "primaire"]);
  const labeledBars = labeledValues.map((value) => [value, "primaire"]);
  const colorBars = values.map((value, index) => [value, ["primaire", "succès", "information", "avertissement", "danger"][index]]);

  return <main className="mx-auto w-full max-w-7xl space-y-6">
    <header className="border-b border-slate-200 pb-4">
      <p className="text-xs font-medium text-slate-400">UI Kit / Indicateurs</p>
      <h1 className="mt-1 text-[26px] font-normal tracking-tight text-slate-700">Barres de progression</h1>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">Exemples visuels de valeurs fixes, sans progression de tâche réelle.</p>
    </header>

    <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
      <Panel title="Barres simples"><ProgressList items={defaultBars} label="Barre simple" /></Panel>
      <Panel title="Barres avec valeur" description="Ajouter une valeur dans chaque barre permet d’indiquer le niveau d’avancement."><ProgressList items={labeledBars} label="Barre étiquetée" showLabels /></Panel>
      <Panel title="Couleurs sémantiques" description="Les couleurs donnent un repère visuel à chaque niveau."><ProgressList items={colorBars} label="Barre colorée" /></Panel>
      <Panel title="Valeurs étiquetées et couleurs" description="Les valeurs restent visibles sur les barres colorées."><ProgressList items={colorBars} label="Barre colorée étiquetée" showLabels /></Panel>
      <Panel title="Barres segmentées" description="Plusieurs valeurs peuvent composer une même barre.">
        <div className="space-y-3">
          {segments.map((group, index) => <Track key={index} label={`Barre segmentée ${index + 1}`}>
            {group.map(([value, tone], segmentIndex) => <Bar key={segmentIndex} value={value} tone={tone} label={`Segment ${segmentIndex + 1} : ${value} %`} striped={index === 4}>{index === 0 ? null : `${value}%`}</Bar>)}
          </Track>)}
        </div>
      </Panel>
      <Panel title="Rayures" description="Les bandes donnent une texture visuelle aux barres."><ProgressList items={colorBars} label="Barre rayée" showLabels striped /></Panel>
      <Panel title="Rayures animées" description="L’animation des bandes respecte la préférence de réduction des mouvements du navigateur."><ProgressList items={colorBars} label="Barre animée" showLabels striped animated /></Panel>
      <Panel title="Tailles de largeur" description="Les largeurs utilitaires illustrent des niveaux de 10 à 100 pour cent.">
        <ProgressList items={colorBars} label="Largeur illustrative" showLabels striped animated />
      </Panel>
    </div>
    <p className="border-t border-slate-200 pt-4 text-xs text-slate-400">Référence Gull : progressbar.html · valeurs d’exemple uniquement</p>
  </main>;
}
