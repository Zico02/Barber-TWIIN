-- Booking confirmation: give a NEW client their loyalty card code.
-- Only when this very booking created the client. Anyone can type someone else's phone number when booking,
-- so an existing client's code is never revealed here (they get it from the shop).
create or replace function public.public_booking_card_code(p_reference text, p_phone text) returns text
language plpgsql stable security definer set search_path = public as $$
declare
  a public.appointments := public.find_booking(p_reference, p_phone);
begin
  if a.id is null then return null; end if;
  return (
    select c.card_code from public.customers c
     where c.id = a.customer_id and not c.anonymized
       and c.created_at >= a.created_at
       and not exists (select 1 from public.appointments o where o.customer_id = c.id and o.id <> a.id)
       and not exists (select 1 from public.loyalty_events e where e.customer_id = c.id)
  );
end $$;

revoke execute on function public.public_booking_card_code(text, text) from public;
grant execute on function public.public_booking_card_code(text, text) to anon, authenticated;
