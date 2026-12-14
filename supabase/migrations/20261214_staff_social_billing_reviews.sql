-- Staff bookings/clients, bookings sheet link, social links, profile fields, billing and reviews.
-- (The earlier 'owner_dashboard_nomalanga' migration, with the dash_* price/staff/notes functions and the
--  Nomalanga greeting notice, is applied in Supabase but is not yet exported to this folder.)

create or replace function public.dash_set_booking(p_id uuid, p_status text default null, p_deposit text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_staff() then raise exception 'staff only'; end if;
  if p_status is not null and p_status not in ('confirmed', 'cancelled') then raise exception 'bad status'; end if;
  if p_deposit is not null and p_deposit not in ('pending', 'paid', 'waived') then raise exception 'bad deposit status'; end if;
  update wa_bookings set
    status = coalesce(p_status, status),
    deposit_status = coalesce(p_deposit, deposit_status),
    deposit_paid_at = case when p_deposit = 'paid' then now()
                           when p_deposit in ('pending', 'waived') then null else deposit_paid_at end,
    updated_at = now()
  where id = p_id;
  if p_status = 'cancelled' then
    insert into web_events (kind, message)
    select 'cancel', 'Booking cancelled by ' || coalesce((select role from user_roles where user_id = auth.uid()), 'staff')
                     || ': ' || b.service || ' on ' || to_char(b.starts_at at time zone 'Africa/Johannesburg', 'DD Mon HH24:MI')
    from wa_bookings b where b.id = p_id;
  end if;
end $$;

-- app_links holds public links (shared bookings sheet, social media). Insert your own values; none are committed here.
create table if not exists public.app_links (key text primary key, url text not null);
alter table public.app_links enable row level security;

create or replace function public.dash_bookings_sheet_url() returns text
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_staff() then raise exception 'staff only'; end if;
  return (select url from app_links where key = 'bookings_sheet');
end $$;

create or replace function public.get_social_links() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_object_agg(replace(key, 'social_', ''), url), '{}'::jsonb)
  from app_links where key like 'social_%' and url <> '';
$$;

create or replace function public.dash_set_social(p_network text, p_url text) returns void
language plpgsql security definer set search_path = public as $$
declare v text := trim(coalesce(p_url, ''));
begin
  if not exists (select 1 from user_roles where user_id = auth.uid() and role = 'owner') then raise exception 'owner only'; end if;
  if p_network not in ('facebook','instagram','tiktok','x','youtube','whatsapp','website') then raise exception 'unknown network'; end if;
  if v <> '' and (v !~* '^https://[^\s]+$' or length(v) > 300) then raise exception 'Link must start with https://'; end if;
  if v = '' then delete from app_links where key = 'social_' || p_network;
  else insert into app_links(key, url) values ('social_' || p_network, v) on conflict (key) do update set url = excluded.url;
  end if;
end $$;

alter table public.customer_profiles add column if not exists first_name text, add column if not exists last_name text, add column if not exists date_of_birth date;

create or replace function public.update_my_profile_full(p_first text, p_last text, p_dob date) returns void
language plpgsql security definer set search_path = public as $$
declare f text := trim(coalesce(p_first, '')); l text := trim(coalesce(p_last, ''));
begin
  if auth.uid() is null then raise exception 'sign in first'; end if;
  if f = '' then raise exception 'First name is required'; end if;
  if length(f) > 60 or length(l) > 60 then raise exception 'Name is too long'; end if;
  if p_dob is not null and (p_dob > current_date or p_dob < date '1900-01-01') then raise exception 'Check the date of birth'; end if;
  update customer_profiles set first_name = f, last_name = nullif(l, ''), full_name = trim(f || ' ' || l), date_of_birth = p_dob where user_id = auth.uid();
end $$;

create or replace function public.get_my_profile() returns jsonb
language sql stable security definer set search_path = public as $$
  select to_jsonb(t) from (select first_name, last_name, full_name, date_of_birth, customer_no, phone, phone_verified
                           from customer_profiles where user_id = auth.uid()) t;
$$;

-- Nomalanga reads wa_clients.name, so keep it in step with the customer's own profile name
create or replace function public.sync_profile_name() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.full_name is not null and new.full_name <> '' then
    update wa_clients set name = new.full_name
    where wa_id in (select 'web-' || id::text from web_conversations where customer_id = new.user_id)
       or (new.phone_verified and new.phone is not null and wa_id = new.phone);
  end if;
  return new;
end $$;
drop trigger if exists customer_profiles_sync_name on public.customer_profiles;
create trigger customer_profiles_sync_name after insert or update of full_name, phone, phone_verified on public.customer_profiles
for each row execute function public.sync_profile_name();

create table if not exists public.reviews (
  id bigint generated always as identity primary key,
  customer_id uuid not null references auth.users(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  comment text not null check (length(comment) <= 500),
  created_at timestamptz not null default now()
);
alter table public.reviews enable row level security;
create policy reviews_insert_own on public.reviews for insert to authenticated with check (customer_id = auth.uid());
create policy reviews_read_own_or_staff on public.reviews for select to authenticated using (customer_id = auth.uid() or is_staff());
create policy reviews_delete_own on public.reviews for delete to authenticated using (customer_id = auth.uid());

create or replace function public.get_public_reviews() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'rating', r.rating, 'comment', r.comment,
           'name', coalesce(nullif(p.first_name, ''), 'Customer'), 'created_at', r.created_at) order by r.created_at desc), '[]'::jsonb)
  from (select * from reviews order by created_at desc limit 50) r left join customer_profiles p on p.user_id = r.customer_id;
$$;

-- dash_list_clients, dash_list_billing and dash_list_reviews: see the staff_bookings_and_clients and
-- billing_and_reviews migrations in Supabase (staff-only security definer functions).

revoke all on function public.dash_set_booking(uuid, text, text), public.dash_bookings_sheet_url(), public.get_social_links(),
  public.dash_set_social(text, text), public.update_my_profile_full(text, text, date), public.get_my_profile(), public.get_public_reviews() from public, anon;
grant execute on function public.dash_set_booking(uuid, text, text), public.dash_bookings_sheet_url(), public.get_social_links(),
  public.dash_set_social(text, text), public.update_my_profile_full(text, text, date), public.get_my_profile(), public.get_public_reviews() to authenticated;

-- Staff are added only by the owner (invite by email). Applied in Supabase as 'staff_invites':
-- table staff_invites(email), dash_add_staff, dash_list_invites, dash_remove_invite, claim_staff_invite.

-- Long-style limits (applied in Supabase as 'long_style_slot_limits'): wa_settings.long_style_minutes (360) and
-- long_slots_per_half (4); wa_slot_error now allows at most 4 styles over 6 hours starting before 12:00 and 4 from 12:00
-- per day (the old "styles over 4 hours must start in the morning" rule was removed); dash_day_limits(from, to) feeds the Schedule page.

-- Profile pictures (applied in Supabase as 'profile_pictures'): customer_profiles.avatar_path, public 'avatars' bucket
-- (2 MB, jpg/png/webp, each user writes only inside their own folder), and set_my_avatar(path).

-- Business profile (applied in Supabase as 'business_profile'): public 'branding' bucket writable only by the owner,
-- get_business() and dash_set_business(name, logo_path, clear_logo); the name is wa_settings.business_name.

-- Train Nomalanga (applied in Supabase as 'agent_profile'): agent_profile(data jsonb, rules text), dash_get_agent_profile(),
-- dash_set_agent_profile(data, rules) and agent_rebuild_instructions(), which composes wa_settings.extra_instructions
-- from her identity (name, age, culture, job role, tone, languages, greeting, quotes) plus the salon rules.

-- Price history (applied in Supabase as 'price_history'): price_history table; dash_set_price logs the old and new price;
-- dash_list_prices returns previous_price and changed_at for each hairstyle and service.

-- Applied in Supabase: staff_list_avatars (dash_list_staff also returns avatar_path)
-- and dash_add_hairstyle(p_name, p_price, p_hours, p_description): owner only, validates input, logs the first price.
