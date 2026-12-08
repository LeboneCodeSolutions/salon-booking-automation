# Conversation test report (2026-12-04)

28 messages, 9 simulated clients, replayed through the live database + Gemini path by a temporary Make scenario (removed afterwards). WhatsApp send and calendar were not exercised.

## Passed
Greeting -> style -> price/length/duration -> slot -> confirm -> booking; cancel; reschedule; after-hours (19:00) and before-opening (06:00) refused; long style at 14:00 moved to 08:00; "make a booking for the closure wig" no longer reschedules an existing booking.

## Bottlenecks
| # | Finding | Status |
|---|---------|--------|
| 1 | Duplicate booking on repeated confirmation | Fixed (idempotent create) |
| 2 | Gemini 503 -> false handover message (~13% of calls in the test) | Soft fallback added; automatic retry still to do |
| 3 | Reply latency 1.5-10 s (avg ~3.5 s); scenario is sequential so messages queue | Open |
| 4 | ~9-11 Make operations per message (free-plan credits) | Open |
| 5 | Booking created without an explicit "shall I lock that in?" step | Open |
| 6 | Handover/owner notification needs `owner_wa_id` set | Open (configuration) |
| 7 | WhatsApp temporary token expiry; calendar needs Apps Script web app | Open (configuration) |
