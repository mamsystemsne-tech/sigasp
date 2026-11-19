CREATE TABLE IF NOT EXISTS ref.currency (
    code varchar(3) PRIMARY KEY,
    name text NOT NULL,
    active boolean NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS ref.uom (
    uom_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    code varchar(30) UNIQUE NOT NULL,
    name text NOT NULL,
    active boolean NOT NULL DEFAULT true
);
