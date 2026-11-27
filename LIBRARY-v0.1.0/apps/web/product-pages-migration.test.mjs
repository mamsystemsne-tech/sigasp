import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const project = path.resolve(root, "../..");
const routes = [
  ["/products", "product-list.html", "products/page.js", "catalog"],
  ["/product/[id]", "product-detail.html", "product/[id]/page.js", "detail"],
  ["/cart", "product-cart.html", "cart/page.js", "cart"],
  ["/checkout", "checkout.html", "checkout/page.js", "checkout"],
];

test("each product workflow screen has a distinct protected Gull route", async () => {
  const matrix = JSON.parse(await readFile(path.join(project, "docs/migration/route-matrix.json"), "utf8"));
  const layout = await readFile(path.join(root, "app/(protected)/layout.js"), "utf8");
  const cart = await readFile(path.join(root, "components/products/ProductCartPanel.jsx"), "utf8");
  const checkout = await readFile(path.join(root, "components/products/CheckoutReview.jsx"), "utf8");
  assert.match(layout, /getRequestSessionUser/);
  assert.match(cart, /Aucun prix de démonstration n’est repris/);
  assert.match(checkout, /Aucun montant, formulaire bancaire ou commande payée n’est créé/);

  for (const [route, source, page, variant] of routes) {
    const reference = `apps/web/app/(protected)/${page}`;
    const pageSource = await readFile(path.join(root, "app", "(protected)", page), "utf8");
    const original = await readFile(path.join(project, `TEMPLATE/gull/html/src/${source}`), "utf8");
    const row = matrix.routes.find((entry) => entry.source_route === route);
    assert.ok(original.length > 10000, `source inspected: ${source}`);
    if (route === "/products") assert.match(pageSource, /<ProductCatalogPage/);
    else if (route === "/product/[id]") assert.match(pageSource, /<ProductDetailView/);
    else if (route === "/cart") assert.match(pageSource, /<ProductCartPanel/);
    else assert.match(pageSource, /<CheckoutReview/);
    assert.doesNotMatch(pageSource, /TEMPLATE\//);
    assert.ok(row, `missing matrix route ${route}`);
    assert.equal(row.source_reference, `TEMPLATE/gull/html/src/${source}`);
    assert.equal(row.target_reference, reference);
    assert.equal(row.status, ["/products", "/product/[id]"].includes(route)
      ? "migrated-partial-owner-scoped-product-catalog-price-contract-pending"
      : "migrated-partial-owner-scoped-cart-items-no-price-order-payment-contract");
  }
});

test("catalog and detail read only the authenticated owner's historical product fields", async () => {
  const schema = await readFile(path.join(root, "prisma/schema.prisma"), "utf8");
  const data = await readFile(path.join(root, "lib/products/data.js"), "utf8");
  const migration = await readFile(path.join(root, "prisma/migrations/20261106150000_products/migration.sql"), "utf8");
  const catalog = await readFile(path.join(root, "components/products/ProductCatalogPage.jsx"), "utf8");
  const detail = await readFile(path.join(root, "components/products/ProductDetailView.jsx"), "utf8");
  const cartButton = await readFile(path.join(root, "components/products/AddProductToCartButton.jsx"), "utf8");
  const listPage = await readFile(path.join(root, "app/(protected)/products/page.js"), "utf8");
  const detailPage = await readFile(path.join(root, "app/(protected)/product/[id]/page.js"), "utf8");
  assert.match(schema, /model Product \{/);
  assert.match(migration, /"owner_id" TEXT NOT NULL/);
  assert.match(migration, /FOREIGN KEY \("owner_id"\) REFERENCES "users"\("id"\)/);
  assert.match(migration, /ON DELETE CASCADE ON UPDATE CASCADE/);
  assert.match(data, /where: \{ ownerId: user\.id \}/);
  assert.match(data, /where: \{ id, ownerId: user\.id \}/);
  assert.match(data, /UUID\.test\(id\)/);
  assert.match(listPage, /getOwnedProducts/);
  assert.match(detailPage, /getOwnedProduct\(id\)/);
  assert.match(detailPage, /notFound\(\)/);
  assert.match(catalog, /Aucun produit dans votre catalogue/);
  assert.match(catalog, /href=\{`\/product\/\$\{product\.id\}`\}/);
  assert.match(detail, /Prix et médias vérifiés indisponibles/);
  assert.match(detail, /AddProductToCartButton/);
  assert.match(cartButton, /fetch\("\/api\/cart"/);
});

test("checkout reviews the real cart but avoids personal details, payment data, and demo amounts", async () => {
  const source = await readFile(path.join(root, "components/products/CheckoutReview.jsx"), "utf8");
  assert.doesNotMatch(source, /<input|\$\s?\d|card number|PayPal|Bitcoin/i);
  assert.match(source, /Le catalogue ne définit pas les prix, la devise, les règles de livraison ni un fournisseur de paiement/);
});
