export const apexChartPages = {
  area: {
    title: "Graphiques en aires",
    source: "charts.apexAreaCharts.html",
    columns: "lg:grid-cols-2",
    panels: ["Zone simple", "Zone spline", "Chronologie", "Zone avec valeurs négatives", "Zone empilée", "Valeurs manquantes ou nulles"],
  },
  bar: {
    title: "Graphiques à barres",
    source: "charts.apexBarCharts.html",
    columns: "lg:grid-cols-2",
    panels: ["Barres simples", "Barres groupées", "Barres empilées", "Barres avec valeurs négatives", "Barres avec étiquettes", "Barres à motifs"],
  },
  bubble: {
    title: "Graphiques à bulles",
    source: "charts.apexBubbleCharts.html",
    columns: "lg:grid-cols-2",
    panels: ["Bulles simples", "Bulles en 3D"],
  },
  candlestick: {
    title: "Graphiques en chandeliers",
    source: "charts.apexCandleStickCharts.html",
    columns: "grid-cols-1",
    panels: ["Chandeliers"],
  },
  column: {
    title: "Graphiques en colonnes",
    source: "charts.apexColumnCharts.html",
    columns: "lg:grid-cols-2",
    panels: ["Colonnes simples", "Colonnes avec étiquettes", "Colonnes empilées", "Colonnes avec valeurs négatives", "Colonnes réparties"],
  },
  mix: {
    title: "Graphiques combinés",
    source: "charts.apexMixCharts.html",
    columns: "lg:grid-cols-2",
    panels: ["Ligne et colonnes", "Plusieurs axes Y", "Ligne et aire", "Ligne, colonnes et aire"],
  },
  "pie-donut": {
    title: "Graphiques circulaires",
    source: "charts.apexPieDonutCharts.html",
    columns: "lg:grid-cols-2",
    panels: ["Camembert", "Anneau", "Camembert monochrome", "Anneau dégradé", "Anneau à motifs", "Camembert avec image"],
  },
  "radial-bar": {
    title: "Graphiques radiaux",
    source: "charts.apexRadialBarCharts.html",
    columns: "sm:grid-cols-2 lg:grid-cols-3",
    panels: ["Barre radiale", "Barres radiales multiples", "Cercle à angle personnalisé", "Barre radiale dégradée", "Barre radiale avec image", "Jauge angulaire", "Demi-jauge"],
  },
  scatter: {
    title: "Graphiques de dispersion",
    source: "charts.apexScatterCharts.html",
    columns: "lg:grid-cols-2",
    panels: ["Nuage de points", "Nuage de points chronologique"],
  },
  sparkline: {
    title: "Mini-graphiques",
    source: "charts.apexSparklineCharts.html",
    columns: "sm:grid-cols-2 lg:grid-cols-4",
    panels: Array.from({ length: 11 }, (_, index) => `Mini-graphique ${index + 1}`),
  },
};
