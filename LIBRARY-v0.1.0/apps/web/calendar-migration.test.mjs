import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { eventCreateSchema, eventPatchSchema, eventRangeSchema } from "./lib/calendar/validation.js";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");

test("calendar event validation rejects empty titles, invalid ranges and incomplete patches", () => {
  const validEvent = {
    title: "  Reading group  ",
    startsAt: "2026-10-20T09:00:00.000Z",
    endsAt: "2026-10-20T10:00:00.000Z",
  };
  assert.equal(eventCreateSchema.parse(validEvent).title, "Reading group");
  assert.equal(eventCreateSchema.safeParse({ ...validEvent, title: " " }).success, false);
  assert.equal(eventCreateSchema.safeParse({ ...validEvent, endsAt: validEvent.startsAt }).success, false);
  assert.equal(eventPatchSchema.safeParse({}).success, false);
  assert.equal(eventRangeSchema.safeParse({ from: validEvent.endsAt, to: validEvent.startsAt }).success, false);
});

test("calendar persistence is owned by a user and cascades on account deletion", async () => {
  const schema = await readFile(path.join(root, "prisma/schema.prisma"), "utf8");
  const migration = await readFile(path.join(root, "prisma/migrations/20261019203000_calendar_events/migration.sql"), "utf8");
  assert.match(schema, /model CalendarEvent/);
  assert.match(schema, /owner\s+User\s+@relation\(fields: \[ownerId\], references: \[id\], onDelete: Cascade\)/);
  assert.match(migration, /FOREIGN KEY \("owner_id"\) REFERENCES "users"\("id"\)\s+ON DELETE CASCADE/);
});

test("calendar routes require a server session and scope every event query to its owner", async () => {
  const collection = await readFile(path.join(root, "app/api/calendar/events/route.js"), "utf8");
  const item = await readFile(path.join(root, "app/api/calendar/events/[id]/route.js"), "utf8");
  assert.match(collection, /getRequestSessionUser/);
  assert.match(collection, /ownerId: user\.id/);
  assert.match(collection, /\.\.\.\(to \? \{ startsAt: \{ lt: new Date\(to\) \} \} : \{\}\)/);
  assert.match(collection, /\.\.\.\(from \? \{ endsAt: \{ gt: new Date\(from\) \} \} : \{\}\)/);
  assert.match(collection, /hasTrustedOrigin/);
  assert.match(item, /ownerId: userId/);
  assert.match(item, /hasTrustedOrigin/);
  assert.match(item, /status: 404/);
});

test("calendar route follows Gull's event panel, month/week/day controls and drag templates", async () => {
  const page = await readFile(path.join(root, "app/(protected)/calendar/page.js"), "utf8");
  const component = await readFile(path.join(root, "components/calendar/CalendarPage.jsx"), "utf8");
  const source = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/calendar.html"), "utf8");
  const alternateSource = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/calendar-two.html"), "utf8");
  const script = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/assets/js/calendar.script.js"), "utf8");
  assert.match(page, /CalendarPage/);
  assert.match(component, /"month", "Mois"/);
  assert.match(component, /"week", "Semaine"/);
  assert.match(component, /"day", "Jour"/);
  assert.match(component, /onDragStart/);
  assert.match(component, /onDrop/);
  assert.match(component, /onPointerDown=\{\(pointerEvent\) => handleEventPointerDown/);
  assert.match(component, /onPointerMove=\{handleEventPointerMove\}/);
  assert.match(component, /onPointerUp=\{handleEventPointerUp\}/);
  assert.match(component, /setPointerCapture/);
  assert.match(component, /elementFromPoint\(event\.clientX, event\.clientY\)/);
  assert.match(component, /data-calendar-date=/);
  assert.match(component, /function eventOverlapsDay\(event, date\)/);
  assert.match(component, /event\.endsAt\) > dayStart/);
  assert.match(component, /async function resizeEvent\(eventId, date\)/);
  assert.match(component, /drag\.action === "resize"/);
  assert.match(component, /Redimensionner \$\{event\.title\}/);
  assert.match(component, /Déplacer par glissement, activer pour modifier/);
  assert.match(component, /faites glisser sa poignée de fin pour le redimensionner/i);
  assert.match(component, /application\/x-library-calendar-template/);
  assert.doesNotMatch(component, /eventDragType|draggable=\{[^}]*event/);
  assert.match(component, /async function moveEvent/);
  assert.match(component, /function handleDragOver/);
  assert.match(component, /dropEffect = "copy"/);
  assert.match(component, /method: "PATCH"/);
  assert.match(component, /nextStart\.setFullYear/);
  assert.match(component, /dialogError && <p role="alert"/);
  assert.match(component, /api\/calendar\/events/);
  assert.match(source, /create_event_wrap/);
  assert.match(alternateSource, /<h1>Calendar<\/h1>/);
  for (const template of ["Hello World", "Go to Shopping", "Payment schedule", "Rent Due"]) {
    assert.ok(alternateSource.includes(template), `calendar-two is missing the Gull event template ${template}`);
    assert.ok(component.includes(template), `LIBRARY calendar is missing the matching event template ${template}`);
  }
  assert.match(alternateSource, /Create new event/);
  assert.match(script, /droppable: true/);
  assert.match(script, /editable: true/);
  assert.match(script, /agendaWeek/);
  assert.match(script, /agendaDay/);
});

test("calendar navigation is enabled and the migration matrix points to the new route", async () => {
  const shell = await readFile(path.join(root, "components/layout/AppShell.jsx"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));
  assert.match(shell, /label: "Calendrier", href: "\/calendar", icon: CalendarDays, migrated: true/);
  const calendar = matrix.routes.find((route) => route.source_route === "/calendar");
  assert.match(calendar.source_reference, /TEMPLATE\/gull\/html\/src\/calendar\.html/);
  assert.ok(calendar.additional_source_references?.includes("TEMPLATE/gull/html/src/calendar-two.html"));
  assert.equal(calendar.target_reference, "apps/web/app/(protected)/calendar/page.js");
});
