CREATE TABLE IF NOT EXISTS org.entity (
 entity_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 code varchar(50) UNIQUE NOT NULL,
 name text NOT NULL,
 country_code varchar(2),
 active boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now()
);
