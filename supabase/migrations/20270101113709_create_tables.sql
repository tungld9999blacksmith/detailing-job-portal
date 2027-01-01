create table public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null unique check (email = lower(email)),
  created_at timestamptz not null default now()
);

create table public.staff (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null unique check (email = lower(email)),
  totp_secret_encrypted text,
  totp_enabled_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.otp_codes (
  id uuid primary key default gen_random_uuid(),
  email text not null check (email = lower(email)),
  code_hash text not null,
  attempts integer not null default 0,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.otp_codes (email, created_at desc);

create table public.quotes (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers (id),
  description text not null,
  amount_cents bigint not null check (amount_cents > 0),
  status text not null default 'draft'
    check (status in ('draft', 'sent', 'accepted', 'expired')),
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.quotes (customer_id);

create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  -- unique: accepting the same quote twice must not create two jobs
  quote_id uuid not null unique references public.quotes (id),
  status text not null default 'scheduled'
    check (status in ('scheduled', 'in_progress', 'completed', 'cancelled')),
  created_at timestamptz not null default now()
);

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null unique references public.jobs (id),
  xero_invoice_id uuid unique,
  amount_cents bigint not null check (amount_cents > 0),
  status text not null default 'pending'
    check (status in ('pending', 'sent', 'paid', 'voided')),
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.xero_tokens (
  tenant_id uuid primary key,
  access_token_encrypted text not null,
  refresh_token_encrypted text not null,
  expires_at timestamptz not null,
  updated_at timestamptz not null default now()
);

create table public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  source text not null check (source in ('xero', 'woocommerce')),
  event_key text not null,
  payload jsonb not null,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  -- webhooks are delivered at least once: reject duplicates here
  unique (source, event_key)
);