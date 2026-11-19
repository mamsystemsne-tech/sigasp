CREATE TABLE IF NOT EXISTS procurement.purchase_request (
    request_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id uuid NOT NULL REFERENCES org.entity(entity_id),
    request_no varchar(60) NOT NULL,
    status varchar(30) NOT NULL,
    requested_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE(entity_id, request_no)
);

CREATE TABLE IF NOT EXISTS procurement.purchase_order (
    po_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id uuid NOT NULL REFERENCES org.entity(entity_id),
    po_no varchar(60) NOT NULL,
    status varchar(30) NOT NULL,
    ordered_at timestamptz,
    UNIQUE(entity_id, po_no)
);
