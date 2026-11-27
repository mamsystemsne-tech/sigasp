const DAY_MS = 24 * 60 * 60 * 1000;

function utcDate(year, month, day = 1) {
  return new Date(Date.UTC(year, month, day));
}

function amountToCents(amount) {
  const value = typeof amount?.toFixed === "function" ? amount.toFixed(2) : String(amount);
  const match = /^(-?)(\d+)(?:\.(\d{1,2}))?$/.exec(value);
  if (!match) throw new TypeError("Invoice amounts must be decimal values with at most two places.");
  const cents = BigInt(match[2]) * 100n + BigInt((match[3] ?? "").padEnd(2, "0"));
  return match[1] ? -cents : cents;
}

function getPreviousWeekRange(now) {
  const currentWeekStart = utcDate(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - ((now.getUTCDay() + 6) % 7));
  return { start: new Date(currentWeekStart.getTime() - 7 * DAY_MS), end: currentWeekStart };
}

function getPreviousMonthRange(now) {
  const end = utcDate(now.getUTCFullYear(), now.getUTCMonth());
  return { start: utcDate(end.getUTCFullYear(), end.getUTCMonth() - 1), end };
}

function isWithin(date, range) {
  return date >= range.start && date < range.end;
}

export function summarizePaidInvoiceSales(invoices, now = new Date()) {
  const yearStart = utcDate(now.getUTCFullYear(), 0);
  const nextYearStart = utcDate(now.getUTCFullYear() + 1, 0);
  const previousMonth = getPreviousMonthRange(now);
  const previousWeek = getPreviousWeekRange(now);
  const months = Array.from({ length: 12 }, (_, month) => ({ month, cents: 0n, count: 0 }));
  let yearCents = 0n;
  let previousMonthCents = 0n;
  let previousWeekCents = 0n;
  let yearCount = 0;
  let previousMonthCount = 0;
  let previousWeekCount = 0;

  for (const invoice of invoices) {
    if (invoice.status !== "paid") continue;
    const issuedOn = new Date(invoice.issuedOn);
    const cents = amountToCents(invoice.amount);
    if (isWithin(issuedOn, { start: yearStart, end: nextYearStart }) && issuedOn <= now) {
      yearCents += cents;
      months[issuedOn.getUTCMonth()].cents += cents;
      months[issuedOn.getUTCMonth()].count += 1;
      yearCount += 1;
    }
    if (isWithin(issuedOn, previousMonth)) {
      previousMonthCents += cents;
      previousMonthCount += 1;
    }
    if (isWithin(issuedOn, previousWeek)) {
      previousWeekCents += cents;
      previousWeekCount += 1;
    }
  }

  return {
    year: now.getUTCFullYear(),
    currentMonth: now.getUTCMonth(),
    yearCents,
    yearCount,
    previousMonthCents,
    previousMonthCount,
    previousWeekCents,
    previousWeekCount,
    monthlyCents: months.map(({ month, cents, count }) => ({ month, cents, count })),
  };
}

export function getPaidInvoiceQueryRange(now = new Date()) {
  const yearStart = utcDate(now.getUTCFullYear(), 0);
  const previousMonthStart = getPreviousMonthRange(now).start;
  const previousWeekStart = getPreviousWeekRange(now).start;
  return new Date(Math.min(yearStart.getTime(), previousMonthStart.getTime(), previousWeekStart.getTime()));
}
