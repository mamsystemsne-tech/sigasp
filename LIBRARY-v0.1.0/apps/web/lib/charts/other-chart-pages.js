export const otherChartPages = {
  chartjs: {
    title: "Graphiques Chart.js",
    library: "Chart.js",
    source: "charts.chartsjs.html",
    sourceKind: "canvas",
    columns: "lg:grid-cols-2",
    panels: ["Ventes sur six mois", "Ventes et revenus sur six mois", "Barres multiples", "Barres simples", "Barres horizontales", "Graphique combiné", "Radar", "Anneau", "Camembert", "Aire polaire"],
  },
  echarts: {
    title: "Graphiques ECharts",
    library: "ECharts",
    source: "charts.echarts.html",
    sourceKind: "div",
    columns: "lg:grid-cols-2",
    panels: ["Ventes de l’année", "Ventes par pays", "Ligne simple", "Lignes multiples", "Barres simples", "Barres multiples", "Barres multiples · 2", "Barres avec zoom", "Anneau simple", "Jauge", "Aire simple", "Aire empilée", "Aire empilée avec pointeur", "Aire pleine", "Camembert simple", "Camembert empilé", "Bulles"],
  },
  "toast-ui": {
    title: "Graphiques Toast UI",
    library: "Toast UI Chart",
    source: "charts.toastUi.html",
    sourceKind: "div",
    columns: "lg:grid-cols-2",
    panels: ["Barres simples", "Barres avec valeurs négatives"],
  },
};
