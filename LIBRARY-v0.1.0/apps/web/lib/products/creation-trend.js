export function summarizeProductCreationTrend(products, now = new Date()) {
  const year = now.getUTCFullYear();
  const through = now.getTime();
  const monthlyCounts = Array(12).fill(0);

  for (const product of products) {
    const createdAt = product?.createdAt;
    if (!(createdAt instanceof Date) || Number.isNaN(createdAt.getTime()) || createdAt.getTime() > through || createdAt.getUTCFullYear() !== year) continue;
    monthlyCounts[createdAt.getUTCMonth()] += 1;
  }

  return { year, monthlyCounts, total: monthlyCounts.reduce((sum, count) => sum + count, 0) };
}

export function selectProductTrendRange(monthlyCounts, fromMonth, toMonth) {
  if (!Array.isArray(monthlyCounts) || monthlyCounts.length !== 12) return [];
  const start = Math.max(0, Math.min(11, Math.floor(Number(fromMonth) || 0)));
  const end = Math.max(start, Math.max(0, Math.min(11, Math.floor(Number(toMonth) || 0))));
  return monthlyCounts.slice(start, end + 1).map((count, offset) => ({ month: start + offset, count }));
}
