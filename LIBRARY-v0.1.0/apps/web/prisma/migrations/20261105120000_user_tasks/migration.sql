CREATE TYPE "TaskPriority" AS ENUM ('BLOCKER', 'HIGH', 'NORMAL', 'LOW');
CREATE TYPE "TaskStatus" AS ENUM ('OPEN', 'ON_HOLD', 'RESOLVED', 'DUPLICATE', 'INVALID', 'WONT_FIX', 'CLOSED');

CREATE TABLE "tasks" (
    "id" UUID NOT NULL,
    "owner_id" TEXT NOT NULL,
    "description" VARCHAR(500) NOT NULL,
    "priority" "TaskPriority" NOT NULL DEFAULT 'NORMAL',
    "status" "TaskStatus" NOT NULL DEFAULT 'OPEN',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tasks_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "tasks_owner_id_status_updated_at_idx" ON "tasks"("owner_id", "status", "updated_at");

ALTER TABLE "tasks" ADD CONSTRAINT "tasks_owner_id_fkey"
    FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
