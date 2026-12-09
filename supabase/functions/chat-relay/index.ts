import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });

// Relays a customer's saved message to the Make scenario that runs the bot.
// The caller must be signed in and own the message; the Make URL never reaches the browser.
// Deploy with verify_jwt = true. The Make webhook URL lives in public.web_private_config
// (key 'make_webhook_url'), readable only through the web_hook_url() function.
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const auth = req.headers.get("Authorization") ?? "";
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: auth } },
    });
    const { message_id } = await req.json();
    if (!Number.isInteger(message_id)) return json({ error: "message_id required" }, 400);

    const { data: url, error } = await sb.rpc("web_hook_url", { p_message_id: message_id });
    if (error) return json({ error: "lookup failed" }, 500);
    if (!url) return json({ error: "not allowed or not configured" }, 403);

    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message_id }),
    });
    return json({ ok: r.ok }, r.ok ? 200 : 502);
  } catch (_e) {
    return json({ error: "relay failed" }, 500);
  }
});
