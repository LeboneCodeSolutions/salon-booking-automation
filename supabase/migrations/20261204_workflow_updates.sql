-- Workflow updates, 2026-12-04 (applied to the live Supabase project).
-- Contains no secrets. Run after 20261203_booking_service.sql.

-- 1) Test message queue used by the (temporary) Make test-harness scenario.
create table if not exists public.wa_test_queue (
  id bigint generated always as identity primary key,
  wa_id text not null,
  name text,
  body text not null,
  done boolean not null default false,
  queued_at timestamptz not null default now()
);
alter table public.wa_test_queue enable row level security;

create or replace function public.wa_test_pending() returns jsonb
language plpgsql set search_path to 'public' as $$
declare r jsonb;
begin
  with p as (
    update public.wa_test_queue set done = true
    where not done returning id, wa_id, name, body
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'wa_id', wa_id, 'name', name, 'body', body) order by id), '[]'::jsonb) into r from p;
  return r;
end $$;
revoke all on function public.wa_test_pending() from public, anon, authenticated;
grant execute on function public.wa_test_pending() to service_role;

-- 2) wa_finish_turn: if Gemini is overloaded / returns an error or empty answer,
--    ask the client to resend instead of falsely handing over to the team.
create or replace function public.wa_finish_turn(p_inquiry_id bigint, p_claude_b64 text)
returns jsonb language plpgsql set search_path to 'public' as $$
declare
  v jsonb; t text; soft jsonb;
begin
  begin v := public.wa_b64(p_claude_b64)::jsonb; exception when others then v := null; end;
  select string_agg(p ->> 'text', '') into t
    from jsonb_array_elements(coalesce(v #> '{candidates,0,content,parts}', '[]'::jsonb)) p;
  if t is not null and t <> '' then
    v := jsonb_build_object('content', jsonb_build_array(jsonb_build_object('type', 'text', 'text', t)));
    return public.wa_finish_turn_core(p_inquiry_id, encode(convert_to(v::text, 'UTF8'), 'base64'));
  end if;
  soft := jsonb_build_object('content', jsonb_build_array(jsonb_build_object('type', 'text', 'text',
            jsonb_build_object('reply', 'Sorry, I got a little tangled there - could you send that again? ✨',
                               'action', 'none',
                               'booking', jsonb_build_object('service', '', 'start', ''),
                               'memory', '')::text)));
  return public.wa_finish_turn_core(p_inquiry_id, encode(convert_to(soft::text, 'UTF8'), 'base64'));
end $$;

-- 3) wa_create_booking is now idempotent: the same client + service + start that is
--    already confirmed returns "already booked" instead of creating a duplicate.
--    The full function is in supabase/functions-sql/wa_create_booking.sql.
