# Salon Booking Automation

WhatsApp-based salon booking automation built with n8n, enabling clients to create, confirm, cancel, and enquire about appointments through an AI-powered chatbot.

---

## Problem Statement

The salon's existing appointment management process relies heavily on manual intervention from the salon owner. From the moment a client requests an appointment, the owner is responsible for communicating with the client, checking the booking calendar for availability, confirming appointment details, creating calendar entries, and manually handling booking modifications or cancellations.

This creates an unnecessary administrative workload, requiring the owner to dedicate significant time to repetitive booking-related activities that could otherwise be automated. It also introduces potential inefficiencies, such as delayed responses, scheduling conflicts, missed booking requests, and reduced availability to attend to other important business operations.

Following discussions and an analysis of the salon's existing booking process, an opportunity was identified to automate the entire appointment management lifecycle, from the initial client enquiry through to booking confirmation, modification, cancellation, and appointment management.

The objective is to introduce an automated booking workflow that allows clients to independently interact with a conversational assistant through WhatsApp, while the system handles the underlying scheduling operations and calendar management.

By automating routine booking interactions for clients who already know which services they require and when they would like to book, the salon owner can shift their attention away from administrative tasks and focus on broader business operations, customer experience, and clients who require personalised assistance or human intervention.

Ultimately, the goal is to minimise manual involvement in routine appointment management while maintaining an efficient, reliable, and client-friendly booking experience.

---

## Objectives

- Automate the salon's appointment booking process.
- Allow clients to interact with the booking system through WhatsApp.
- Enable clients to request new appointments.
- Automate appointment availability checking.
- Confirm bookings and create calendar entries automatically.
- Allow clients to enquire about existing bookings.
- Support appointment cancellations and modifications.
- Use AI to interpret natural-language client messages.
- Process image-based enquiries, including hairstyle identification and image analysis.
- Reduce the salon owner's administrative workload.
- Escalate complex enquiries to the salon owner when human intervention is required.

---

## Technologies & Integrations

### Core Platforms

| Technology | Purpose |
|---|---|
| n8n | Workflow automation and orchestration |
| WhatsApp Business Platform | Client communication interface |
| Meta for Developers | Application registration and integration management |
| Meta Graph API | WhatsApp API communication and messaging operations |
| Google Gemini | AI-powered text classification, image recognition, and processing |
| Anthropic Claude | AI agent reasoning and conversational processing |
| JSON | Workflow configuration, data exchange, and message structuring |

### Prerequisites & Technical Requirements

Building, configuring, and maintaining this automation requires familiarity with the following:

- REST APIs and HTTP requests.
- API authentication and credential management.
- Webhooks and event-driven architecture.
- JSON data structures and manipulation.
- Meta for Developers application configuration.
- Meta Graph API integration.
- WhatsApp Business Platform configuration.
- n8n workflow development, expressions, nodes, and sub-workflows.
- AI model integration and prompt engineering.
- Google Gemini API integration.
- Anthropic API integration.

### Required API Credentials

| Integration | Required Credentials / Configuration |
|---|---|
| Meta / WhatsApp | Access Token |
| WhatsApp Business | Phone Number ID |
| WhatsApp Business | WhatsApp Business Account ID |
| Meta Developer Application | App ID and App Secret |
| WhatsApp Webhooks | Callback URL and Verify Token |
| Google Gemini | API Key |
| Anthropic Claude | API Key |

All API credentials, access tokens, application secrets, and webhook verification tokens must be securely configured within n8n and must not be committed to version control.

---

## Workflow Architecture

The automation uses WhatsApp as the primary communication channel between clients and the salon's AI assistant.

Incoming messages are received through a WhatsApp webhook and processed within n8n. The workflow extracts and structures the incoming message data before classifying and routing it to the appropriate processing pipeline.

The system separates incoming messages into dedicated processing workflows:

- **Image Processing Workflow:** Handles image-based enquiries, image analysis, and hairstyle recognition.
- **Text Processing Workflow:** Handles text-based client requests, enquiry classification, AI-assisted responses, and booking-related conversational interactions.

AI models are integrated into the processing pipelines to interpret client requests and generate contextual responses.

The system is designed to evolve into a fully automated appointment management solution, incorporating calendar availability checking, booking creation, cancellation, modification, conversational memory, and human handover.

---

## Current Development Status

| Component | Status |
|---|---|
| WhatsApp webhook integration | Implemented |
| Incoming message processing | Implemented |
| Message data extraction and structuring | Implemented |
| Message classification and routing | In development |
| Image processing workflow | Functional |
| Hairstyle recognition | Functional |
| Image analysis | Functional |
| Text classification | In development |
| AI conversational agent | In development |
| Conversational memory | Planned |
| Calendar integration | Planned |
| Appointment availability checking | Planned |
| Automated booking creation | Planned |
| Appointment cancellation | Planned |
| Appointment modification | Planned |
| Human handover | Planned |

---

## Future Improvements

- Implement persistent conversational memory.
- Integrate salon appointment calendars.
- Automate availability checking.
- Implement appointment creation and confirmation.
- Implement appointment cancellation and modification.
- Improve AI intent classification.
- Introduce human handover for complex client requests.
- Implement error handling and workflow monitoring.
- Improve conversation context retention.
- Implement validation to prevent conflicting bookings.
- Introduce logging and analytics for workflow performance.

---

## Security Considerations

- Store API credentials securely within n8n.
- Never expose access tokens, API keys, or application secrets in committed files.
- Avoid committing sensitive webhook URLs or verification tokens.
- Validate incoming webhook requests.
- Apply appropriate access control to workflow configurations.
- Protect client information and appointment data.
- Ensure AI workflows only receive information required to process a client's request.

---

## Repository Structure

Workflow exports are maintained in JSON format to support version control, documentation, backup, and workflow portability.

The repository may contain the main workflow alongside independently maintained sub-workflows for specific processing responsibilities, including image analysis and text-based AI processing.

---

## Project Status

This project is actively under development. Current work focuses on implementing and refining WhatsApp message processing, AI-based classification, image recognition, and conversational interaction before integrating the complete appointment booking lifecycle.

---

## Migration to Make.com + Gemini (December 2026)

The automation now runs on **Make.com** instead of n8n. n8n's free trial restricts usage once it ends, whereas Make's free plan lets the salon keep running and building automations at no cost. The original n8n exports are kept in this repo for reference.

The "brain" of the assistant is now **Google Gemini** (`gemini-3.5-flash-lite`) instead of Anthropic Claude. Gemini handles both the conversation and the hairstyle photo analysis.

### Make scenarios (`make-scenarios/`)

| File | Purpose |
|---|---|
| `salon-booking-whatsapp-assistant.blueprint.json` | Main flow: WhatsApp trigger, Supabase turn logging, Gemini reply, booking create/cancel/reschedule, owner notifications |
| `hairstyle-classifier-subscenario.blueprint.json` | Called by the main flow for photos. Returns Style name, Color and Key features only |
| `appointment-reminders.blueprint.json` | Every 15 minutes, sends WhatsApp reminder templates for upcoming bookings |

All values in the `Config` module of each blueprint are placeholders. Import a blueprint into Make (Scenario > ... > Import Blueprint), then fill in your own values. Secrets must stay in Make and never be committed; `.gitignore` blocks common secret files.

### Backend

Supabase (Postgres) stores clients, inquiries, services and bookings. The Make scenarios call its `wa_*` RPC functions (`wa_start_turn`, `wa_build_claude_request`, `wa_finish_turn`, `wa_create_booking`, `wa_cancel_booking`, `wa_reschedule_booking`, `wa_due_reminders`, and so on). The database schema and functions are not exported in this repo yet.

### Receptionist behaviour

- Persona: receptionist for African Hair Salon Studio (braiding, Bohemian & Goddess braids, wig installs and maintenance).
- Identifies the style, lists available lengths, gives the average duration, and suggests free slots based on the booked-slots calendar.
- Open Monday to Sunday, 08:00 to 18:00. Styles longer than 4 hours must start in the morning (before 12:00).
- Short, friendly, human replies.

---

## Setup requirements and how this was built

### Meta business app (required)

This workflow needs a **Meta (Facebook) developer app connected to WhatsApp**:

1. Create a Meta business app at Meta for Developers.
2. Add the **WhatsApp** product to the app and complete the WhatsApp integration (phone number, business account, access token).
3. In Make, use the **WhatsApp Business Cloud > Watch Events** trigger. It asks you to create a webhook and connect your business or business app to it. Once the webhook is registered with Meta, the scenario can run.

Without a Meta app that is specifically connected to WhatsApp, the trigger never receives messages.

### Graph API knowledge

Working knowledge of the **Meta Graph API** is needed to make API requests that check the app is registered to the business account on Meta (for example, confirming the phone number ID, the WhatsApp Business Account ID and the allowed recipient list). Most of the debugging on this project was done through Graph API requests.

### Supabase as the knowledge base

A **Supabase** database stores every previous chat and query: clients, inquiries, bookings and services. That history is fed back into the **Gemini API** on each turn, so it acts as Gemini's knowledge base and conversational memory.

### Debugging tools

Anthropic's **Claude** was used as a tool to help debug and make the relevant changes to the scenarios and database when needed. The assistant itself runs on Gemini.

---

## Booking microservice (Supabase Edge Function)

`supabase/functions/booking-service` is a small HTTPS service that owns calendar and booking logic. The Make scenario's create / cancel / reschedule routes call it instead of talking to the database and Google Calendar step by step.

| Action | What it does |
|---|---|
| `availability` | Free slots for a style, from opening hours, seats per slot and the "long styles start before 12:00" rule |
| `create` / `cancel` / `reschedule` | Runs the booking rules in Supabase, then syncs the event to Google Calendar |
| `confirm_deposit` | Marks a booking's deposit as paid, waived or pending |

- **Seats per slot:** `wa_settings.capacity` (15) clients can book the same time. Bookings overlapping a slot count against it.
- **Deposits:** each booking stores its price and a deposit (`wa_settings.deposit_percent`, default 25%). The confirmation asks the client to send proof of payment, and the owner marks it paid.
- **Google Calendar:** deploy `calendar-apps-script/Code.gs` as a web app, then set `CALENDAR_WEBAPP_URL` and `CALENDAR_SECRET` as function secrets. Until then bookings work and calendar sync is skipped.
- **Security:** requests need the header `x-service-secret` matching the `BOOKING_SERVICE_SECRET` function secret (also stored in Make as `BOOKING_SERVICE_SECRET`).
- The SQL changes are in `supabase/migrations/`.


---

## Web app (customer chat + staff dashboard)

`web/` is a React (Vite) app on top of the same Supabase database and Make/Gemini bot. Customers chat (and can link their WhatsApp number); staff and the owner monitor chats, switch the bot on or off per chat and get live notifications.

### Run it locally
1. `cd web && npm install`
2. Copy `.env.example` to `.env.local` and fill in your own values (never commit this file):
   - `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (from Supabase, Project Settings, API; the *publishable* key only)
   - `VITE_SALON_WHATSAPP` (the salon's WhatsApp number, digits only; used for the "Open WhatsApp" button)
3. `npm run dev` and open the address Vite prints.

### Set up the backend
1. Run the files in `supabase/migrations/` in order (web chat schema, then phone link).
2. Deploy `supabase/functions/chat-relay` (verify JWT on) and insert the Make webhook URL: `insert into web_private_config (key, value) values ('make_webhook_url', '<your Make web chat webhook URL>');`
3. Create the Make scenario "Salon Booking - Web Chat Assistant" (webhook, then the same Gemini and Supabase steps as the WhatsApp scenario, ending in `web_apply`) and keep your keys in its Config module only.
4. In Supabase Auth, create three test users and give them roles in `user_roles` (`customer`, `staff`, `owner`).

### Test access (for assessors)
Use made-up test data only. Test accounts (passwords are sent to assessors by email, not stored in this repository):

| Role | Email |
|---|---|
| Customer | `customer@salon-demo.test` |
| Staff | `staff@salon-demo.test` |
| Owner | `owner@salon-demo.test` |

Customers can also create their own account with "Create an account".

### Security notes
- Row Level Security is enabled on every table: customers only see their own chat; staff and owners see all chats; the Make webhook URL and all keys stay server-side.
- Only the publishable Supabase key is used in the browser. Secret keys, WhatsApp tokens and the Gemini key live only in Make and Supabase function secrets.
