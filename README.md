# African Hair Salon Studio: booking assistant

A WhatsApp and web booking system for a hair salon. Clients chat with **Nomalanga**, an AI booking assistant, to book, change or cancel appointments at any hour. The owner and staff run the salon from a dashboard and can step into any chat.

> **Disclaimer.** This is a demonstration project. All clients, bookings, prices and chats in the live site are made-up test data; please do not enter real personal details. The WhatsApp number is a Meta test number, so only people added as test recipients can message it. Nomalanga is an AI assistant, not a person, and she says so when asked; a team member can take over any chat at any time. Salon-owner comments in the walkthrough are used with her permission.

**Live site:** https://lebonecodesolutions.github.io/salon-booking-automation/
**Test logins:** one account each for owner, staff and customer. The passwords are not stored in this repository; they are sent to the assessors by email.

---

## Contents

1. [The problem](#the-problem)
2. [How to use the site](#how-to-use-the-site)
3. [Booking rules](#booking-rules)
4. [How it works](#how-it-works)
5. [Run it yourself](#run-it-yourself)
6. [Deploy to GitHub Pages](#deploy-to-github-pages)
7. [Make.com scenarios](#makecom-scenarios)
8. [Database](#database)
9. [Security](#security)
10. [Troubleshooting](#troubleshooting)
11. [Repository layout](#repository-layout)
12. [What is next](#what-is-next)

---

## The problem

Independent salons take bookings by hand in WhatsApp. Replies come hours late, long braiding sessions get double-booked, deposits and price changes live in chat history, and the owner cannot see at a glance who is waiting or what is booked. This project automates the routine booking conversation and gives the team one place to see and manage everything, so the owner can spend time on clients who need a person.

---

## How to use the site

Open the live site and sign in or create an account. What you see depends on your role.

### Customer

Anyone who signs up with a first name, surname and email is a customer.

| Menu item | What it does |
|---|---|
| **Chat** | Talk to Nomalanga to ask about styles and prices, book, reschedule or cancel. Send a photo of a hairstyle and she identifies it. Say "I want a person" and the team takes over. A badge shows unread replies. |
| **WhatsApp** | Link your phone number so Nomalanga recognises you on WhatsApp too. Logging out of the site never unlinks WhatsApp. |
| **My bookings** | Upcoming and potential bookings, and past ones. |
| **Reviews** | Read reviews and post your own. |
| **How it works** | A short guide to the site and to linking WhatsApp. |
| **Profile icon (top right)** | First name, surname, date of birth, profile picture, password. |

If the owner has added social links (Facebook, Instagram, TikTok and so on), they appear as buttons at the top. Links that are not filled in are hidden.

### Staff

A simpler dashboard. The owner adds staff; nobody can make themselves staff at sign-up.

| Menu item | What it does |
|---|---|
| **Dashboard** | Your home: chat counts, next bookings, who is waiting for a person. |
| **Chats** | All client chats. Search by name or ID, filter (All, Nomalanga on, Needs a person), switch Nomalanga off for a chat to take over, and **Reply**. |
| **Bookings** | Confirmed, potential and cancelled bookings. Record deposits, cancel, and open **View all bookings** for the shared Google Sheet. |
| **Calendar** | Day, Week and Month views with booked and available days. |
| **Billing** | Outstanding payments. |
| **Client accounts** | Existing and potential clients. |
| **Reviews** | Client reviews. |
| **Bell and profile icon (top right)** | Notifications (new chat, chat needing a person, new booking) and your profile and picture. |

### Owner

Everything staff can do, plus:

| Menu item | What it does |
|---|---|
| **Staff** | Add a staff member by email. If they already have an account they become staff now; otherwise the first time they sign up with that email. Remove staff access. The team list shows profile pictures. |
| **Update pricing** | One card per hairstyle with the current price, the previous price and a green (up) or red (down) percentage change. Type a new price and press **Update**. **Add hairstyle** creates a new style with its price and estimated time. Nomalanga quotes new prices straight away. |
| **Train Nomalanga** | Set her age, culture and identity, job role, tone, languages, greeting and example quotes. The form rebuilds her instructions. She always says she is an AI if sincerely asked. |
| **Profile icon** | Business name and logo, social links, your own picture and password. |

### Everyone

- **Forgot password?** on the login page sends a reset email.
- The side menus carry a Kente and Mudcloth-style pattern in terracotta, ochre and green.

---

## Booking rules

These are enforced in the database, so the assistant cannot break them.

- Open every day, 08:00 to 18:00.
- At most **15 clients at the same time**.
- A **25% deposit** secures a booking.
- Styles longer than **6 hours**: at most **4 may start in the morning** (before 12:00) and **4 in the afternoon** each day. Other styles can start at any time the salon is open.
- A booking must finish by closing time.

---

## How it works

```
Client (WhatsApp or website)
        |
        v
  Make.com scenario  <---- Gemini (replies, hairstyle photos)
        |
        v
  Supabase (Postgres, Auth, Storage, Realtime, Edge Functions)
        ^
        |
  React dashboard (GitHub Pages)  <---- owner, staff, customers
```

- **Web app:** React 19 and Vite, using `@supabase/supabase-js`, `react-icons` and Poppins. Hosted free on GitHub Pages.
- **Backend:** Supabase. Tables have row-level security, and the dashboard calls `SECURITY DEFINER` functions that check the caller's role inside.
- **Automation:** Make.com scenarios receive WhatsApp and web-chat messages, ask Gemini for a reply, and call database functions to create, move or cancel bookings.
- **AI:** Google Gemini writes replies and identifies hairstyles from photos.

---

## Run it yourself

You need Node 22 or newer and a Supabase project.

```bash
git clone https://github.com/LeboneCodeSolutions/salon-booking-automation.git
cd salon-booking-automation/web
cp .env.example .env        # then fill in the three values below
npm install
npm run dev                 # http://localhost:5173
```

`web/.env`:

```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
VITE_SALON_WHATSAPP=27000000000
```

Use the **publishable** key only. Never put a secret key in the web app. `VITE_SALON_WHATSAPP` is the salon's WhatsApp number in digits; it powers the "Link my WhatsApp" button.

Other commands: `npm run build` (production build into `web/dist`), `npm run lint`.

### Set up the database

Apply the files in `supabase/migrations/` in date order in the Supabase SQL editor, then deploy the Edge Functions in `supabase/functions/` (`chat-relay`, `booking-service`). Some later changes were applied directly in Supabase; they are listed as comments at the end of `20261214_staff_social_billing_reviews.sql` and in `CHANGELOG.md`.

Create the first owner by signing up on the site, then in Supabase run:

```sql
insert into user_roles (user_id, role)
select id, 'owner' from auth.users where email = 'you@example.com'
on conflict (user_id) do update set role = 'owner';
```

---

## Deploy to GitHub Pages

The workflow `.github/workflows/deploy-pages.yml` builds `web/` and publishes it on every push to `main`.

One-time setup in the GitHub repo:

1. **Settings > Pages > Source:** GitHub Actions.
2. **Settings > Secrets and variables > Actions:** add secrets `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`, and optionally the variable `VITE_SALON_WHATSAPP`.
3. In Supabase: **Authentication > URL Configuration**, set **Site URL** to the Pages address and add it to **Redirect URLs**. Without this, password-reset emails point to the wrong place.

---

## Make.com scenarios

Blueprints live in `make-scenarios/`. Import each with **Scenario > ... > Import Blueprint** and replace every placeholder in its `Config` module with your own values.

| Scenario | Purpose |
|---|---|
| Web Chat Assistant | Handles messages typed on the website |
| WhatsApp Assistant | Handles WhatsApp messages: Gemini reply, booking create, cancel and reschedule, hand-over to the owner |
| Hairstyle Classifier | Called for photos; returns style name, colour and key features |
| Appointment Reminders | Every 15 minutes, sends WhatsApp reminders for upcoming bookings |

The free Make plan allows two active scenarios, so Web Chat Assistant and WhatsApp Assistant are the two to keep on. Make switches a scenario off after repeated errors; an expired WhatsApp token is the usual cause.

To receive WhatsApp messages you need a Meta developer app with the WhatsApp product, a phone number, and an access token, connected through the **WhatsApp Business Cloud > Watch Events** trigger.

---

## Database

Main tables: `wa_clients`, `wa_hairstyles`, `wa_services`, `wa_bookings`, `customer_profiles`, `user_roles`, `staff_invites`, `reviews`, `price_history`, `agent_profile`, `wa_settings`, and the chat tables for the website.

Client IDs are shown as `C-0001` for website customers and `W-<number>` for clients who only use WhatsApp. Booking rules live in `wa_slot_error`; business settings such as the 6-hour limit are rows in `wa_settings`. `agent_rebuild_instructions` turns the Train Nomalanga form into her system prompt.

---

## Security

- No keys, tokens or passwords are committed. The web app holds only the publishable Supabase key, which is safe to expose.
- Secrets live in Make (the `Config` module), Supabase Edge Function secrets and GitHub Actions secrets.
- Owner-only actions (pricing, staff, training, business profile) check the role inside the database function, not only in the browser.
- Staff can only be added by the owner. Customers cannot promote themselves.
- Rotate any key that has appeared in logs or screenshots.

---

## Troubleshooting

| Symptom | Likely cause and fix |
|---|---|
| Blank page or "invalid supabaseUrl" in the console | The repo secrets `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` are missing or wrong. Fix them and re-run the Pages workflow. |
| Old design after an update | Hard-refresh the browser (Cmd+Shift+R or Ctrl+Shift+R). |
| Password-reset email opens the wrong page | Set the Supabase **Site URL** and **Redirect URLs** to the Pages address. |
| Nomalanga stops replying on WhatsApp | The WhatsApp token has expired, or Make switched the scenario off. Renew the token in the `Config` module and turn the scenario back on. |
| "Link my WhatsApp" opens the wrong number | Set `VITE_SALON_WHATSAPP` (digits only, with country code) and redeploy. |
| `git pull` fails after the history was cleaned | Re-clone, or run `git fetch` then `git reset --hard origin/main` (this discards unpushed local changes). |

---

## Repository layout

```
web/                    React app (src/App, components, customerChat, dashboard, login, database)
supabase/migrations/    SQL migrations, in date order
supabase/functions/     Edge Functions: chat-relay, booking-service
make-scenarios/         Make.com blueprints (placeholders only)
calendar-apps-script/   Google Apps Script web app that writes bookings to a Google Calendar
docs/                   Test report and changelog
Sub-Workflows/, salon-booking-automation.json
                        Original n8n prototype, kept for reference; the live system uses Make.com
.github/workflows/      GitHub Pages deployment
```

---

## What is next

- Link the dashboard calendar to Google Calendar.
- Add confirmed bookings to the shared Google Sheet automatically.
- Let Nomalanga remember each client's likes and dislikes.
- Online deposit payments.
- Pilot with the salon and measure after-hours bookings, reply time and no-shows.
