alter table public.staff add column totp_last_step bigint;

create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  staff_id uuid references public.staff (id) on delete cascade,
  customer_id uuid references public.customers (id) on delete cascade,
  totp_attempts integer not null default 0,
  totp_verified_at timestamptz,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  check (num_nonnulls(staff_id, customer_id) = 1)
);
alter table public.sessions enable row level security;
revoke all on table public.sessions from anon, authenticated;
grant select, insert, update, delete on table public.sessions to service_role;

-- Example: check and increment in one statement, so parallel requests cannot race
create function public.claim_totp_attempt(p_session_id uuid)
returns boolean
language sql
set search_path = ''
as $$
  update public.sessions
  set totp_attempts = totp_attempts + 1
  where id = p_session_id and totp_attempts < 5 and expires_at > now()
  returning true;
$$;

create function public.consume_otp(p_email text, p_code_hash text)
returns boolean
language sql
set search_path = ''
as $$
  with otp_latest as (
    select id from public.otp_codes
    where email = p_email
    order by created_at desc 
    limit 1
    for update
  ),
  updated as (
    update public.otp_codes as o
    set 
        attempts = case 
            when o.code_hash = p_code_hash then o.attempts
            else o.attempts + 1
        end,
        consumed_at = case
            when o.code_hash = p_code_hash then now()
            else o.consumed_at
        end
    from otp_latest
    where o.id = otp_latest.id and o.expires_at > now() and o.consumed_at is null and o.attempts < 5
    returning (o.code_hash = p_code_hash) as is_valid
  )
  select coalesce((select is_valid from updated), false);
$$;

-- Postgres lets everyone execute new functions by default
revoke execute on function public.claim_totp_attempt(uuid) from public, anon, authenticated;
revoke execute on function public.consume_otp(text, text) from public, anon, authenticated;
grant execute on function public.claim_totp_attempt(uuid) to service_role;
grant execute on function public.consume_otp(text, text) to service_role;