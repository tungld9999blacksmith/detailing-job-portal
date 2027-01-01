insert into public.customers (id, name, email) values
  ('11111111-1111-4111-8111-111111111111', 'Alex Example', 'alex@example.com')
on conflict do nothing;

insert into public.staff (name, email) values
  ('Sam Staff', 'sam@example.com')
on conflict do nothing;

insert into public.quotes (id, customer_id, description, amount_cents, status) values
  ('22222222-2222-4222-8222-222222222222',
   '11111111-1111-4111-8111-111111111111',
   'Ceramic coating, mid-size SUV', 129000, 'draft')
on conflict do nothing;