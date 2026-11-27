const palettes = {
  monochrome: ["#1e1b4b", "#312e81", "#4338ca", "#4f46e5", "#6366f1", "#818cf8", "#a5b4fc", "#c7d2fe"],
  gradient: ["#4c1d95", "#6d28d9", "#7c3aed", "#8b5cf6", "#a78bfa", "#c4b5fd", "#ddd6fe", "#ede9fe"],
  pattern: ["#0f766e", "#0d9488", "#14b8a6", "#2dd4bf", "#5eead4", "#99f6e4", "#a7f3d0", "#ccfbf1"],
};

export function ProductCategoryPieChart({ summary, variant = "monochrome" }) {
  if (!summary?.total) {
    return <div role="status" className="flex min-h-56 items-center justify-center rounded-sm bg-slate-50 px-4 text-center text-sm text-slate-500">Aucun produit dans le catalogue.</div>;
  }

  const palette = palettes[variant] ?? palettes.monochrome;
  let current = 0;
  const stops = summary.categories.map(({ count }, index) => {
    const start = current;
    current += (count / summary.total) * 100;
    return `${palette[index % palette.length]} ${start}% ${current}%`;
  });
  const categoryBackground = `conic-gradient(${stops.join(", ")})`;
  const background = variant === "pattern-donut"
    ? `repeating-conic-gradient(#ffffffb3 0deg 2deg, transparent 2deg 12deg), ${categoryBackground}`
    : categoryBackground;
  const isDonut = variant.endsWith("donut");

  return <div className="grid min-w-0 gap-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:items-center">
    <div role="img" aria-label={`Répartition de ${summary.total} produits par catégorie`} className="relative mx-auto size-52 rounded-full border border-slate-100" style={{ background }}>
      {isDonut && <div aria-hidden="true" className="absolute inset-[28%] flex flex-col items-center justify-center rounded-full bg-white text-center"><strong className="text-2xl text-slate-800">{summary.total}</strong><span className="text-[10px] text-slate-500">produits</span></div>}
    </div>
    <ul className="max-h-64 space-y-3 overflow-y-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700" aria-label="Catégories de produits" tabIndex={summary.categories.length > 5 ? 0 : undefined}>
      {summary.categories.map(({ category, count }, index) => <li key={category} className="flex items-center justify-between gap-3 text-sm">
        <span className="inline-flex min-w-0 items-center gap-2 text-slate-600"><span className="size-3 shrink-0 rounded-sm" style={{ backgroundColor: palette[index % palette.length] }} aria-hidden="true" /><span className="break-words">{category}</span></span>
        <strong className="shrink-0 text-slate-800">{count}</strong>
      </li>)}
    </ul>
    <table className="sr-only"><caption>Produits par catégorie</caption><thead><tr><th scope="col">Catégorie</th><th scope="col">Produits</th></tr></thead><tbody>
      {summary.categories.map(({ category, count }) => <tr key={category}><th scope="row">{category}</th><td>{count}</td></tr>)}
    </tbody><tfoot><tr><th scope="row">Total</th><td>{summary.total}</td></tr></tfoot></table>
  </div>;
}
