# Changelog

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
