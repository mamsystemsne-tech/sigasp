const millisecondsPerDay = 24 * 60 * 60 * 1000;

export function getTaskUpdatedAtRange(range, now = new Date()) {
  if (!range) return undefined;

  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  let start;
  let end = now;

  switch (range) {
    case "TODAY":
      start = today;
      break;
    case "YESTERDAY":
      start = new Date(today.getTime() - millisecondsPerDay);
      end = today;
      break;
    case "THIS_WEEK": {
      const daysSinceMonday = (today.getUTCDay() + 6) % 7;
      start = new Date(today.getTime() - daysSinceMonday * millisecondsPerDay);
      break;
    }
    case "THIS_MONTH":
      start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1));
      break;
    case "THIS_YEAR":
      start = new Date(Date.UTC(today.getUTCFullYear(), 0, 1));
      break;
    default:
      return undefined;
  }

  return { gte: start, lt: end };
}
