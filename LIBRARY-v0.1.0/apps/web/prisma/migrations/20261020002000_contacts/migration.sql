CREATE TABLE "contacts" (
    "id" UUID NOT NULL,
    "owner_id" TEXT NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "email" VARCHAR(320),
    "status" VARCHAR(16) NOT NULL DEFAULT 'offline',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "contacts_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "contacts_status_check" CHECK ("status" IN ('online', 'offline', 'away'))
);

CREATE INDEX "contacts_owner_id_name_id_idx" ON "contacts"("owner_id", "name", "id");

ALTER TABLE "contacts"
ADD CONSTRAINT "contacts_owner_id_fkey"
FOREIGN KEY ("owner_id") REFERENCES "users"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
