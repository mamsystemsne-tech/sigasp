CREATE TABLE IF NOT EXISTS finance.account (
 account_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 entity_id uuid NOT NULL REFERENCES org.entity(entity_id),
 account_code varchar(30) NOT NULL,
 account_name text NOT NULL,
 account_class varchar(10) NOT NULL,
 UNIQUE(entity_id, account_code)
);
CREATE TABLE IF NOT EXISTS finance.accounting_entry (
 entry_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 entity_id uuid NOT NULL REFERENCES org.entity(entity_id),
 entry_date date NOT NULL,
 source_event_type varchar(80) NOT NULL,
 source_event_id uuid,
 status varchar(20) NOT NULL DEFAULT 'POSTED'
);
CREATE TABLE IF NOT EXISTS finance.accounting_line (
 line_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 entry_id uuid NOT NULL REFERENCES finance.accounting_entry(entry_id) ON DELETE CASCADE,
 account_id uuid NOT NULL REFERENCES finance.account(account_id),
 debit numeric(18,2) NOT NULL DEFAULT 0,
 credit numeric(18,2) NOT NULL DEFAULT 0,
 CHECK ((debit > 0 AND credit = 0) OR (credit > 0 AND debit = 0))
);
