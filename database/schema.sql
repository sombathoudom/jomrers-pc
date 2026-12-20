CREATE TABLE IF NOT EXISTS sales (
  id uuid PRIMARY KEY,
  owner_id text NOT NULL,
  invoice_number integer GENERATED ALWAYS AS IDENTITY UNIQUE,
  sold_on date NOT NULL,
  customer text NOT NULL,
  contact text NOT NULL,
  pc_name text NOT NULL,
  specs jsonb NOT NULL CHECK (jsonb_typeof(specs) = 'array'),
  notes text NOT NULL,
  price integer NOT NULL CHECK (price BETWEEN 1 AND 99999999),
  parts_cost integer NOT NULL CHECK (parts_cost BETWEEN 0 AND 99999999),
  labor_cost integer NOT NULL CHECK (labor_cost BETWEEN 0 AND 99999999),
  fees integer NOT NULL CHECK (fees BETWEEN 0 AND 99999999)
);

CREATE INDEX IF NOT EXISTS sales_owner_invoice_idx ON sales (owner_id, invoice_number DESC);
CREATE INDEX IF NOT EXISTS sales_owner_date_idx ON sales (owner_id, sold_on);

-- Existing invoices keep their original name, specifications, and costs.
ALTER TABLE sales
  ADD COLUMN IF NOT EXISTS category text,
  ADD COLUMN IF NOT EXISTS specifications text,
  ADD COLUMN IF NOT EXISTS purchased_on date CHECK (purchased_on <= sold_on),
  ADD COLUMN IF NOT EXISTS other_cost_note text NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS expenses (
  id uuid PRIMARY KEY,
  owner_id text NOT NULL,
  spent_on date NOT NULL,
  category text NOT NULL,
  amount integer NOT NULL CHECK (amount BETWEEN 1 AND 99999999),
  note text NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS expenses_owner_date_idx ON expenses (owner_id, spent_on DESC, id DESC);
