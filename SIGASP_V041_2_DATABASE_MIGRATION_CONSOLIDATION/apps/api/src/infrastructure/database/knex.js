const knex = require("knex");
const db = knex(require("../../../knexfile"));

async function ensureRuntimeCompatibility() {
  try {
    await db.raw('create extension if not exists "pgcrypto"');

    const tables = [
      ["users", `create table if not exists users (
        id uuid primary key default gen_random_uuid(),
        username varchar(255) not null unique,
        password_hash text not null,
        active boolean not null default true,
        created_at timestamptz not null default now(),
        updated_at timestamptz not null default now()
      )`],
      ["purchase_requests", `create table if not exists purchase_requests (
        id uuid primary key default gen_random_uuid(),
        status varchar(30) not null default 'DRAFT',
        reference varchar(255) not null unique,
        description text,
        created_at timestamptz not null default now(),
        updated_at timestamptz not null default now()
      )`],
      ["inventory_layers", `create table if not exists inventory_layers (
        id serial primary key,
        sku varchar(255) not null,
        quantity_remaining numeric(14,3) not null default 0,
        unit_cost numeric(18,4) not null default 0,
        expires_at timestamptz,
        created_at timestamptz not null default now(),
        updated_at timestamptz not null default now()
      )`],
      ["inventory_movements", `create table if not exists inventory_movements (
        id serial primary key,
        sku varchar(255) not null,
        type varchar(50) not null,
        quantity numeric(14,3) not null,
        unit_cost numeric(18,4) not null default 0,
        created_at timestamptz not null default now()
      )`],
      ["accounting_rules", `create table if not exists accounting_rules (
        id serial primary key,
        event_type varchar(255) not null unique,
        journal_code varchar(50),
        debit_account varchar(50),
        credit_account varchar(50),
        active boolean not null default true,
        created_at timestamptz not null default now()
      )`],
      ["journal_entries", `create table if not exists journal_entries (
        id serial primary key,
        reference varchar(255),
        event_type varchar(255),
        journal_code varchar(50),
        amount numeric(18,4) not null default 0,
        created_at timestamptz not null default now()
      )`],
      ["journal_lines", `create table if not exists journal_lines (
        id serial primary key,
        entry_id integer references journal_entries(id) on delete cascade,
        account_code varchar(50),
        debit numeric(18,4) not null default 0,
        credit numeric(18,4) not null default 0
      )`],
      ["purchase_orders", `create table if not exists purchase_orders (
        id serial primary key,
        reference varchar(255) not null unique,
        supplier_code varchar(255) not null,
        status varchar(30) not null default 'DRAFT',
        created_at timestamptz not null default now(),
        updated_at timestamptz not null default now()
      )`],
      ["purchase_order_lines", `create table if not exists purchase_order_lines (
        id serial primary key,
        purchase_order_id integer references purchase_orders(id) on delete cascade,
        sku varchar(255) not null,
        quantity_ordered numeric(14,3) not null,
        quantity_received numeric(14,3) not null default 0,
        unit_price numeric(18,4) not null
      )`],
      ["goods_receipts", `create table if not exists goods_receipts (
        id serial primary key,
        reference varchar(255) not null unique,
        purchase_order_id integer references purchase_orders(id),
        status varchar(30) not null default 'POSTED',
        created_at timestamptz not null default now(),
        updated_at timestamptz not null default now()
      )`],
      ["goods_receipt_lines", `create table if not exists goods_receipt_lines (
        id serial primary key,
        goods_receipt_id integer references goods_receipts(id) on delete cascade,
        sku varchar(255),
        quantity_received numeric(14,3),
        unit_cost numeric(18,4)
      )`],
      ["audit_events", `create table if not exists audit_events (
        id serial primary key,
        actor_id varchar(255),
        action varchar(255) not null,
        entity_type varchar(255) not null,
        entity_id varchar(255),
        before_state text,
        after_state text,
        created_at timestamptz not null default now(),
        updated_at timestamptz not null default now()
      )`]
    ];

    for (const [tableName, createSql] of tables) {
      const exists = await db.schema.hasTable(tableName);
      if (!exists) {
        await db.raw(createSql);
      }
    }
  } catch (error) {
    console.warn("Runtime DB compatibility bootstrap failed:", error.message);
  }
}

ensureRuntimeCompatibility();

module.exports = db;
module.exports.ensureRuntimeCompatibility = ensureRuntimeCompatibility;
