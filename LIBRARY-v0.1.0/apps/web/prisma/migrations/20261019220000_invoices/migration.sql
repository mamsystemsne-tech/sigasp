CREATE TABLE "invoices" (
    "id" UUID NOT NULL,
    "owner_id" TEXT NOT NULL,
    "number" VARCHAR(64) NOT NULL,
    "client" VARCHAR(255) NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "subtotal" DECIMAL(12,2),
    "tax_amount" DECIMAL(12,2),
    "line_items" JSONB,
    "bill_from_name" VARCHAR(255),
    "bill_from_email" VARCHAR(320),
    "bill_from_address" TEXT,
    "bill_from_phone" VARCHAR(40),
    "bill_to_email" VARCHAR(320),
    "bill_to_address" TEXT,
    "bill_to_phone" VARCHAR(40),
    "status" VARCHAR(32) NOT NULL DEFAULT 'draft',
    "issued_on" DATE NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "invoices_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "invoices_owner_id_number_key" ON "invoices"("owner_id", "number");
CREATE INDEX "invoices_owner_id_status_created_at_idx" ON "invoices"("owner_id", "status", "created_at");

ALTER TABLE "invoices"
ADD CONSTRAINT "invoices_owner_id_fkey"
FOREIGN KEY ("owner_id") REFERENCES "users"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
