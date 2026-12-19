# OCHRE — website and lead platform

The website of OCHRE, an independent digital design studio, plus the business system behind it:
multilingual site (English, Russian, Arabic with right-to-left layout), sales funnel, lead capture,
lead scoring, CRM admin, automations and analytics.

## Stack

- **Next.js 16** (App Router) on **Vercel**
- **Supabase** Postgres (EU, Frankfurt) for leads, settings and logs
- Tailwind CSS 4, self-hosted Google fonts (Cormorant Garamond, Manrope, Noto Naskh Arabic, IBM Plex Sans Arabic)
- Optional: Resend (email), Telegram Bot API, Cloudflare Turnstile, Cal.com/Calendly

## Structure

| Path | What it is |
| --- | --- |
| `src/app/(site)/[lang]/…` | Public pages for `/en`, `/ru`, `/ar` |
| `src/app/admin/…` | Password-protected admin dashboard (`/admin`) |
| `src/app/api/lead` | All lead forms (inquiry, consultation, resources, audit) |
| `src/app/api/telegram/webhook` | Telegram bot |
| `src/app/api/cron/follow-ups` | Daily follow-up check (Vercel Cron) |
| `src/lib/dictionaries/{en,ru,ar}.ts` | All website text, including emails and bot messages |
| `src/proxy.ts` | Sends `/` to the visitor's saved or browser language |
| `supabase/migrations/` | Database schema, scoring and security functions |

## Security model

- Every table has Row Level Security enabled with **no** public policies: the public key alone can read or write nothing.
- The server talks to the database only through `SECURITY DEFINER` functions that require `SERVER_RPC_SECRET`,
  which exists only in Vercel's server environment, never in the browser or this repository.
- Admin sessions are signed, HTTP-only, `SameSite=Strict` cookies; passwords are stored as scrypt hashes; login is rate limited.
- Forms: server-side validation (zod), honeypot, minimum fill time, IP-hash and per-email rate limits, duplicate-submission guard, optional Turnstile.
- IP addresses are never stored, only salted hashes used for rate limiting.

## Environment variables

See `.env.example`. Required: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SERVER_RPC_SECRET`, `SESSION_SECRET`.
Everything else switches on an optional integration; the admin **Integrations** page shows what is active.

## Activating optional integrations

**Email (Resend, free tier 3,000 emails/month):** create an account, verify the sending domain (add the DNS records Resend shows
at the domain registrar), then set `RESEND_API_KEY`, `EMAIL_FROM` and optionally `EMAIL_REPLY_TO` in Vercel.

**Telegram studio alerts and bot:** create a bot with @BotFather, set `TELEGRAM_BOT_TOKEN`; send the bot a message and put your chat id
in `TELEGRAM_STUDIO_CHAT_ID`. For the visitor bot, set a random `TELEGRAM_WEBHOOK_SECRET` and register the webhook:

```
https://api.telegram.org/bot<TOKEN>/setWebhook?url=https://ochre.it.com/api/telegram/webhook&secret_token=<TELEGRAM_WEBHOOK_SECRET>
```

Then add the bot's username in Admin → Website settings.

**WhatsApp:** add the number in Admin → Website settings. This is click-to-chat only (no automated replies);
automation needs the WhatsApp Business Platform API, which is not connected.

## Local development

```
npm install
cp .env.example .env.local   # fill in values
npm run dev
```
