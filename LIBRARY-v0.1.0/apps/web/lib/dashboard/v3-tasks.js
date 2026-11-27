export function summarizeOwnedTasks(statusCounts) {
  const counts = new Map(statusCounts.map(({ status, count }) => [status, count]));
  const total = statusCounts.reduce((sum, item) => sum + item.count, 0);
  const completed = (counts.get("RESOLVED") ?? 0) + (counts.get("CLOSED") ?? 0);
  return {
    total,
    completed,
    active: total - completed,
    completionPercent: total ? Math.round((completed * 100) / total) : null,
  };
}
