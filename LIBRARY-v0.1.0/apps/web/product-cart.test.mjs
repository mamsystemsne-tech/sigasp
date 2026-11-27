import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { cartItemAddSchema, cartItemUpdateSchema, cartItemIdSchema } from "./lib/products/cart-validation.js";

const webRoot = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(webRoot, "../..");

test("cart validation accepts only product UUIDs and bounded positive quantities", () => {
  assert.equal(cartItemAddSchema.safeParse({ productId: "d2719b44-5a86-4ceb-937c-b4a9e90aca1f" }).success, true);
  assert.equal(cartItemAddSchema.safeParse({ productId: "not-a-uuid", ownerId: "ADMIN" }).success, false);
  assert.equal(cartItemUpdateSchema.safeParse({ quantity: 1 }).success, true);
  for (const quantity of [0, -1, 1.5, 100, "2"]) {
    assert.equal(cartItemUpdateSchema.safeParse({ quantity }).success, false);
  }
  assert.equal(cartItemIdSchema.safeParse("bad-id").success, false);
});

test("cart data and mutations are scoped to the authenticated owner and owned products", async () => {
  const [service, collectionRoute, itemRoute, schema, migration] = await Promise.all([
    readFile(path.join(webRoot, "lib/products/cart-data.js"), "utf8"),
    readFile(path.join(webRoot, "app/api/cart/route.js"), "utf8"),
    readFile(path.join(webRoot, "app/api/cart/items/[id]/route.js"), "utf8"),
    readFile(path.join(webRoot, "prisma/schema.prisma"), "utf8"),
    readFile(path.join(webRoot, "prisma/migrations/20261111180000_cart_items/migration.sql"), "utf8"),
  ]);

  assert.match(service, /getRequestSessionUser/);
  assert.match(service, /ownerId: user\.id, product: \{ ownerId: user\.id \}/);
  assert.match(service, /where: \{ id: productId, ownerId \}/);
  assert.match(service, /where: \{ id, ownerId, product: \{ ownerId \} \}/);
  assert.match(service, /isolationLevel: "Serializable"/);
  for (const route of [collectionRoute, itemRoute]) {
    assert.match(route, /hasTrustedOrigin/);
    assert.match(route, /getRequestSessionUser/);
    assert.match(route, /Cache-Control/);
  }
  assert.match(schema, /model CartItem \{/);
  assert.match(schema, /@@unique\(\[ownerId, productId\]\)/);
  assert.match(migration, /cart_items_quantity_range_check/);
  assert.match(migration, /BETWEEN 1 AND 99/);
  assert.match(migration, /ON DELETE CASCADE/);
});

test("cart and checkout are linked to Gull routes but explicitly omit unpriced commerce and payments", async () => {
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));
  const cart = matrix.routes.find((route) => route.source_route === "/cart");
  const checkout = matrix.routes.find((route) => route.source_route === "/checkout");
  const detail = await readFile(path.join(webRoot, "components/products/ProductDetailView.jsx"), "utf8");
  const panel = await readFile(path.join(webRoot, "components/products/ProductCartPanel.jsx"), "utf8");
  const review = await readFile(path.join(webRoot, "components/products/CheckoutReview.jsx"), "utf8");

  for (const route of [cart, checkout]) {
    assert.equal(route.status, "migrated-partial-owner-scoped-cart-items-no-price-order-payment-contract");
  }
  assert.match(detail, /AddProductToCartButton/);
  assert.match(panel, /Modifier la quantité|Retirer/);
  assert.match(panel, /Prix et total non calculés/);
  assert.match(review, /Commande non finalisable/);
  assert.match(review, /Aucun montant, formulaire bancaire ou commande payée n’est créé/);
  assert.doesNotMatch(review, /<input|PayPal|Bitcoin|\$\s?\d/i);
});
