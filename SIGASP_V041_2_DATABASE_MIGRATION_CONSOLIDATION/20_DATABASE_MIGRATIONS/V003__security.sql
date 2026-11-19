CREATE TABLE IF NOT EXISTS sec.app_user (
 user_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 username varchar(120) UNIQUE NOT NULL,
 active boolean NOT NULL DEFAULT true
);
CREATE TABLE IF NOT EXISTS sec.role (
 role_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 code varchar(80) UNIQUE NOT NULL
);
CREATE TABLE IF NOT EXISTS sec.user_role (
 user_id uuid REFERENCES sec.app_user(user_id),
 role_id uuid REFERENCES sec.role(role_id),
 PRIMARY KEY(user_id, role_id)
);
