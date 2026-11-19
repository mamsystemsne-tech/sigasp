CREATE SCHEMA IF NOT EXISTS workflow;
CREATE TABLE IF NOT EXISTS workflow.task (
 task_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 entity_type varchar(80) NOT NULL,
 entity_id uuid NOT NULL,
 status varchar(30) NOT NULL,
 assigned_role varchar(80),
 created_at timestamptz NOT NULL DEFAULT now(),
 decided_at timestamptz
);
