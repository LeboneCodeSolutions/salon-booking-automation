# Changelog

## 2026-12-09 - Web app, staff dashboard and WhatsApp linking

### Web app (`web/`, React + Vite + Supabase)
- **Login and roles**: Supabase Auth (email + password). Roles `customer`, `staff`, `owner` live in `user_roles`; new sign-ups become customers automatically.
- **Customer chat**: chat with the same Gemini receptionist as WhatsApp. Send photos, videos and voice notes (private storage bucket), see opening hours Monday to Sunday.
- **Staff / owner dashboard**: live chat list, per-chat bot on/off toggle (switch between automation and manual replies), activity feed with pop-ups (new booking, cancellation, customer needs a person, AI error). The page refreshes every 3 seconds on top of Supabase Realtime.
- **Link WhatsApp**: a customer adds their number, sends `LINK <code>` from WhatsApp to prove it is theirs, and then one conversation (history, bookings, reminders) works on both the web and WhatsApp. The panel can be dismissed.

### Backend
- **Make**: new scenario "Salon Booking - Web Chat Assistant" (webhook, Gemini, Supabase functions).
- **Edge Function** `chat-relay`: the browser calls it with the user's login; it checks the user owns the message and then triggers Make, so the Make webhook URL never reaches the browser.
- **Database** (`supabase/migrations/20261208_web_chat_schema.sql`, `20261209_phone_link_whatsapp.sql`): tables, Row Level Security, realtime, private storage bucket, `web_start_turn` / `web_apply`, phone-link functions and the WhatsApp mirroring trigger. Security is enforced by the database, not by the app.

### Known limits
- The Make plan allows 2 active scenarios; WhatsApp assistant, web chat and the hairstyle classifier cannot all run together.
- The WhatsApp access token must be renewed in Make (`WA_TOKEN`) when it expires; until then WhatsApp replies fail.
- Photos and voice notes sent on the web are stored and shown to staff, but the bot does not read them yet.
- Staff replies typed in the dashboard are not yet forwarded to the customer's WhatsApp, and the per-chat bot toggle only controls the web path.
- No keys, tokens or passwords are committed. Configure them as described in the README.

## 2026-12-04 - Receptionist persona, pricing, deposits, testing and fixes

### Workflow (Make.com + Gemini + Supabase)
- **Persona**: bot is now the receptionist for *African Hair Salon Studio* (braids, Bohemian & Goddess braids, wig installs/maintenance). It identifies the style, lists lengths, gives the average duration and price, and suggests slots from the calendar. Short, friendly, human tone.
- **Rules**: open Mon-Sun 08:00-18:00; styles longer than 4 hours can only start at 08:00 or before 12:00 (enforced in the database, not just the prompt).
- **Image analyzer**: the Hairstyle Classifier sub-scenario returns only `Style name`, `Color`, `Key features`. Its webhook data structure was fixed ("not determined yet" warning).
- **Data**: new `wa_hairstyles` (descriptions, lengths, average ZAR prices) alongside `wa_services` (durations and prices); capacity raised to 15 concurrent bookings; 25% deposit tracking on bookings.
- **Booking microservice**: Supabase Edge Function `booking-service` (availability, create, cancel, reschedule, deposit confirm, Google Calendar sync via Apps Script). The live scenario currently uses the direct RPC + calendar route.

### Fixes from testing
- Duplicate bookings: repeated "yes confirm" created a second identical booking. `wa_create_booking` is now idempotent.
- Gemini `503 high demand` produced a false "technical problem / team will get back to you" handover. The bot now asks the client to resend.
- Details in `docs/TEST_REPORT.md`.

### Added
- `supabase/migrations/20261204_workflow_updates.sql`
- `docs/TEST_REPORT.md`
