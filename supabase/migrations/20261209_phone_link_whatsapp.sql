-- Link a customer's WhatsApp number to their web account, so one conversation works on both channels.
-- Ownership of the number is proven by sending "LINK <code>" from that WhatsApp number to the salon.

-- 1. Profile holding the phone number (writes only through the functions below)
create table if not exists public.customer_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  phone text,                                   -- digits only, with country code, e.g. 27821234567
  phone_verified boolean not null default false,
  link_code text,
  link_expires timestamptz,
  verified_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.customer_profiles enable row level security;
create unique index if not exists customer_profiles_verified_phone
  on public.customer_profiles (phone) where phone_verified;
drop policy if exists cp_select on public.customer_profiles;
create policy cp_select on public.customer_profiles for select to authenticated
  using (user_id = auth.uid() or public.is_staff());
revoke insert, update, delete on public.customer_profiles from anon, authenticated;
grant select on public.customer_profiles to authenticated;

-- 2. Every new sign-up becomes a customer
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.user_roles (user_id, role) values (new.id, 'customer') on conflict do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3. Customer asks to link a phone: returns a one-time code to send from WhatsApp
create or replace function public.request_phone_link(p_phone text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare d text; v_code text;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  d := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
  if left(coalesce(p_phone,''), 1) <> '+' and left(d, 1) = '0' then d := '27' || substr(d, 2); end if;
  if length(d) < 10 or length(d) > 15 then
    raise exception 'Enter a valid number with country code, e.g. 27 82 123 4567';
  end if;
  if exists (select 1 from customer_profiles where phone = d and phone_verified and user_id <> auth.uid()) then
    raise exception 'That number is already linked to another account';
  end if;
  v_code := lpad((floor(random() * 900000) + 100000)::int::text, 6, '0');
  insert into customer_profiles (user_id, phone, phone_verified, link_code, link_expires)
  values (auth.uid(), d, false, v_code, now() + interval '15 minutes')
  on conflict (user_id) do update
    set phone = excluded.phone, phone_verified = false, verified_at = null,
        link_code = excluded.link_code, link_expires = excluded.link_expires;
  return jsonb_build_object('phone', d, 'code', v_code, 'expires_minutes', 15);
end $$;

create or replace function public.unlink_phone() returns void
language sql security definer set search_path = public as $$
  update customer_profiles set phone = null, phone_verified = false, link_code = null,
         link_expires = null, verified_at = null where user_id = auth.uid();
$$;
revoke all on function public.request_phone_link(text), public.unlink_phone() from public, anon;
grant execute on function public.request_phone_link(text), public.unlink_phone() to authenticated;

-- 4. Proof of ownership: the customer sends "LINK 123456" from that WhatsApp number.
--    WhatsApp authenticates the sender, so the wa_id on the incoming row is trustworthy.
-- 5. Once linked, mirror the WhatsApp conversation into the customer's web chat.
create or replace function public.wa_link_on_inbound() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_wa text; v_user uuid; v_conv uuid; v_prev text; v_code text;
begin
  select wa_id into v_wa from wa_clients where id = new.client_id;
  if v_wa is null or v_wa like 'web-%' then return new; end if;

  if new.direction = 'in' and coalesce(new.wa_message_id, '') not like 'web-%'
     and new.body ~* '^\s*link\s+[0-9]{6}\s*$' then
    v_code := substring(new.body from '[0-9]{6}');
    update customer_profiles set phone_verified = true, verified_at = now(), link_code = null, link_expires = null
     where phone = v_wa and link_code = v_code and link_expires > now() and not phone_verified
    returning user_id into v_user;
    if v_user is not null then
      select id into v_conv from web_conversations where customer_id = v_user order by created_at limit 1;
      if v_conv is not null then
        insert into web_messages (conversation_id, sender, body)
        values (v_conv, 'bot', 'Your WhatsApp number is now linked. You can chat with us here or on WhatsApp.');
      end if;
    end if;
    return new;
  end if;

  select user_id into v_user from customer_profiles where phone = v_wa and phone_verified;
  if v_user is null then return new; end if;
  select id into v_conv from web_conversations where customer_id = v_user order by created_at limit 1;
  if v_conv is null then return new; end if;

  if new.direction = 'in' then
    if coalesce(new.wa_message_id, '') not like 'web-%' and nullif(new.body, '') is not null then
      insert into web_messages (conversation_id, sender, body) values (v_conv, 'customer', left(new.body, 1000));
    end if;
  elsif new.direction = 'out' and nullif(new.body, '') is not null then
    -- only mirror replies to WhatsApp-originated turns (web turns already write their own reply)
    select wa_message_id into v_prev from wa_inquiries
     where client_id = new.client_id and direction = 'in' and id < new.id order by id desc limit 1;
    if coalesce(v_prev, '') not like 'web-%' then
      insert into web_messages (conversation_id, sender, body) values (v_conv, 'bot', left(new.body, 1000));
    end if;
  end if;
  return new;
end $$;
drop trigger if exists wa_link_on_inbound on public.wa_inquiries;
create trigger wa_link_on_inbound after insert on public.wa_inquiries
  for each row execute function public.wa_link_on_inbound();

-- 6. Web turns of a linked customer share the WhatsApp client (same memory + bookings)
create or replace function public.web_start_turn(p_message_id bigint) returns jsonb
language plpgsql set search_path to 'public' as $$
declare
  m public.web_messages%rowtype;
  c public.web_conversations%rowtype;
  v_client bigint; v_inq bigint; v_body text; v_phone text; v_waid text;
begin
  select * into m from public.web_messages where id = p_message_id and sender = 'customer';
  if m.id is null then return jsonb_build_object('proceed', 'no', 'reason', 'message not found'); end if;
  select * into c from public.web_conversations where id = m.conversation_id;
  if not c.bot_enabled then
    insert into public.web_events (kind, message)
    values ('handover', 'Customer message waiting (bot is off): ' ||
            left(coalesce(nullif(m.body, ''), '[' || coalesce(m.attachment_type, 'attachment') || ']'), 80));
    return jsonb_build_object('proceed', 'no', 'reason', 'bot off');
  end if;
  select p.phone into v_phone from public.customer_profiles p where p.user_id = c.customer_id and p.phone_verified;
  v_waid := coalesce(v_phone, 'web-' || c.id);
  insert into public.wa_clients (wa_id, name, last_seen_at)
  values (v_waid, case when v_phone is null then 'Web customer' else 'Web + WhatsApp customer' end, now())
  on conflict (wa_id) do update set last_seen_at = now()
  returning id into v_client;
  v_body := case when m.body <> '' then m.body else '[' || coalesce(m.attachment_type, 'attachment') || ' message]' end;
  insert into public.wa_inquiries (client_id, direction, wa_message_id, msg_type, body)
  values (v_client, 'in', 'web-' || m.id, 'text', v_body)
  on conflict (wa_message_id) do nothing
  returning id into v_inq;
  if v_inq is null then return jsonb_build_object('proceed', 'no', 'reason', 'duplicate'); end if;
  return jsonb_build_object('proceed', 'yes', 'inquiry_id', v_inq, 'conversation_id', c.id);
end $$;
