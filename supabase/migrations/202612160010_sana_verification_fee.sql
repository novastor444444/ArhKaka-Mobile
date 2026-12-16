-- Store the approved annual verification fee on each request.
alter table public.verification_requests
  add column if not exists payment_amount integer not null default 30000,
  add column if not exists currency text not null default 'SDG';

alter table public.verification_requests
  drop constraint if exists verification_requests_payment_amount_check;
alter table public.verification_requests
  add constraint verification_requests_payment_amount_check
  check (payment_amount = 30000 and currency = 'SDG');
