export function getInvoiceSalesZoomMonths({ annualSales, sixMonthSales }, windowSize) {
  if (windowSize === 6) return sixMonthSales?.months ?? [];
  if (!annualSales?.monthlyCents) return [];

  return annualSales.monthlyCents
    .filter(({ month }) => month <= annualSales.currentMonth)
    .map((month) => ({ ...month, year: annualSales.year }));
}
