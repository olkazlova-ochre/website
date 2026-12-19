create extension if not exists pgcrypto with schema extensions;
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table private.config (key text primary key, value text not null);

create table public.settings (
  key text primary key,
  value jsonb not null,
  is_public boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_activity_at timestamptz not null default now(),
  origin text not null default 'inquiry',
  name text, email text, company text, website text, country text,
  preferred_language text not null default 'en',
  phone text, telegram_username text, telegram_chat_id bigint,
  preferred_channel text,
  services text[] not null default '{}',
  budget_range text, timeline text, industry text, business_type text,
  description text, objective text, audience text, outcome text,
  source text not null default 'direct',
  utm_source text, utm_medium text, utm_campaign text, utm_term text, utm_content text,
  referrer text, landing_page text,
  score int not null default 0,
  score_breakdown jsonb not null default '[]',
  score_adjustment int not null default 0,
  priority text not null default 'low',
  status text not null default 'NEW' check (status in ('NEW','CONTACTED','QUALIFIED','DISCOVERY','PROPOSAL_SENT','NEGOTIATION','WON','LOST','NURTURE')),
  project_value numeric,
  project_completed_at timestamptz,
  next_follow_up_at timestamptz,
  marketing_consent boolean not null default false,
  privacy_consent_at timestamptz,
  consent_text text,
  notes text
);
create index on public.leads (created_at desc);
create index on public.leads (status);
create index on public.leads (lower(email));

create table public.lead_activities (
  id bigint generated always as identity primary key,
  lead_id uuid not null references public.leads(id) on delete cascade,
  created_at timestamptz not null default now(),
  type text not null, message text, data jsonb not null default '{}', actor text not null default 'system'
);
create index on public.lead_activities (lead_id, created_at desc);

create table public.consultation_bookings (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references public.leads(id) on delete cascade,
  created_at timestamptz not null default now(),
  preferred_date date, preferred_time text, timezone text, channel text, topic text,
  status text not null default 'REQUESTED' check (status in ('REQUESTED','CONFIRMED','RESCHEDULED','CANCELLED','COMPLETED'))
);

create table public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  language text not null default 'en',
  status text not null default 'subscribed' check (status in ('subscribed','unsubscribed')),
  source text, consent_at timestamptz not null default now(), consent_text text,
  unsubscribe_token text not null default encode(extensions.gen_random_bytes(18),'hex'),
  created_at timestamptz not null default now(), unsubscribed_at timestamptz
);

create table public.resource_downloads (
  id bigint generated always as identity primary key,
  lead_id uuid references public.leads(id) on delete cascade,
  resource text not null, created_at timestamptz not null default now()
);

create table public.audit_results (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references public.leads(id) on delete set null,
  created_at timestamptz not null default now(),
  language text, overall int, scores jsonb, answers jsonb
);

create table public.conversations (
  chat_id bigint primary key,
  channel text not null default 'telegram',
  language text, state text not null default 'start', data jsonb not null default '{}',
  lead_id uuid references public.leads(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table public.automation_logs (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  workflow text not null, step text not null, status text not null check (status in ('success','skipped','error')),
  lead_id uuid references public.leads(id) on delete set null,
  detail text
);
create index on public.automation_logs (created_at desc);

create table public.website_events (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name text not null, path text, lang text, session_id text, source text, props jsonb not null default '{}'
);
create index on public.website_events (created_at desc);
create index on public.website_events (name);

create table private.rate_limits (
  key text primary key, window_start timestamptz not null, count int not null
);

-- RLS on, no policies: nothing is readable or writable with the public key.
do $$ declare t text; begin
  foreach t in array array['settings','leads','lead_activities','consultation_bookings','newsletter_subscribers','resource_downloads','audit_results','conversations','automation_logs','website_events'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop; end $$;
