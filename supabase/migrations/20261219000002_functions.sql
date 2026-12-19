-- Secret check: the website server holds the secret; the browser never does.
create or replace function private.assert_secret(p_secret text) returns void
language plpgsql security definer set search_path = '' as $$
declare v text;
begin
  select value into v from private.config where key = 'server_secret_sha256';
  if v is null or p_secret is null or encode(extensions.digest(p_secret, 'sha256'), 'hex') <> v then
    raise exception 'unauthorized' using errcode = '42501';
  end if;
end $$;

create or replace function private.setting(p_key text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select value from public.settings where key = p_key
$$;

create or replace function private.rate_ok(p_key text, p_max int, p_seconds int) returns boolean
language plpgsql security definer set search_path = '' as $$
declare r private.rate_limits%rowtype;
begin
  if p_key is null then return true; end if;
  select * into r from private.rate_limits where key = p_key for update;
  if not found then
    insert into private.rate_limits values (p_key, now(), 1) on conflict (key) do update set count = private.rate_limits.count + 1;
    return true;
  end if;
  if r.window_start < now() - make_interval(secs => p_seconds) then
    update private.rate_limits set window_start = now(), count = 1 where key = p_key;
    return true;
  end if;
  if r.count >= p_max then return false; end if;
  update private.rate_limits set count = count + 1 where key = p_key;
  return true;
end $$;

-- Explainable lead score. Rules live in settings.scoring and settings.budget_ranges.
create or replace function private.compute_score(l public.leads) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  cfg jsonb := coalesce(private.setting('scoring'), '{}');
  budgets jsonb := coalesce(private.setting('budget_ranges'), '[]');
  b int := 0; c int := 0; t int := 0; s int := 0; biz int := 0; ct int := 0;
  dlen int := length(coalesce(l.description, ''));
  core text[];
  reasons jsonb := '[]';
  total int; thr jsonb; prio text;
begin
  select coalesce((select (e->>'points')::int from jsonb_array_elements(budgets) e where e->>'id' = l.budget_range), 0) into b;
  b := least(b, 30);

  c := case when dlen >= 200 then 12 when dlen >= 80 then 8 when dlen >= 20 then 4 else 0 end
     + case when coalesce(l.objective,'') <> '' then 4 else 0 end
     + case when coalesce(l.audience,'') <> '' then 2 else 0 end
     + case when coalesce(l.outcome,'') <> '' then 2 else 0 end;
  c := least(c, 20);

  t := coalesce((cfg->'timeline_points'->>coalesce(l.timeline,''))::int, 0);
  t := least(t, 15);

  select coalesce(array_agg(x), '{}') into core from jsonb_array_elements_text(coalesce(cfg->'core_services', '[]')) x;
  if l.services && core then s := 14;
  elsif cardinality(l.services) > 0 then s := 6; end if;
  if cardinality(l.services) >= 2 and s > 0 then s := s + 4; end if;
  if s > 0 and dlen >= 80 then s := s + 2; end if;
  s := least(s, 20);

  biz := case when coalesce(l.company,'') <> '' then 5 else 0 end
       + case when coalesce(l.website,'') <> '' then 3 else 0 end
       + case when coalesce(l.industry,'') <> '' then 2 else 0 end;

  ct := case when coalesce(l.email,'') <> '' then 2 else 0 end
      + case when coalesce(l.phone,'') <> '' or coalesce(l.telegram_username,'') <> '' or l.telegram_chat_id is not null then 2 else 0 end
      + case when coalesce(l.country,'') <> '' then 1 else 0 end;

  reasons := jsonb_build_array(
    jsonb_build_object('key','budget','points',b,'max',30,'note',coalesce(l.budget_range,'not given')),
    jsonb_build_object('key','clarity','points',c,'max',20,'note',dlen || ' characters of description'),
    jsonb_build_object('key','timeline','points',t,'max',15,'note',coalesce(l.timeline,'not given')),
    jsonb_build_object('key','service','points',s,'max',20,'note',coalesce(array_to_string(l.services, ', '),'none')),
    jsonb_build_object('key','business','points',biz,'max',10,'note','company/website/industry'),
    jsonb_build_object('key','contact','points',ct,'max',5,'note','email/phone or telegram/country')
  );
  total := greatest(0, least(100, b + c + t + s + biz + ct + coalesce(l.score_adjustment, 0)));
  thr := coalesce(cfg->'thresholds', '{"high":80,"qualified":60,"potential":40}');
  prio := case when total >= (thr->>'high')::int then 'high'
               when total >= (thr->>'qualified')::int then 'qualified'
               when total >= (thr->>'potential')::int then 'potential'
               else 'low' end;
  return jsonb_build_object('total', total, 'priority', prio, 'breakdown', reasons);
end $$;

create or replace function private.rescore(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare l public.leads; r jsonb;
begin
  select * into l from public.leads where id = p_id;
  r := private.compute_score(l);
  update public.leads set score = (r->>'total')::int, priority = r->>'priority', score_breakdown = r->'breakdown', updated_at = now() where id = p_id;
  return r;
end $$;

create or replace function private.clean(p jsonb, k text, maxlen int default 500) returns text
language sql immutable as $$
  select nullif(left(btrim(p->>k), maxlen), '')
$$;

-- Workflow A/C entry point: create or update a lead from any capture channel.
create or replace function public.submit_lead(p_secret text, p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_email text := lower(private.clean(p, 'email', 254));
  v_origin text := coalesce(private.clean(p, 'origin', 40), 'inquiry');
  v_id uuid; v_new boolean := true; v_dup boolean := false; r jsonb; v_services text[];
  v_existing public.leads;
begin
  perform private.assert_secret(p_secret);
  if v_email is null and (p->>'telegram_chat_id') is null then raise exception 'email_required'; end if;
  if v_email is not null and v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'email_invalid'; end if;
  if not private.rate_ok('ip:' || coalesce(p->>'ip_hash','none'), 12, 3600) then raise exception 'rate_limited'; end if;
  if v_email is not null and not private.rate_ok('email:' || v_email, 8, 3600) then raise exception 'rate_limited'; end if;

  select coalesce(array_agg(left(x, 60)), '{}') into v_services
    from (select jsonb_array_elements_text(coalesce(p->'services','[]')) x limit 12) s;

  if v_email is not null then
    select * into v_existing from public.leads where lower(email) = v_email order by created_at desc limit 1;
  elsif (p->>'telegram_chat_id') is not null then
    select * into v_existing from public.leads where telegram_chat_id = (p->>'telegram_chat_id')::bigint order by created_at desc limit 1;
  end if;

  -- Duplicate submission guard: same person, same origin, within 2 minutes.
  if v_existing.id is not null and v_existing.origin = v_origin and v_existing.created_at > now() - interval '2 minutes' then
    return jsonb_build_object('lead_id', v_existing.id, 'is_new', false, 'duplicate', true, 'score', v_existing.score, 'priority', v_existing.priority);
  end if;

  if v_existing.id is not null and v_existing.status not in ('WON','LOST') then
    v_new := false; v_id := v_existing.id;
    update public.leads set
      name = coalesce(private.clean(p,'name',120), name),
      company = coalesce(private.clean(p,'company',160), company),
      website = coalesce(private.clean(p,'website',300), website),
      country = coalesce(private.clean(p,'country',80), country),
      preferred_language = coalesce(private.clean(p,'preferred_language',5), preferred_language),
      phone = coalesce(private.clean(p,'phone',40), phone),
      telegram_username = coalesce(private.clean(p,'telegram_username',64), telegram_username),
      telegram_chat_id = coalesce((p->>'telegram_chat_id')::bigint, telegram_chat_id),
      preferred_channel = coalesce(private.clean(p,'preferred_channel',20), preferred_channel),
      services = case when cardinality(v_services) > 0 then (select array_agg(distinct x) from unnest(services || v_services) x) else services end,
      budget_range = coalesce(private.clean(p,'budget_range',40), budget_range),
      timeline = coalesce(private.clean(p,'timeline',40), timeline),
      industry = coalesce(private.clean(p,'industry',120), industry),
      description = coalesce(private.clean(p,'description',5000), description),
      objective = coalesce(private.clean(p,'objective',1000), objective),
      audience = coalesce(private.clean(p,'audience',1000), audience),
      outcome = coalesce(private.clean(p,'outcome',1000), outcome),
      marketing_consent = marketing_consent or coalesce((p->>'marketing_consent')::boolean, false),
      last_activity_at = now(), updated_at = now()
    where id = v_id;
  else
    insert into public.leads (origin, name, email, company, website, country, preferred_language, phone, telegram_username, telegram_chat_id,
      preferred_channel, services, budget_range, timeline, industry, business_type, description, objective, audience, outcome,
      source, utm_source, utm_medium, utm_campaign, utm_term, utm_content, referrer, landing_page,
      marketing_consent, privacy_consent_at, consent_text)
    values (v_origin, private.clean(p,'name',120), v_email, private.clean(p,'company',160), private.clean(p,'website',300),
      private.clean(p,'country',80), coalesce(private.clean(p,'preferred_language',5),'en'), private.clean(p,'phone',40),
      private.clean(p,'telegram_username',64), (p->>'telegram_chat_id')::bigint, private.clean(p,'preferred_channel',20), v_services,
      private.clean(p,'budget_range',40), private.clean(p,'timeline',40), private.clean(p,'industry',120), private.clean(p,'business_type',120),
      private.clean(p,'description',5000), private.clean(p,'objective',1000), private.clean(p,'audience',1000), private.clean(p,'outcome',1000),
      coalesce(private.clean(p,'source',40),'direct'), private.clean(p,'utm_source',120), private.clean(p,'utm_medium',120),
      private.clean(p,'utm_campaign',120), private.clean(p,'utm_term',120), private.clean(p,'utm_content',120),
      private.clean(p,'referrer',500), private.clean(p,'landing_page',500),
      coalesce((p->>'marketing_consent')::boolean, false),
      case when coalesce((p->>'privacy_consent')::boolean, false) then now() end, private.clean(p,'consent_text',1000))
    returning id into v_id;
  end if;

  insert into public.lead_activities (lead_id, type, message, data)
  values (v_id, v_origin, case when v_new then 'New ' || v_origin || ' received' else 'Returning contact: new ' || v_origin end,
          coalesce(p->'activity', '{}'));

  if v_origin = 'consultation' then
    insert into public.consultation_bookings (lead_id, preferred_date, preferred_time, timezone, channel, topic)
    values (v_id, nullif(p->>'preferred_date','')::date, private.clean(p,'preferred_time',40), private.clean(p,'timezone',60),
            private.clean(p,'preferred_channel',20), private.clean(p,'topic',1000));
  end if;
  if v_origin = 'lead_magnet' and private.clean(p,'resource',80) is not null then
    insert into public.resource_downloads (lead_id, resource) values (v_id, private.clean(p,'resource',80));
  end if;
  if v_origin = 'audit' and p ? 'audit' then
    insert into public.audit_results (lead_id, language, overall, scores, answers)
    values (v_id, private.clean(p,'preferred_language',5), (p->'audit'->>'overall')::int, p->'audit'->'scores', p->'audit'->'answers');
  end if;
  if coalesce((p->>'marketing_consent')::boolean, false) and v_email is not null then
    insert into public.newsletter_subscribers (email, language, source, consent_text)
    values (v_email, coalesce(private.clean(p,'preferred_language',5),'en'), v_origin, private.clean(p,'consent_text',1000))
    on conflict (email) do update set status = 'subscribed', unsubscribed_at = null;
  end if;

  r := private.rescore(v_id);
  return jsonb_build_object('lead_id', v_id, 'is_new', v_new, 'duplicate', false, 'score', (r->>'total')::int, 'priority', r->>'priority');
end $$;

create or replace function public.subscribe_newsletter(p_secret text, p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_email text := lower(private.clean(p,'email',254)); v_token text; v_existing text;
begin
  perform private.assert_secret(p_secret);
  if v_email is null or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'email_invalid'; end if;
  if not private.rate_ok('ip:' || coalesce(p->>'ip_hash','none'), 12, 3600) then raise exception 'rate_limited'; end if;
  select status into v_existing from public.newsletter_subscribers where email = v_email;
  insert into public.newsletter_subscribers (email, language, source, consent_text)
  values (v_email, coalesce(private.clean(p,'language',5),'en'), private.clean(p,'source',40), private.clean(p,'consent_text',1000))
  on conflict (email) do update set status = 'subscribed', unsubscribed_at = null, language = excluded.language
  returning unsubscribe_token into v_token;
  return jsonb_build_object('token', v_token, 'already', v_existing = 'subscribed');
end $$;

create or replace function public.unsubscribe_newsletter(p_secret text, p_token text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_secret(p_secret);
  update public.newsletter_subscribers set status = 'unsubscribed', unsubscribed_at = now() where unsubscribe_token = p_token;
  return found;
end $$;

create or replace function public.log_automation(p_secret text, p_workflow text, p_step text, p_status text, p_lead uuid, p_detail text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_secret(p_secret);
  insert into public.automation_logs (workflow, step, status, lead_id, detail) values (p_workflow, p_step, p_status, p_lead, left(p_detail, 2000));
end $$;

create or replace function public.track_event(p_secret text, p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_secret(p_secret);
  if not private.rate_ok('ev:' || coalesce(p->>'session_id','none'), 300, 3600) then return; end if;
  insert into public.website_events (name, path, lang, session_id, source, props)
  values (left(p->>'name',60), left(p->>'path',300), left(p->>'lang',5), left(p->>'session_id',64), left(p->>'source',40), coalesce(p->'props','{}'));
end $$;

create or replace function public.rate_check(p_secret text, p_key text, p_max int, p_seconds int) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_secret(p_secret);
  return private.rate_ok(p_key, p_max, p_seconds);
end $$;

create or replace function public.public_settings() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(key, value), '{}') from public.settings where is_public
$$;

create or replace function public.telegram_conversation(p_secret text, p_chat bigint, p_patch jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r public.conversations;
begin
  perform private.assert_secret(p_secret);
  if not private.rate_ok('tg:' || p_chat, 120, 3600) then raise exception 'rate_limited'; end if;
  insert into public.conversations (chat_id) values (p_chat) on conflict do nothing;
  if p_patch is not null then
    update public.conversations set
      language = coalesce(p_patch->>'language', language),
      state = coalesce(p_patch->>'state', state),
      data = case when p_patch ? 'data' then p_patch->'data' else data end,
      lead_id = coalesce((p_patch->>'lead_id')::uuid, lead_id),
      updated_at = now()
    where chat_id = p_chat;
  end if;
  select * into r from public.conversations where chat_id = p_chat;
  return to_jsonb(r);
end $$;

-- ===== Admin functions (called by the server only after the admin session is verified) =====
create or replace function public.admin_config(p_secret text, p_key text, p_value text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare v text;
begin
  perform private.assert_secret(p_secret);
  if p_key not in ('admin_password_hash','admin_email') then raise exception 'bad key'; end if;
  if p_value is not null then
    insert into private.config values (p_key, p_value) on conflict (key) do update set value = excluded.value;
  end if;
  select value into v from private.config where key = p_key;
  return v;
end $$;

create or replace function public.admin_overview(p_secret text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r jsonb;
begin
  perform private.assert_secret(p_secret);
  select jsonb_build_object(
    'total', (select count(*) from public.leads),
    'new', (select count(*) from public.leads where status = 'NEW'),
    'last7', (select count(*) from public.leads where created_at > now() - interval '7 days'),
    'qualified', (select count(*) from public.leads where status in ('QUALIFIED','DISCOVERY','PROPOSAL_SENT','NEGOTIATION')),
    'high_priority', (select count(*) from public.leads where priority = 'high' and status not in ('WON','LOST')),
    'won', (select count(*) from public.leads where status = 'WON'),
    'lost', (select count(*) from public.leads where status = 'LOST'),
    'won_value', (select coalesce(sum(project_value),0) from public.leads where status = 'WON'),
    'pipeline_value', (select coalesce(sum(project_value),0) from public.leads where status in ('QUALIFIED','DISCOVERY','PROPOSAL_SENT','NEGOTIATION')),
    'follow_ups_due', (select count(*) from public.leads where next_follow_up_at is not null and next_follow_up_at <= now() and status not in ('WON','LOST')),
    'subscribers', (select count(*) from public.newsletter_subscribers where status = 'subscribed'),
    'by_status', (select coalesce(jsonb_object_agg(status, n),'{}') from (select status, count(*) n from public.leads group by status) s),
    'by_source', (select coalesce(jsonb_object_agg(source, n),'{}') from (select source, count(*) n from public.leads group by source) s),
    'by_origin', (select coalesce(jsonb_object_agg(origin, n),'{}') from (select origin, count(*) n from public.leads group by origin) s),
    'by_language', (select coalesce(jsonb_object_agg(preferred_language, n),'{}') from (select preferred_language, count(*) n from public.leads group by preferred_language) s),
    'events_30d', (select coalesce(jsonb_object_agg(name, n),'{}') from (select name, count(*) n from public.website_events where created_at > now() - interval '30 days' group by name) s),
    'errors_7d', (select count(*) from public.automation_logs where status = 'error' and created_at > now() - interval '7 days')
  ) into r;
  return r;
end $$;

create or replace function public.admin_list_leads(p_secret text, f jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare q text := nullif(btrim(f->>'q'),''); v_sort text := coalesce(f->>'sort','created_at'); r jsonb;
begin
  perform private.assert_secret(p_secret);
  if v_sort not in ('created_at','score','last_activity_at','name') then v_sort := 'created_at'; end if;
  select coalesce(jsonb_agg(to_jsonb(x)), '[]') into r from (
    select id, created_at, last_activity_at, name, email, company, country, preferred_language, services, budget_range, timeline,
           source, origin, score, priority, status, next_follow_up_at
    from public.leads
    where (q is null or name ilike '%'||q||'%' or email ilike '%'||q||'%' or company ilike '%'||q||'%' or description ilike '%'||q||'%')
      and (nullif(f->>'status','') is null or status = f->>'status')
      and (nullif(f->>'priority','') is null or priority = f->>'priority')
      and (nullif(f->>'source','') is null or source = f->>'source')
      and (nullif(f->>'origin','') is null or origin = f->>'origin')
      and (nullif(f->>'language','') is null or preferred_language = f->>'language')
    order by
      case when v_sort = 'score' then score end desc nulls last,
      case when v_sort = 'last_activity_at' then last_activity_at end desc nulls last,
      case when v_sort = 'name' then lower(name) end asc nulls last,
      created_at desc
    limit 500
  ) x;
  return r;
end $$;

create or replace function public.admin_get_lead(p_secret text, p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_secret(p_secret);
  return (select jsonb_build_object(
    'lead', to_jsonb(l),
    'activities', (select coalesce(jsonb_agg(to_jsonb(a) order by a.created_at desc), '[]') from public.lead_activities a where a.lead_id = l.id),
    'bookings', (select coalesce(jsonb_agg(to_jsonb(b) order by b.created_at desc), '[]') from public.consultation_bookings b where b.lead_id = l.id),
    'downloads', (select coalesce(jsonb_agg(to_jsonb(d)), '[]') from public.resource_downloads d where d.lead_id = l.id),
    'audits', (select coalesce(jsonb_agg(to_jsonb(u)), '[]') from public.audit_results u where u.lead_id = l.id)
  ) from public.leads l where l.id = p_id);
end $$;

-- Status changes drive workflows B, E and F.
create or replace function public.admin_update_lead(p_secret text, p_id uuid, p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare old public.leads; nw public.leads; r jsonb;
begin
  perform private.assert_secret(p_secret);
  select * into old from public.leads where id = p_id for update;
  if not found then raise exception 'not_found'; end if;
  update public.leads set
    status = coalesce(p->>'status', status),
    score_adjustment = coalesce((p->>'score_adjustment')::int, score_adjustment),
    project_value = case when p ? 'project_value' then nullif(p->>'project_value','')::numeric else project_value end,
    next_follow_up_at = case when p ? 'next_follow_up_at' then nullif(p->>'next_follow_up_at','')::timestamptz else next_follow_up_at end,
    project_completed_at = case when coalesce((p->>'project_completed')::boolean,false) then now() else project_completed_at end,
    notes = case when p ? 'notes' then p->>'notes' else notes end,
    updated_at = now(), last_activity_at = now()
  where id = p_id returning * into nw;

  if nw.status is distinct from old.status then
    insert into public.lead_activities (lead_id, type, message, actor) values (p_id, 'status', old.status || ' → ' || nw.status, 'admin');
    if nw.status = 'WON' then
      insert into public.lead_activities (lead_id, type, message, data, actor) values (p_id, 'onboarding', 'Onboarding checklist created',
        jsonb_build_object('checklist', jsonb_build_array('Send welcome message','Sign contract','Collect deposit / first invoice','Kick-off call scheduled','Shared folder & access','Brief and timeline confirmed')), 'system');
    end if;
  end if;
  if nw.score_adjustment is distinct from old.score_adjustment then
    insert into public.lead_activities (lead_id, type, message, actor) values (p_id, 'score', 'Manual score adjustment: ' || nw.score_adjustment, 'admin');
  end if;
  if nw.project_completed_at is distinct from old.project_completed_at then
    insert into public.lead_activities (lead_id, type, message, actor) values (p_id, 'completed', 'Project marked completed', 'admin');
  end if;
  r := private.rescore(p_id);
  return jsonb_build_object('old_status', old.status, 'status', nw.status, 'score', r->'total', 'priority', r->>'priority',
    'completed', nw.project_completed_at is distinct from old.project_completed_at);
end $$;

create or replace function public.admin_add_activity(p_secret text, p_id uuid, p_type text, p_message text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_secret(p_secret);
  insert into public.lead_activities (lead_id, type, message, actor) values (p_id, left(p_type,40), left(p_message,4000), 'admin');
  update public.leads set last_activity_at = now() where id = p_id;
end $$;

-- Personal-data deletion request.
create or replace function public.admin_delete_lead(p_secret text, p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_email text;
begin
  perform private.assert_secret(p_secret);
  select email into v_email from public.leads where id = p_id;
  delete from public.leads where id = p_id;
  if v_email is not null then delete from public.newsletter_subscribers where email = v_email; end if;
  insert into public.automation_logs (workflow, step, status, detail) values ('privacy', 'delete_lead', 'success', 'Lead and related records deleted on request');
end $$;

create or replace function public.admin_list(p_secret text, p_table text, p_limit int default 200) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r jsonb;
begin
  perform private.assert_secret(p_secret);
  if p_table not in ('automation_logs','newsletter_subscribers','website_events','audit_results','consultation_bookings','resource_downloads') then
    raise exception 'bad table';
  end if;
  execute format('select coalesce(jsonb_agg(to_jsonb(t)), ''[]'') from (select * from public.%I order by created_at desc limit %s) t', p_table, least(greatest(p_limit,1),1000)) into r;
  return r;
end $$;

create or replace function public.admin_settings(p_secret text, p_key text default null, p_value jsonb default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_secret(p_secret);
  if p_key is not null and p_value is not null then
    update public.settings set value = p_value, updated_at = now() where key = p_key;
    if not found then raise exception 'unknown setting'; end if;
    if p_key in ('scoring','budget_ranges') then
      perform private.rescore(id) from public.leads;
    end if;
  end if;
  return (select coalesce(jsonb_object_agg(key, value), '{}') from public.settings);
end $$;

-- Workflow D helper: qualified leads with no activity for N days.
create or replace function public.stale_leads(p_secret text, p_days int) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_secret(p_secret);
  return (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name, 'email', email, 'status', status, 'score', score,
            'marketing_consent', marketing_consent, 'last_activity_at', last_activity_at, 'preferred_language', preferred_language)), '[]')
    from public.leads
    where status in ('QUALIFIED','DISCOVERY','PROPOSAL_SENT','NEGOTIATION','CONTACTED')
      and last_activity_at < now() - make_interval(days => p_days));
end $$;

-- Lock down: only the listed entry points are callable, and each one checks the server secret.
revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
grant usage on schema public to anon;
grant execute on function public.submit_lead(text, jsonb), public.subscribe_newsletter(text, jsonb), public.unsubscribe_newsletter(text, text),
  public.log_automation(text, text, text, text, uuid, text), public.track_event(text, jsonb), public.rate_check(text, text, int, int),
  public.public_settings(), public.telegram_conversation(text, bigint, jsonb), public.admin_config(text, text, text),
  public.admin_overview(text), public.admin_list_leads(text, jsonb), public.admin_get_lead(text, uuid), public.admin_update_lead(text, uuid, jsonb),
  public.admin_add_activity(text, uuid, text, text), public.admin_delete_lead(text, uuid), public.admin_list(text, text, int),
  public.admin_settings(text, text, jsonb), public.stale_leads(text, int)
to anon;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

alter function private.clean(jsonb, text, int) set search_path = '';
