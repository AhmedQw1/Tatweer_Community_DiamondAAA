-- TABLES
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  role text not null default 'visitor' check (role in ('visitor','vendor','host','admin')),
  display_name text,
  lang text not null default 'en' check (lang in ('en','ar')),
  created_at timestamptz not null default now()
);

create table vendors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references profiles on delete cascade,
  name text not null,
  category text not null check (category in ('dates','camel_dairy','honey','sadu','food','experience','other')),
  village text,
  lat double precision,
  lng double precision,
  story text,
  whatsapp text,
  verification_tier text not null default 'registered' check (verification_tier in ('registered','verified','producer')),
  created_at timestamptz not null default now()
);

create table verification_requests (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references vendors on delete cascade,
  route text not null check (route in ('uaepass','licence','food_permit','farm','programme','endorsement')),
  reference_text text,
  doc_path text,
  status text not null default 'pending' check (status in ('pending','verified','needs_info','rejected')),
  reason text,
  reviewer_id uuid references profiles,
  created_at timestamptz not null default now(),
  decided_at timestamptz
);

create table places_events (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('event','attraction','fort','farm','souq','camp')),
  title_en text not null,
  title_ar text,
  description_en text,
  description_ar text,
  village text,
  lat double precision not null,
  lng double precision not null,
  starts_at timestamptz,
  ends_at timestamptz,
  source_url text,
  is_main_grounds boolean not null default false,
  owner_vendor_id uuid references vendors on delete set null,
  status text not null default 'approved' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);

-- HELPERS
create function is_admin() returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;

-- Create a profile on signup. Admin can never be chosen at signup.
create function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, role, display_name)
  values (
    new.id,
    case when new.raw_user_meta_data->>'role' in ('visitor','vendor','host')
         then new.raw_user_meta_data->>'role' else 'visitor' end,
    new.raw_user_meta_data->>'display_name'
  );
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

-- Only admins (or the SQL editor) can change roles or verification tiers.
create function protect_profile_role() returns trigger
language plpgsql as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null and not is_admin() then
    raise exception 'role cannot be changed';
  end if;
  return new;
end $$;
create trigger protect_role before update on profiles
  for each row execute function protect_profile_role();

create function protect_vendor_tier() returns trigger
language plpgsql as $$
begin
  if new.verification_tier is distinct from old.verification_tier
     and auth.uid() is not null and not is_admin() then
    raise exception 'verification tier cannot be changed';
  end if;
  return new;
end $$;
create trigger protect_tier before update on vendors
  for each row execute function protect_vendor_tier();

-- Admin decision: updates the request and the vendor's tier together.
create function review_verification(p_request uuid, p_status text, p_reason text, p_tier text default 'verified')
returns void language plpgsql security definer set search_path = public as $$
declare v_vendor uuid;
begin
  if not is_admin() then raise exception 'admin only'; end if;
  if p_status not in ('verified','needs_info','rejected') then raise exception 'bad status'; end if;
  if p_status in ('needs_info','rejected') and coalesce(trim(p_reason),'') = '' then
    raise exception 'a reason is required';
  end if;
  update verification_requests
     set status = p_status, reason = p_reason, reviewer_id = auth.uid(), decided_at = now()
   where id = p_request returning vendor_id into v_vendor;
  if p_status = 'verified' then
    update vendors set verification_tier = p_tier where id = v_vendor;
  end if;
end $$;

-- ROW LEVEL SECURITY
alter table profiles enable row level security;
alter table vendors enable row level security;
alter table verification_requests enable row level security;
alter table places_events enable row level security;

create policy "read own profile" on profiles for select using (auth.uid() = id or is_admin());
create policy "update own profile" on profiles for update using (auth.uid() = id) with check (auth.uid() = id);

create policy "anyone reads vendors" on vendors for select using (true);
create policy "vendor creates own" on vendors for insert
  with check (user_id = auth.uid() and verification_tier = 'registered'
    and exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'vendor'));
create policy "vendor edits own" on vendors for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "admin manages vendors" on vendors for all using (is_admin()) with check (is_admin());

create policy "vendor reads own requests" on verification_requests for select
  using (exists (select 1 from vendors v where v.id = vendor_id and v.user_id = auth.uid()) or is_admin());
create policy "vendor files request" on verification_requests for insert
  with check (status = 'pending' and exists (select 1 from vendors v where v.id = vendor_id and v.user_id = auth.uid()));

create policy "anyone reads approved places" on places_events for select using (status = 'approved' or is_admin());
create policy "admin manages places" on places_events for all using (is_admin()) with check (is_admin());