-- Booking microservice support: seats per slot, deposits, free-slot search.
-- Applied to the live project on 2026-12-03. Re-runnable.

alter table public.wa_settings add column if not exists deposit_percent int not null default 25;
update public.wa_settings set capacity = 15 where id = 1;   -- clients per time slot (chairs)

alter table public.wa_bookings
  add column if not exists price_zar numeric(10,2),
  add column if not exists deposit_amount numeric(10,2),
  add column if not exists deposit_status text not null default 'pending',
  add column if not exists deposit_paid_at timestamptz;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'wa_bookings_deposit_status_chk') then
    alter table public.wa_bookings add constraint wa_bookings_deposit_status_chk
      check (deposit_status in ('pending','paid','waived'));
  end if;
end $$;

-- wa_create_booking (patched): stores price + deposit and asks the client for the deposit.
--   v_dep := round(price * deposit_percent / 100); the confirmation gets:
--   "A 25% deposit of R<amount> secures your slot. Please send your proof of payment here."
-- wa_build_anthropic_request (patched): the prompt lists "N of <capacity> seats taken" per slot
--   instead of every booking, so the AI keeps offering a slot until all seats are taken.
-- (See the live functions in Supabase for the full bodies.)

-- Free slots for a service: respects opening hours, seats per slot and the
-- "styles over 4 hours start before 12:00" rule (via wa_slot_error).
create or replace function public.wa_free_slots(p_service text, p_from date default null, p_days int default 7, p_per_day int default 4)
returns jsonb language plpgsql stable set search_path to 'public' as $f$
declare
  s public.wa_settings%rowtype; v_dur int; v_name text; v_day date; v_t timestamp; v_start timestamptz; v_end timestamptz;
  v_out jsonb := '[]'::jsonb; v_cnt int; v_taken int; v_first date;
begin
  select * into s from public.wa_settings where id = 1;
  select duration_minutes, name into v_dur, v_name from public.wa_services
   where active and (lower(name) = lower(p_service) or name ilike '%' || p_service || '%')
   order by (lower(name) = lower(p_service)) desc limit 1;
  if v_dur is null then v_dur := s.slot_minutes; v_name := p_service; end if;
  v_first := coalesce(p_from, (now() at time zone s.timezone)::date);
  for v_day in select d::date from generate_series(v_first, v_first + (least(greatest(p_days,1),30) - 1), interval '1 day') d loop
    v_cnt := 0; v_t := v_day + s.open_time;
    while v_t + make_interval(mins => v_dur) <= v_day + s.close_time and v_cnt < p_per_day loop
      v_start := v_t at time zone s.timezone; v_end := v_start + make_interval(mins => v_dur);
      if public.wa_slot_error(v_start, v_end, null) is null then
        select count(*) into v_taken from public.wa_bookings b
         where b.status = 'confirmed' and tstzrange(b.starts_at, b.ends_at) && tstzrange(v_start, v_end);
        v_out := v_out || jsonb_build_object('start', to_char(v_t, 'YYYY-MM-DD"T"HH24:MI'),
          'label', public.wa_fmt(v_start, s.timezone), 'seats_left', s.capacity - v_taken);
        v_cnt := v_cnt + 1;
      end if;
      v_t := v_t + make_interval(mins => s.slot_minutes);
    end loop;
  end loop;
  return jsonb_build_object('service', v_name, 'duration_minutes', v_dur, 'slots', v_out);
end $f$;

-- Mark a booking's deposit as paid / waived / pending (called by the booking service).
create or replace function public.wa_confirm_deposit(p_booking_id text, p_status text default 'paid')
returns jsonb language plpgsql set search_path to 'public' as $f$
declare v_b public.wa_bookings%rowtype;
begin
  if p_status not in ('paid','waived','pending') then return jsonb_build_object('ok','no','error','bad status'); end if;
  update public.wa_bookings set deposit_status = p_status,
         deposit_paid_at = case when p_status = 'pending' then null else now() end, updated_at = now()
   where id = p_booking_id::uuid returning * into v_b;
  if v_b.id is null then return jsonb_build_object('ok','no','error','booking not found'); end if;
  return jsonb_build_object('ok','yes','booking_id',v_b.id,'deposit_status',v_b.deposit_status,'deposit_amount',v_b.deposit_amount);
exception when others then return jsonb_build_object('ok','no','error',sqlerrm);
end $f$;

revoke all on function public.wa_free_slots(text,date,int,int), public.wa_confirm_deposit(text,text) from public, anon, authenticated;
grant execute on function public.wa_free_slots(text,date,int,int), public.wa_confirm_deposit(text,text) to service_role;

-- (wa_slot_error also rejects styles longer than 4 hours that start at or after 12:00.)
