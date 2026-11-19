CREATE TABLE IF NOT EXISTS inventory.item (
 item_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 sku varchar(80) UNIQUE NOT NULL,
 name text NOT NULL,
 stockable boolean NOT NULL DEFAULT true
);
CREATE TABLE IF NOT EXISTS inventory.stock_movement (
 movement_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 item_id uuid NOT NULL REFERENCES inventory.item(item_id),
 movement_type varchar(40) NOT NULL,
 quantity numeric(18,4) NOT NULL CHECK(quantity <> 0),
 unit_cost numeric(18,6),
 occurred_at timestamptz NOT NULL DEFAULT now(),
 source_type varchar(60),
 source_id uuid
);
