-- Run in the Supabase SQL editor. Core tables from the MVP plan (section 11).

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  role text not null default 'visitor' check (role in ('visitor','vendor','host','admin')),
  display_name text,
  lang text default 'en',
  age_range text,
  created_at timestamptz default now()
);

create table vendors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade,
  name text not null,
  category text,
  village text,
  lat double precision,
  lng double precision,
  story text,
  whatsapp text,
  verification_tier text not null default 'registered'
    check (verification_tier in ('registered','verified','producer')),
  created_at timestamptz default now()
);

create table verification_requests (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references vendors on delete cascade,
  route text not null,
  doc_path text,
  status text not null default 'pending' check (status in ('pending','verified','needs_info','rejected')),
  reviewer_id uuid references profiles,
  decided_at timestamptz,
  reason text
);

create table places_events (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('event','attraction','fort','farm','souq')),
  title_en text not null,
  title_ar text,
  lat double precision,
  lng double precision,
  starts_at timestamptz,
  ends_at timestamptz,
  source_url text,
  owner_vendor_id uuid references vendors
);

create table scans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade,
  vendor_id uuid references vendors,
  place_id uuid references places_events,
  kind text not null check (kind in ('visit','purchase')),
  amount_aed numeric,
  in_range boolean,
  points int not null default 0,
  created_at timestamptz default now()
);

create table rewards (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references vendors on delete cascade,
  title text not null,
  cost_points int not null,
  stock int
);

create table redemptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade,
  reward_id uuid not null references rewards,
  code text not null,
  redeemed_at timestamptz default now()
);

create table follows (
  user_id uuid not null references profiles on delete cascade,
  vendor_id uuid not null references vendors on delete cascade,
  post_season_contact boolean not null default false,
  consent_at timestamptz,
  primary key (user_id, vendor_id)
);

-- Create a profile row automatically on signup.
create function handle_new_user() returns trigger language plpgsql security definer as $$
begin
  insert into profiles (id, role)
  values (new.id, case when new.raw_user_meta_data->>'role' in ('visitor','vendor','host')
                       then new.raw_user_meta_data->>'role' else 'visitor' end);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

-- Row level security: users only touch their own data.
alter table profiles enable row level security;
alter table vendors enable row level security;
alter table verification_requests enable row level security;
alter table places_events enable row level security;
alter table scans enable row level security;
alter table rewards enable row level security;
alter table redemptions enable row level security;
alter table follows enable row level security;

create policy "own profile" on profiles for all using (auth.uid() = id);
create policy "public vendors" on vendors for select using (true);
create policy "own vendor write" on vendors for all using (auth.uid() = user_id);
create policy "own verification" on verification_requests for all
  using (exists (select 1 from vendors v where v.id = vendor_id and v.user_id = auth.uid()));
create policy "public places" on places_events for select using (true);
create policy "own scans" on scans for select using (auth.uid() = user_id);
create policy "public rewards" on rewards for select using (true);
create policy "own redemptions" on redemptions for select using (auth.uid() = user_id);
create policy "own follows" on follows for all using (auth.uid() = user_id);
-- TODO: scans/redemptions inserts go through a server function that checks the signed QR, range and daily limits.
