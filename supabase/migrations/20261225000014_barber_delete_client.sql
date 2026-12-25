-- Barbers may delete (anonymize) their own clients — those who booked with them — not only the owner.
-- Deleting also removes the client's loyalty card. Visits stay in the statistics without personal data.
create or replace function public.anonymize_customer(p_customer_id uuid) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  if not (
    public.is_admin()
    or (public.auth_role() = 'barber' and exists (
          select 1 from public.appointments a
           where a.customer_id = p_customer_id and a.barber_id = public.auth_barber_id()))
  ) then raise exception 'FORBIDDEN'; end if;
  update public.customers set name = 'Client anonyme', phone = null, email = null, notes = null,
         anonymized = true, archived = true where id = p_customer_id;
  update public.appointments set customer_name = 'Client anonyme', customer_phone = null,
         customer_email = null, note = null, inspiration_url = null where customer_id = p_customer_id;
  delete from public.loyalty_events where customer_id = p_customer_id;
  delete from public.customer_loyalty where customer_id = p_customer_id;
end $$;
