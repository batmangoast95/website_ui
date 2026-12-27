-- NOIR initial database schema
-- Apply with the Supabase CLI or SQL editor after creating your Supabase project.
-- Roles are stored separately so members cannot promote themselves by editing profiles.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null check (char_length(username) between 3 and 30),
  display_name text not null default '',
  bio text not null default '' check (char_length(bio) <= 500),
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('member','moderator','admin')),
  created_at timestamptz not null default now()
);

create or replace function public.has_role(required_role text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = auth.uid()
      and (role = required_role or role = 'admin')
  );
$$;

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text not null default '',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.communities (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text not null default '',
  cover_url text,
  is_published boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.community_members (
  community_id uuid not null references public.communities(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  member_role text not null default 'member' check (member_role in ('member','moderator')),
  joined_at timestamptz not null default now(),
  primary key (community_id, user_id)
);

create table if not exists public.creators (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  bio text not null default '',
  avatar_url text,
  official_url text,
  is_verified boolean not null default false,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  creator_id uuid references public.creators(id) on delete set null,
  title text not null,
  slug text not null unique,
  description text not null default '',
  thumbnail_url text,
  verification_status text not null default 'pending' check (verification_status in ('pending','verified','rejected')),
  publication_status text not null default 'draft' check (publication_status in ('draft','published','archived')),
  published_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.listing_links (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  label text not null default 'Visit official site',
  official_url text not null,
  affiliate_url text,
  is_primary boolean not null default true,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint official_url_https check (official_url ~ '^https://'),
  constraint affiliate_url_https check (affiliate_url is null or affiliate_url ~ '^https://')
);

create table if not exists public.tags (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique
);

create table if not exists public.listing_tags (
  listing_id uuid not null references public.listings(id) on delete cascade,
  tag_id uuid not null references public.tags(id) on delete cascade,
  primary key (listing_id, tag_id)
);

create table if not exists public.discussions (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 180),
  body text not null check (char_length(body) between 1 and 10000),
  is_pinned boolean not null default false,
  is_hidden boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  discussion_id uuid not null references public.discussions(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  parent_id uuid references public.comments(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 5000),
  is_hidden boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.bookmarks (
  user_id uuid not null references auth.users(id) on delete cascade,
  listing_id uuid not null references public.listings(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);

create table if not exists public.follows (
  follower_id uuid not null references auth.users(id) on delete cascade,
  creator_id uuid not null references public.creators(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, creator_id)
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references auth.users(id) on delete set null,
  target_type text not null check (target_type in ('listing','creator','community','discussion','comment','profile')),
  target_id uuid not null,
  reason text not null,
  details text not null default '' check (char_length(details) <= 2000),
  status text not null default 'open' check (status in ('open','reviewing','resolved','dismissed')),
  reviewed_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create table if not exists public.affiliate_clicks (
  id uuid primary key default gen_random_uuid(),
  listing_link_id uuid not null references public.listing_links(id) on delete cascade,
  clicked_at timestamptz not null default now(),
  referrer_host text,
  anonymous_session_id text
);

create table if not exists public.moderation_logs (
  id uuid primary key default gen_random_uuid(),
  moderator_id uuid references auth.users(id) on delete set null,
  action text not null,
  target_type text not null,
  target_id uuid not null,
  reason text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null,
  title text not null,
  body text not null default '',
  target_url text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists listings_public_idx on public.listings(publication_status, published_at desc);
create index if not exists discussions_community_idx on public.discussions(community_id, created_at desc);
create index if not exists comments_discussion_idx on public.comments(discussion_id, created_at);
create index if not exists affiliate_clicks_time_idx on public.affiliate_clicks(clicked_at desc);
create index if not exists notifications_user_idx on public.notifications(user_id, created_at desc);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_updated_at before update on public.profiles
for each row execute function public.set_updated_at();
create trigger communities_updated_at before update on public.communities
for each row execute function public.set_updated_at();
create trigger creators_updated_at before update on public.creators
for each row execute function public.set_updated_at();
create trigger listings_updated_at before update on public.listings
for each row execute function public.set_updated_at();
create trigger discussions_updated_at before update on public.discussions
for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  clean_username text;
begin
  clean_username := left(lower(regexp_replace(coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)), '[^a-zA-Z0-9_]', '', 'g')), 24);
  if char_length(clean_username) < 3 then
    clean_username := 'member_' || substr(new.id::text, 1, 8);
  end if;
  insert into public.profiles (id, username, display_name)
  values (new.id, clean_username || '_' || substr(new.id::text, 1, 4), coalesce(new.raw_user_meta_data->>'display_name',''));
  insert into public.user_roles (user_id, role) values (new.id, 'member');
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

-- Row-level security: public can read published directory content only.
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.categories enable row level security;
alter table public.communities enable row level security;
alter table public.community_members enable row level security;
alter table public.creators enable row level security;
alter table public.listings enable row level security;
alter table public.listing_links enable row level security;
alter table public.tags enable row level security;
alter table public.listing_tags enable row level security;
alter table public.discussions enable row level security;
alter table public.comments enable row level security;
alter table public.bookmarks enable row level security;
alter table public.follows enable row level security;
alter table public.reports enable row level security;
alter table public.affiliate_clicks enable row level security;
alter table public.moderation_logs enable row level security;
alter table public.notifications enable row level security;

create policy "profiles public read" on public.profiles for select using (true);
create policy "profiles owner update" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy "roles admin read" on public.user_roles for select using (public.has_role('admin'));
create policy "categories public active read" on public.categories for select using (is_active or public.has_role('admin'));
create policy "categories admin manage" on public.categories for all using (public.has_role('admin')) with check (public.has_role('admin'));
create policy "communities public published read" on public.communities for select using (is_published or public.has_role('admin'));
create policy "communities admin manage" on public.communities for all using (public.has_role('admin')) with check (public.has_role('admin'));
create policy "community members member read" on public.community_members for select using (user_id = auth.uid() or public.has_role('moderator'));
create policy "community members self join" on public.community_members for insert with check (user_id = auth.uid() and member_role = 'member');
create policy "community members self leave" on public.community_members for delete using (user_id = auth.uid() or public.has_role('admin'));
create policy "creators public published read" on public.creators for select using (is_published or public.has_role('admin'));
create policy "creators admin manage" on public.creators for all using (public.has_role('admin')) with check (public.has_role('admin'));
create policy "listings public published read" on public.listings for select using (publication_status = 'published' or public.has_role('admin'));
create policy "listings admin manage" on public.listings for all using (public.has_role('admin')) with check (public.has_role('admin'));
create policy "listing links public read published" on public.listing_links for select using (
  is_active and exists (select 1 from public.listings l where l.id = listing_id and l.publication_status = 'published')
  or public.has_role('admin')
);
create policy "listing links admin manage" on public.listing_links for all using (public.has_role('admin')) with check (public.has_role('admin'));
create policy "tags public read" on public.tags for select using (true);
create policy "tags admin manage" on public.tags for all using (public.has_role('admin')) with check (public.has_role('admin'));
create policy "listing tags public read" on public.listing_tags for select using (
  exists (select 1 from public.listings l where l.id = listing_id and l.publication_status = 'published')
  or public.has_role('admin')
);
create policy "listing tags admin manage" on public.listing_tags for all using (public.has_role('admin')) with check (public.has_role('admin'));
create policy "discussions member read" on public.discussions for select using (
  not is_hidden and exists (select 1 from public.community_members cm where cm.community_id = discussions.community_id and cm.user_id = auth.uid())
  or public.has_role('moderator')
);
create policy "discussions members create" on public.discussions for insert with check (
  author_id = auth.uid() and exists (select 1 from public.community_members cm where cm.community_id = discussions.community_id and cm.user_id = auth.uid())
);
create policy "discussions author or mod update" on public.discussions for update using (author_id = auth.uid() or public.has_role('moderator')) with check (author_id = auth.uid() or public.has_role('moderator'));
create policy "comments community members read" on public.comments for select using (
  not is_hidden and exists (
    select 1 from public.discussions d
    join public.community_members cm on cm.community_id = d.community_id
    where d.id = discussion_id and cm.user_id = auth.uid() and not d.is_hidden
  )
  or public.has_role('moderator')
);
create policy "comments authenticated create" on public.comments for insert with check (
  author_id = auth.uid() and exists (
    select 1 from public.discussions d
    join public.community_members cm on cm.community_id = d.community_id
    where d.id = discussion_id and cm.user_id = auth.uid() and not d.is_hidden
  )
);
create policy "comments author or mod update" on public.comments for update using (author_id = auth.uid() or public.has_role('moderator')) with check (author_id = auth.uid() or public.has_role('moderator'));
create policy "bookmarks owner all" on public.bookmarks for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "follows owner all" on public.follows for all using (follower_id = auth.uid()) with check (follower_id = auth.uid());
create policy "reports reporter create" on public.reports for insert with check (reporter_id = auth.uid());
create policy "reports owner or mod read" on public.reports for select using (reporter_id = auth.uid() or public.has_role('moderator'));
create policy "reports mod update" on public.reports for update using (public.has_role('moderator')) with check (public.has_role('moderator'));
create policy "affiliate clicks admin read" on public.affiliate_clicks for select using (public.has_role('admin'));
create policy "affiliate clicks public insert" on public.affiliate_clicks for insert with check (true);
create policy "moderation logs mod read" on public.moderation_logs for select using (public.has_role('moderator'));
create policy "moderation logs mod insert" on public.moderation_logs for insert with check (public.has_role('moderator'));
create policy "notifications owner read" on public.notifications for select using (user_id = auth.uid());
create policy "notifications owner update" on public.notifications for update using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Do not grant admin/moderator role from the public client. Assign the first admin
-- manually in the Supabase SQL editor after confirming the correct auth user UUID:
-- insert into public.user_roles (user_id, role) values ('YOUR-AUTH-USER-UUID', 'admin');
