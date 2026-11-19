CREATE TABLE IF NOT EXISTS inventory.item (
    item_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    sku varchar(80) UNIQUE NOT NULL,
    name text NOT NULL,
    stockable boolean NOT NULL DEFAULT true,
    active boolean NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS inventory.stock_movement (
    movement_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id uuid NOT NULL REFERENCES org.entity(entity_id),
    item_id uuid NOT NULL REFERENCES inventory.item(item_id),
    site_id uuid REFERENCES org.site(site_id),
    movement_type varchar(40) NOT NULL,
    quantity numeric(18,4) NOT NULL CHECK(quantity <> 0),
    unit_cost numeric(18,6),
    occurred_at timestamptz NOT NULL DEFAULT now(),
    source_type varchar(60),
    source_id uuid
);

CREATE TABLE IF NOT EXISTS inventory.inventory_policy (
    entity_id uuid PRIMARY KEY REFERENCES org.entity(entity_id),
    accounting_inventory_method varchar(20) NOT NULL
        CHECK(accounting_inventory_method IN ('PERMANENT','INTERMITTENT')),
    valuation_method varchar(20) NOT NULL
        CHECK(valuation_method IN ('CUMP','FIFO','FEFO'))
);
