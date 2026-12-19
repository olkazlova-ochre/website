-- Blog: posts written natively in each language, grouped so each article links to its other-language versions.
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null,
  lang text not null check (lang in ('en','ru','ar')),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) between 3 and 90),
  title text not null check (length(title) between 5 and 140),
  description text not null check (length(description) between 20 and 220),
  excerpt text not null default '',
  body text not null check (length(body) >= 400),
  pillar text not null default 'strategy',
  tags text[] not null default '{}',
  keywords text[] not null default '{}',
  reading_minutes int not null default 5,
  status text not null default 'published' check (status in ('published','hidden','draft')),
  source text not null default 'studio' check (source in ('studio','bot')),
  published_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (lang, slug),
  unique (group_id, lang)
);
create index on public.posts (lang, status, published_at desc);
alter table public.posts enable row level security;
revoke all on public.posts from anon, authenticated;

create or replace function private.post_json(p public.posts, with_body boolean) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', p.id, 'group_id', p.group_id, 'lang', p.lang, 'slug', p.slug, 'title', p.title,
    'description', p.description, 'excerpt', p.excerpt, 'pillar', p.pillar, 'tags', to_jsonb(p.tags), 'keywords', to_jsonb(p.keywords),
    'reading_minutes', p.reading_minutes, 'status', p.status, 'source', p.source, 'published_at', p.published_at, 'updated_at', p.updated_at)
    || case when with_body then jsonb_build_object('body', p.body) else '{}'::jsonb end
$$;

-- Public site: list published posts in one language.
create or replace function public.blog_list(p_secret text, p_lang text, p_limit int default 24, p_offset int default 0) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_secret(p_secret);
  return (select coalesce(jsonb_agg(private.post_json(t, false) order by t.published_at desc), '[]')
    from (select * from public.posts where lang = p_lang and status = 'published' and published_at <= now()
          order by published_at desc limit least(greatest(p_limit,1),200) offset greatest(p_offset,0)) t);
end $$;

-- Public site: one post plus the slugs of its other-language versions.
create or replace function public.blog_get(p_secret text, p_lang text, p_slug text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare p public.posts;
begin
  perform private.assert_secret(p_secret);
  select * into p from public.posts where lang = p_lang and slug = p_slug and status = 'published' and published_at <= now();
  if not found then return null; end if;
  return private.post_json(p, true) || jsonb_build_object(
    'alternates', (select coalesce(jsonb_object_agg(o.lang, o.slug), '{}') from public.posts o
                   where o.group_id = p.group_id and o.status = 'published' and o.published_at <= now()),
    'related', (select coalesce(jsonb_agg(private.post_json(r, false)), '[]') from (
                   select * from public.posts r where r.lang = p.lang and r.status = 'published' and r.id <> p.id and r.published_at <= now()
                   order by (r.pillar = p.pillar) desc, r.published_at desc limit 3) r));
end $$;

-- Sitemap / feeds / IndexNow: every published post.
create or replace function public.blog_index(p_secret text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_secret(p_secret);
  return (select coalesce(jsonb_agg(jsonb_build_object('group_id', group_id, 'lang', lang, 'slug', slug, 'published_at', published_at, 'updated_at', updated_at)
    order by published_at desc), '[]') from public.posts where status = 'published' and published_at <= now());
end $$;

-- Admin: all posts, and hide/show.
create or replace function public.admin_posts(p_secret text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_secret(p_secret);
  return (select coalesce(jsonb_agg(private.post_json(p, false) order by p.published_at desc, p.lang), '[]') from public.posts p);
end $$;

create or replace function public.admin_set_post_status(p_secret text, p_group uuid, p_status text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_secret(p_secret);
  if p_status not in ('published','hidden') then raise exception 'bad status'; end if;
  update public.posts set status = p_status, updated_at = now() where group_id = p_group;
end $$;

-- Writer entry point (used by the daily blog bot through the database connection, never from the browser).
-- p = {"pillar": "...", "source": "bot", "posts": [{"lang","slug","title","description","excerpt","body","tags":[],"keywords":[]}, ...]}
-- All three languages are required, so the blog never shows an article in only one market.
create or replace function private.publish_post_group(p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare g uuid := gen_random_uuid(); x jsonb; langs text[];
begin
  select array_agg(e->>'lang' order by e->>'lang') into langs from jsonb_array_elements(p->'posts') e;
  if langs is distinct from array['ar','en','ru'] then raise exception 'need exactly en, ru and ar versions'; end if;
  for x in select * from jsonb_array_elements(p->'posts') loop
    insert into public.posts (group_id, lang, slug, title, description, excerpt, body, pillar, tags, keywords, reading_minutes, source, published_at)
    values (g, x->>'lang', x->>'slug', x->>'title', x->>'description', coalesce(x->>'excerpt', x->>'description'), x->>'body',
      coalesce(p->>'pillar', 'strategy'),
      coalesce((select array_agg(v) from jsonb_array_elements_text(x->'tags') v), '{}'),
      coalesce((select array_agg(v) from jsonb_array_elements_text(x->'keywords') v), '{}'),
      greatest(2, round(length(x->>'body') / case when x->>'lang' = 'en' then 1100.0 else 1000.0 end)::int),
      coalesce(p->>'source', 'bot'), coalesce((p->>'published_at')::timestamptz, now()));
  end loop;
  insert into public.automation_logs (workflow, step, status, detail)
    values ('blog', 'publish', 'success', 'Published: ' || coalesce((select x2->>'title' from jsonb_array_elements(p->'posts') x2 where x2->>'lang' = 'en'), g::text));
  return g;
end $$;

revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function public.submit_lead(text, jsonb), public.subscribe_newsletter(text, jsonb), public.unsubscribe_newsletter(text, text),
  public.log_automation(text, text, text, text, uuid, text), public.track_event(text, jsonb), public.rate_check(text, text, int, int),
  public.public_settings(), public.telegram_conversation(text, bigint, jsonb), public.admin_config(text, text, text),
  public.admin_overview(text), public.admin_list_leads(text, jsonb), public.admin_get_lead(text, uuid), public.admin_update_lead(text, uuid, jsonb),
  public.admin_add_activity(text, uuid, text, text), public.admin_delete_lead(text, uuid), public.admin_list(text, text, int),
  public.admin_settings(text, text, jsonb), public.stale_leads(text, int),
  public.blog_list(text, text, int, int), public.blog_get(text, text, text), public.blog_index(text),
  public.admin_posts(text), public.admin_set_post_status(text, uuid, text)
to anon;
