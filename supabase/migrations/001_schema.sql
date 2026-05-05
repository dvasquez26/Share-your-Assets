-- ============================================================
-- Share Your Assets — Full Database Schema
-- Run this in Supabase → SQL Editor
-- ============================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ─── PROFILES ───────────────────────────────────────────────
-- Extends Supabase auth.users with app-specific data
create table public.profiles (
  id           uuid references auth.users(id) on delete cascade primary key,
  email        text not null,
  full_name    text not null,
  organization text not null default '',
  role         text not null check (role in ('owner','renter','driver','admin')),
  phone        text,
  license_type text,
  license_years int,
  created_at   timestamptz default now()
);

alter table public.profiles enable row level security;

create policy "Users can read all profiles"
  on public.profiles for select using (true);

create policy "Users can update own profile"
  on public.profiles for update using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert with check (auth.uid() = id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, organization, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.raw_user_meta_data->>'organization', ''),
    coalesce(new.raw_user_meta_data->>'role', 'renter')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ─── VEHICLES ───────────────────────────────────────────────
create table public.vehicles (
  id                 uuid default uuid_generate_v4() primary key,
  owner_id           uuid references public.profiles(id) on delete cascade not null,
  type               text not null,
  make_model         text not null,
  year               int not null,
  capacity           int not null,
  plate              text not null,
  location           text not null default '',
  daily_rate         numeric(10,2) not null default 0,
  availability_notes text not null default '',
  status             text not null default 'available' check (status in ('available','booked','inactive')),
  ada_accessible     boolean default false,
  notes              text,
  created_at         timestamptz default now()
);

alter table public.vehicles enable row level security;

create policy "Anyone can read available vehicles"
  on public.vehicles for select using (true);

create policy "Owners can insert their vehicles"
  on public.vehicles for insert with check (auth.uid() = owner_id);

create policy "Owners can update their vehicles"
  on public.vehicles for update using (auth.uid() = owner_id);

create policy "Owners can delete their vehicles"
  on public.vehicles for delete using (auth.uid() = owner_id);

-- ─── DRIVER AVAILABILITY ────────────────────────────────────
create table public.driver_availability (
  id                  uuid default uuid_generate_v4() primary key,
  driver_id           uuid references public.profiles(id) on delete cascade not null,
  date_from           date not null,
  date_to             date not null,
  time_start          time not null default '07:00',
  time_end            time not null default '18:00',
  license_info        text not null default '',
  vehicle_preference  text,
  notes               text,
  created_at          timestamptz default now()
);

alter table public.driver_availability enable row level security;

create policy "Anyone can read driver availability"
  on public.driver_availability for select using (true);

create policy "Drivers can manage own availability"
  on public.driver_availability for all using (auth.uid() = driver_id);

-- ─── BOOKINGS ───────────────────────────────────────────────
create table public.bookings (
  id               uuid default uuid_generate_v4() primary key,
  vehicle_id       uuid references public.vehicles(id) on delete cascade not null,
  renter_id        uuid references public.profiles(id) not null,
  driver_id        uuid references public.profiles(id),
  start_date       date not null,
  end_date         date not null,
  pickup_time      time not null default '08:00',
  passenger_count  int not null default 1,
  purpose          text not null default '',
  status           text not null default 'confirmed'
                   check (status in ('pending','confirmed','active','completed','cancelled')),
  total_amount     numeric(10,2) not null default 0,
  notes            text,
  created_at       timestamptz default now()
);

alter table public.bookings enable row level security;

create policy "Users see their own bookings"
  on public.bookings for select
  using (
    auth.uid() = renter_id or
    auth.uid() = driver_id or
    auth.uid() in (select owner_id from public.vehicles where id = vehicle_id)
  );

create policy "Admins see all bookings"
  on public.bookings for select
  using (exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'));

create policy "Renters can create bookings"
  on public.bookings for insert with check (auth.uid() = renter_id);

create policy "Renters and owners can update bookings"
  on public.bookings for update
  using (
    auth.uid() = renter_id or
    auth.uid() in (select owner_id from public.vehicles where id = vehicle_id)
  );

-- Auto-update vehicle status when booking is created/updated
create or replace function public.sync_vehicle_status()
returns trigger language plpgsql security definer as $$
begin
  if TG_OP = 'INSERT' and NEW.status in ('confirmed','active') then
    update public.vehicles set status = 'booked' where id = NEW.vehicle_id;
  elsif TG_OP = 'UPDATE' and NEW.status in ('completed','cancelled') then
    update public.vehicles set status = 'available' where id = NEW.vehicle_id;
  end if;
  return NEW;
end;
$$;

create trigger on_booking_change
  after insert or update on public.bookings
  for each row execute procedure public.sync_vehicle_status();

-- ─── TRIP LOG ───────────────────────────────────────────────
create table public.trip_log (
  id          uuid default uuid_generate_v4() primary key,
  booking_id  uuid references public.bookings(id) on delete cascade not null,
  event       text not null check (event in ('created','confirmed','started','completed','incident','cancelled')),
  notes       text,
  created_by  uuid references public.profiles(id),
  created_at  timestamptz default now()
);

alter table public.trip_log enable row level security;

create policy "Users can read trip logs for their bookings"
  on public.trip_log for select using (true);

create policy "Authenticated users can insert trip logs"
  on public.trip_log for insert with check (auth.uid() = created_by);

-- ─── SEED DATA (optional demo rows) ─────────────────────────
-- Uncomment after creating your first admin user and replacing the UUID
-- insert into public.vehicles (owner_id, type, make_model, year, capacity, plate, location, daily_rate, availability_notes, ada_accessible)
-- values
--   ('<your-user-uuid>', 'Passenger van', 'Ford Transit 2020', 2020, 12, 'MO-4521', '64101', 150, 'Weekday mornings', true),
--   ('<your-user-uuid>', 'Shuttle', 'Chevy Express 2018', 2018, 8, 'KS-7734', '66202', 120, 'Mon–Thu all day', false);
