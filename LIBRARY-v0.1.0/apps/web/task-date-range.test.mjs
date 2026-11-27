import test from "node:test";
import assert from "node:assert/strict";
import { getTaskUpdatedAtRange } from "./lib/tasks/date-range.js";
import { taskListQuerySchema } from "./lib/tasks/validation.js";

test("task date filters use UTC day, ISO week, month, and year boundaries", () => {
  const now = new Date("2026-11-05T12:30:00.000Z");
  const date = (value) => new Date(value);

  assert.deepEqual(getTaskUpdatedAtRange("TODAY", now), {
    gte: date("2026-11-05T00:00:00.000Z"), lt: now,
  });
  assert.deepEqual(getTaskUpdatedAtRange("YESTERDAY", now), {
    gte: date("2026-11-04T00:00:00.000Z"), lt: date("2026-11-05T00:00:00.000Z"),
  });
  assert.deepEqual(getTaskUpdatedAtRange("THIS_WEEK", now), {
    gte: date("2026-11-02T00:00:00.000Z"), lt: now,
  });
  assert.deepEqual(getTaskUpdatedAtRange("THIS_MONTH", now), {
    gte: date("2026-11-01T00:00:00.000Z"), lt: now,
  });
  assert.deepEqual(getTaskUpdatedAtRange("THIS_YEAR", now), {
    gte: date("2026-01-01T00:00:00.000Z"), lt: now,
  });
  assert.equal(getTaskUpdatedAtRange(undefined, now), undefined);
});

test("task API accepts only the supported date filter options", () => {
  for (const dateRange of ["TODAY", "YESTERDAY", "THIS_WEEK", "THIS_MONTH", "THIS_YEAR"]) {
    assert.equal(taskListQuerySchema.safeParse({ dateRange }).success, true);
  }
  assert.equal(taskListQuerySchema.safeParse({ dateRange: "LAST_DECADE" }).success, false);
});
