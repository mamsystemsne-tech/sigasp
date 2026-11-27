import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const service = await readFile(new URL("./lib/inbox/dashboard-messages.js", import.meta.url), "utf8");
const panel = await readFile(new URL("./components/dashboard/DashboardInboxMessagesPanel.jsx", import.meta.url), "utf8");
const page = await readFile(new URL("./app/(protected)/dashboard/v2/page.js", import.meta.url), "utf8");
const source = await readFile(new URL("../../TEMPLATE/gull/html/src/dashboard.v2.html", import.meta.url), "utf8");

test("dashboard inbox selection is limited to received messages for the active user", () => {
  assert.match(service, /where:\s*\{ recipientId: user\.id \}/);
  assert.match(service, /take: limit/);
  assert.match(service, /subject: true,\s*readAt: true,\s*createdAt: true/);
  assert.match(service, /sender: \{ select: \{ name: true \} \}/);
  assert.match(service, /if \(!user\) return \[\]/);
});

test("Dashboard V2 maps only real inbox events from Gull's mixed notification panel", () => {
  assert.match(source, /You have 9 pending Tasks/);
  assert.match(source, /Traffic Overloaded/);
  assert.match(page, /getOwnedDashboardInboxMessages\(\)/);
  assert.match(page, /<Panel title="Messages reçus">\s*<DashboardInboxMessagesPanel messages=\{inboxMessages\}/);
  assert.doesNotMatch(page, /Panel title="Notification"/);
});

test("inbox summary exposes unread state and links to the real inbox", () => {
  assert.match(panel, /!message\.readAt/);
  assert.match(panel, /Non lu/);
  assert.match(panel, /Link href="\/inbox"/);
  assert.doesNotMatch(panel, /Traffic Overloaded|New Order Received|Server Up!/);
});
