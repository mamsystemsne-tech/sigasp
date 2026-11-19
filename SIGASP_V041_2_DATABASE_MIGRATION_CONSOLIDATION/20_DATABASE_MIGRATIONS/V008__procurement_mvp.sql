ALTER TABLE procurement.purchase_request
ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES sec.app_user(user_id);
CREATE TABLE IF NOT EXISTS procurement.supplier (
 supplier_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 entity_id uuid NOT NULL REFERENCES org.entity(entity_id),
 code varchar(50) NOT NULL,
 name text NOT NULL,
 active boolean NOT NULL DEFAULT true,
 UNIQUE(entity_id,code)
);
