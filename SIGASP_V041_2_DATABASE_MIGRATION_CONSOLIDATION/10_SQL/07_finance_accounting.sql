CREATE TABLE IF NOT EXISTS finance.account (
    account_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id uuid NOT NULL REFERENCES org.entity(entity_id),
    account_code varchar(30) NOT NULL,
    account_name text NOT NULL,
    account_class varchar(10) NOT NULL,
    parent_account_id uuid REFERENCES finance.account(account_id),
    active boolean NOT NULL DEFAULT true,
    UNIQUE(entity_id, account_code)
);

CREATE TABLE IF NOT EXISTS finance.journal (
    journal_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id uuid NOT NULL REFERENCES org.entity(entity_id),
    code varchar(20) NOT NULL,
    name text NOT NULL,
    UNIQUE(entity_id, code)
);

CREATE TABLE IF NOT EXISTS finance.accounting_rule (
    rule_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id uuid NOT NULL REFERENCES org.entity(entity_id),
    event_type varchar(80) NOT NULL,
    debit_account_code varchar(30) NOT NULL,
    credit_account_code varchar(30) NOT NULL,
    journal_code varchar(20) NOT NULL,
    active boolean NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS finance.accounting_entry (
    entry_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id uuid NOT NULL REFERENCES org.entity(entity_id),
    journal_id uuid NOT NULL REFERENCES finance.journal(journal_id),
    entry_date date NOT NULL,
    source_event_type varchar(80) NOT NULL,
    source_event_id uuid,
    status varchar(20) NOT NULL DEFAULT 'POSTED',
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS finance.accounting_line (
    line_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    entry_id uuid NOT NULL REFERENCES finance.accounting_entry(entry_id) ON DELETE CASCADE,
    account_id uuid NOT NULL REFERENCES finance.account(account_id),
    debit numeric(18,2) NOT NULL DEFAULT 0 CHECK(debit >= 0),
    credit numeric(18,2) NOT NULL DEFAULT 0 CHECK(credit >= 0),
    CHECK ((debit > 0 AND credit = 0) OR (credit > 0 AND debit = 0))
);

CREATE TABLE IF NOT EXISTS finance.analytic_axis (
    axis_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id uuid NOT NULL REFERENCES org.entity(entity_id),
    code varchar(50) NOT NULL,
    name text NOT NULL,
    UNIQUE(entity_id, code)
);
