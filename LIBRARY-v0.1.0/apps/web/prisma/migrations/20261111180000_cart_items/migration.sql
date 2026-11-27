CREATE TABLE "cart_items" (
    "id" UUID NOT NULL,
    "owner_id" TEXT NOT NULL,
    "product_id" UUID NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "cart_items_quantity_range_check" CHECK ("quantity" BETWEEN 1 AND 99),
    CONSTRAINT "cart_items_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "cart_items_owner_id_product_id_key" ON "cart_items"("owner_id", "product_id");
CREATE INDEX "cart_items_owner_id_updated_at_idx" ON "cart_items"("owner_id", "updated_at");

ALTER TABLE "cart_items"
ADD CONSTRAINT "cart_items_owner_id_fkey"
FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "cart_items"
ADD CONSTRAINT "cart_items_product_id_fkey"
FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;
