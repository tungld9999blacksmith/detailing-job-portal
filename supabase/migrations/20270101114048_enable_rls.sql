alter table public.customers enable row level security;
revoke all on table public.customers from anon, authenticated;
grant select, insert, update, delete on table public.customers to service_role;


-- staff table grant select, insert, update, delete on table public.staff to service_role;
alter table public.staff enable row level security;
revoke all on table public.staff from anon, authenticated;
grant select, insert, update, delete on table public.staff to service_role;

-- otp_codes table
alter table public.otp_codes enable row level security;
revoke all on table public.otp_codes from anon, authenticated;
grant select, insert, update, delete on table public.otp_codes to service_role;

-- quotes table
alter table public.quotes enable row level security;
revoke all on table public.quotes from anon, authenticated;
grant select, insert, update, delete on table public.quotes to service_role;


-- jobs table
alter table public.jobs enable row level security;
revoke all on table public.jobs from anon, authenticated;
grant select, insert, update, delete on table public.jobs to service_role;

-- invoices table
alter table public.invoices enable row level security;
revoke all on table public.invoices from anon, authenticated;
grant select, insert, update, delete on table public.invoices to service_role;

-- xero_tokens table
alter table public.xero_tokens enable row level security;
revoke all on table public.xero_tokens from anon, authenticated;
grant select, insert, update, delete on table public.xero_tokens to service_role;

-- webhooks table
alter table public.webhook_events enable row level security;
revoke all on table public.webhook_events from anon, authenticated;
grant select, insert, update, delete on table public.webhook_events to service_role;

