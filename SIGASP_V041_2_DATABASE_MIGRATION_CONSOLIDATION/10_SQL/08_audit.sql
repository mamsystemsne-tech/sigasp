CREATE TABLE IF NOT EXISTS audit.event (
    audit_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    occurred_at timestamptz NOT NULL DEFAULT now(),
    actor_id uuid REFERENCES sec.app_user(user_id),
    entity_type varchar(80) NOT NULL,
    entity_id uuid,
    action varchar(40) NOT NULL,
    correlation_id uuid,
    before_data jsonb,
    after_data jsonb
);
