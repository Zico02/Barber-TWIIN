-- Loyalty card ("carte fidélité"): 1 stamp per haircut, 1 per referred new client; 10 stamps = 1 free haircut.
-- Staff (owner, barbers, reception) add stamps from the client's profile. Clients see their card on
-- /fidelite with their phone number + personal card code (no password).

-- ── Card code per client (TW-XXXXX) ─────────────────────────────────────
create or replace function public.new_card_code() returns text
language plpgsql volatile as $$
declare
  alphabet constant text := '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  code text;
begin
  loop
    code := 'TW-';
    for i in 1..5 loop
      code := code || substr(alphabet, 1 + floor(random() * 32)::int, 1);
    end loop;
    exit when not exists (select 1 from public.customers where card_code = code);
  end loop;
  return code;
end $$;

alter table public.customers add column if not exists card_code text;
update public.customers set card_code = public.new_card_code() where card_code is null;
alter table public.customers alter column card_code set default public.new_card_code();
alter table public.customers alter column card_code set not null;
create unique index if not exists customers_card_code_key on public.customers (card_code);

-- ── Stamp history ───────────────────────────────────────────────────────
create table if not exists public.loyalty_events (
  id          uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers (id) on delete cascade,
  kind        text not null check (kind in ('visit', 'referral', 'redeem', 'correction')),
  points      int not null,
  note        text,
  actor_id    uuid,
  actor_name  text,
  created_at  timestamptz not null default now()
);
create index if not exists loyalty_events_customer_idx on public.loyalty_events (customer_id, created_at desc);
alter table public.loyalty_events enable row level security;
drop policy if exists loyalty_events_staff on public.loyalty_events;
create policy loyalty_events_staff on public.loyalty_events for select using (public.is_staff());

-- ── Staff: read a card ──────────────────────────────────────────────────
create or replace function public.staff_loyalty_card(p_customer_id uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare c public.customers; l public.customer_loyalty;
begin
  if not public.is_staff() then raise exception 'FORBIDDEN'; end if;
  select * into c from public.customers where id = p_customer_id;
  if c.id is null then raise exception 'NOT_FOUND'; end if;
  select * into l from public.customer_loyalty where customer_id = c.id;
  return jsonb_build_object(
    'customer_id', c.id, 'name', c.name, 'phone', c.phone, 'email', c.email, 'card_code', c.card_code,
    'points', coalesce(l.points, 0), 'visits', coalesce(l.visits, 0),
    'events', coalesce((select jsonb_agg(to_jsonb(e) order by e.created_at desc)
                          from (select id, kind, points, note, actor_name, created_at from public.loyalty_events
                                 where customer_id = c.id order by created_at desc limit 30) e), '[]'::jsonb)
  );
end $$;

-- ── Staff: add / use stamps ─────────────────────────────────────────────
create or replace function public.staff_loyalty_add(p_customer_id uuid, p_kind text, p_note text default null) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  delta int;
  current int;
  who text;
begin
  if not public.is_staff() then raise exception 'FORBIDDEN'; end if;
  if not exists (select 1 from public.customers where id = p_customer_id) then raise exception 'NOT_FOUND'; end if;
  delta := case p_kind when 'visit' then 1 when 'referral' then 1 when 'redeem' then -10 when 'correction' then -1 end;
  if delta is null then raise exception 'INVALID_INPUT'; end if;

  select points into current from public.customer_loyalty where customer_id = p_customer_id for update;
  current := coalesce(current, 0);
  if current + delta < 0 then raise exception 'INVALID_TRANSITION'; end if;

  insert into public.customer_loyalty (customer_id, points, visits)
  values (p_customer_id, greatest(delta, 0), case when p_kind = 'visit' then 1 else 0 end)
  on conflict (customer_id) do update
     set points = public.customer_loyalty.points + delta,
         visits = public.customer_loyalty.visits + case when p_kind = 'visit' then 1 else 0 end,
         updated_at = now();

  select full_name into who from public.profiles where id = auth.uid();
  insert into public.loyalty_events (customer_id, kind, points, note, actor_id, actor_name)
  values (p_customer_id, p_kind, delta, nullif(trim(coalesce(p_note, '')), ''), auth.uid(), who);

  return public.staff_loyalty_card(p_customer_id);
end $$;

-- ── Staff: find a client by card code or phone ──────────────────────────
create or replace function public.staff_loyalty_find(p_query text) returns uuid
language sql stable security definer set search_path = public as $$
  select id from public.customers
   where public.is_staff()
     and (card_code = upper(trim(p_query)) or phone = public.normalize_phone(p_query))
   order by archived, created_at
   limit 1
$$;

-- ── Staff: create a client (walk-in with no booking yet) ────────────────
create or replace function public.staff_create_customer(p_name text, p_phone text, p_email text default null) returns uuid
language plpgsql volatile security definer set search_path = public as $$
declare v_phone text := public.normalize_phone(p_phone); v_shop uuid; v_id uuid;
begin
  if not public.is_staff() then raise exception 'FORBIDDEN'; end if;
  if v_phone is null then raise exception 'INVALID_PHONE'; end if;
  if char_length(trim(coalesce(p_name, ''))) < 2 then raise exception 'INVALID_INPUT'; end if;
  select id into v_shop from public.shops limit 1;
  insert into public.customers (shop_id, name, phone, email)
  values (v_shop, trim(p_name), v_phone, nullif(trim(coalesce(p_email, '')), ''))
  on conflict (shop_id, phone) do update
     set email = coalesce(public.customers.email, excluded.email), archived = false
  returning id into v_id;
  return v_id;
end $$;

-- ── Public: a client opens their own card (phone + card code must both match) ──
create or replace function public.public_loyalty_card(p_code text, p_phone text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare c public.customers; l public.customer_loyalty;
begin
  select * into c from public.customers
   where card_code = upper(trim(p_code)) and phone = public.normalize_phone(p_phone) and not anonymized;
  if c.id is null then return null; end if;
  select * into l from public.customer_loyalty where customer_id = c.id;
  return jsonb_build_object(
    'first_name', split_part(trim(c.name), ' ', 1), 'card_code', c.card_code,
    'points', coalesce(l.points, 0), 'visits', coalesce(l.visits, 0),
    'events', coalesce((select jsonb_agg(to_jsonb(e) order by e.created_at desc)
                          from (select kind, points, created_at from public.loyalty_events
                                 where customer_id = c.id order by created_at desc limit 15) e), '[]'::jsonb)
  );
end $$;

revoke execute on function public.staff_loyalty_card(uuid), public.staff_loyalty_add(uuid, text, text),
  public.staff_loyalty_find(text), public.staff_create_customer(text, text, text), public.public_loyalty_card(text, text) from public;
grant execute on function public.staff_loyalty_card(uuid), public.staff_loyalty_add(uuid, text, text),
  public.staff_loyalty_find(text), public.staff_create_customer(text, text, text) to authenticated;
grant execute on function public.public_loyalty_card(text, text) to anon, authenticated;
