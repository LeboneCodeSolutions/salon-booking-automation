// booking-service: calendar + booking microservice for the salon WhatsApp assistant.
// Called by the Make.com scenario over HTTPS. All booking rules (opening hours, seats per slot,
// long-style morning rule, deposits) live in the Supabase `wa_*` SQL functions; this service
// orchestrates them and keeps Google Calendar in sync.
//
// Request:  POST  { "action": "...", ... }   header: x-service-secret: <BOOKING_SERVICE_SECRET>
//   availability     { service, from?: "YYYY-MM-DD", days?: 7, per_day?: 4 }
//   create           { inquiry_id }
//   cancel           { inquiry_id }
//   reschedule       { inquiry_id }
//   confirm_deposit  { booking_id, status?: "paid" | "waived" | "pending" }
//
// Secrets (Supabase > Edge Functions > Secrets):
//   BOOKING_SERVICE_SECRET   required - shared secret, also stored in Make
//   CALENDAR_WEBAPP_URL      optional - Google Apps Script web app URL (see /calendar-apps-script)
//   CALENDAR_SECRET          optional - secret expected by that Apps Script
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase automatically.

const SB_URL = Deno.env.get("SUPABASE_URL")!;
const SB_KEY = Deno.env.get("SB_SECRET_KEY") ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const SERVICE_SECRET = Deno.env.get("BOOKING_SERVICE_SECRET") ?? "";
const CAL_URL = Deno.env.get("CALENDAR_WEBAPP_URL") ?? "";
const CAL_SECRET = Deno.env.get("CALENDAR_SECRET") ?? "";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

async function rpc(fn: string, args: Record<string, unknown>) {
  const res = await fetch(`${SB_URL}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(args),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${fn} failed (${res.status}): ${text}`);
  return text ? JSON.parse(text) : null;
}

// Sends a calendar instruction ({action: create|update|delete, ...}) to the Apps Script web app.
async function syncCalendar(calendarBody: string | undefined) {
  if (!calendarBody) return { synced: false, reason: "no calendar payload" };
  if (!CAL_URL || !CAL_SECRET) return { synced: false, reason: "calendar not configured" };
  try {
    const res = await fetch(`${CAL_URL}?secret=${encodeURIComponent(CAL_SECRET)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: calendarBody,
      redirect: "follow",
    });
    const data = await res.json().catch(() => ({}));
    return { synced: res.ok, eventId: data?.eventId as string | undefined, status: res.status };
  } catch (e) {
    return { synced: false, reason: String(e) };
  }
}

async function booking(action: "create" | "cancel" | "reschedule", inquiryId: number) {
  const fn = { create: "wa_create_booking", cancel: "wa_cancel_booking", reschedule: "wa_reschedule_booking" }[action];
  const result = await rpc(fn, { p_inquiry_id: inquiryId });
  let calendar: Record<string, unknown> = { synced: false, reason: "booking not saved" };
  if (result?.ok === "yes") {
    calendar = await syncCalendar(result.calendar_body);
    if (calendar.eventId && action !== "cancel") {
      await rpc("wa_set_event_id", { p_booking_id: result.booking_id, p_event_id: calendar.eventId });
    }
  }
  // Same shape the Make scenario already uses: ok, booking_id, client_body, owner_body (+ calendar status)
  const { calendar_body: _drop, ...rest } = result ?? {};
  return { ...rest, calendar };
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  if (!SERVICE_SECRET) return json({ error: "BOOKING_SERVICE_SECRET is not set" }, 500);
  if (!safeEqual(req.headers.get("x-service-secret") ?? "", SERVICE_SECRET)) return json({ error: "unauthorized" }, 401);

  let body: Record<string, any>;
  try { body = await req.json(); } catch { return json({ error: "invalid JSON" }, 400); }

  try {
    switch (body.action) {
      case "availability":
        if (!body.service) return json({ error: "service is required" }, 400);
        return json(await rpc("wa_free_slots", {
          p_service: String(body.service), p_from: body.from ?? null,
          p_days: Number(body.days ?? 7), p_per_day: Number(body.per_day ?? 4),
        }));
      case "create":
      case "cancel":
      case "reschedule":
        if (!Number.isFinite(Number(body.inquiry_id))) return json({ error: "inquiry_id is required" }, 400);
        return json(await booking(body.action, Number(body.inquiry_id)));
      case "confirm_deposit":
        if (!body.booking_id) return json({ error: "booking_id is required" }, 400);
        return json(await rpc("wa_confirm_deposit", { p_booking_id: String(body.booking_id), p_status: body.status ?? "paid" }));
      case "health":
        return json({ ok: "yes", calendar: CAL_URL && CAL_SECRET ? "configured" : "not configured" });
      default:
        return json({ error: "unknown action" }, 400);
    }
  } catch (e) {
    return json({ ok: "no", error: String(e) }, 500);
  }
});
