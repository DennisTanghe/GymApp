-- Run this once in the Supabase SQL Editor for a new project.
-- All application rows are private to the authenticated user who created them.

create table public.exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  tracking_type text not null default 'weighted'
    constraint exercises_tracking_type_check
    check (tracking_type in ('weighted', 'reps', 'time')),
  muscles text[] not null default '{}',
  equipment text not null default 'Bodyweight',
  start_photo_path text,
  end_photo_path text,
  muscle_image_path text,
  instructions text[] not null default '{}',
  key_tips text[] not null default '{}',
  avoid text[] not null default '{}',
  favorite boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, id)
);

create table public.workout_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  performed_on date not null default current_date,
  start_time time,
  end_time time,
  is_active boolean not null default false,
  description text not null default '',
  created_at timestamptz not null default now(),
  unique (user_id, id)
);

create table public.workout_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid not null,
  exercise_id uuid not null,
  exercise_name text not null,
  tracking_type text not null default 'weighted'
    constraint workout_entries_tracking_type_check
    check (tracking_type in ('weighted', 'reps', 'time')),
  position integer not null default 0,
  unique (user_id, id),
  foreign key (session_id, user_id)
    references public.workout_sessions (id, user_id) on delete cascade,
  foreign key (exercise_id, user_id)
    references public.exercises (id, user_id)
);

create table public.workout_sets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_id uuid not null,
  set_number integer not null check (set_number > 0),
  reps integer,
  weight numeric(8, 2),
  time_seconds integer,
  foreign key (entry_id, user_id)
    references public.workout_entries (id, user_id) on delete cascade,
  unique (entry_id, set_number),
  constraint workout_sets_measurement_values_check check (
    (reps is not null and reps > 0 and weight is not null and weight >= 0 and time_seconds is null)
    or (reps is not null and reps > 0 and weight is null and time_seconds is null)
    or (reps is null and weight is null and time_seconds is not null and time_seconds > 0)
  )
);

create index workout_sessions_user_date_time_idx
  on public.workout_sessions (user_id, performed_on desc, start_time desc);
create unique index workout_sessions_one_active_per_user_idx
  on public.workout_sessions (user_id) where is_active;
create index workout_entries_user_exercise_idx
  on public.workout_entries (user_id, exercise_id);
create index workout_sets_user_entry_idx
  on public.workout_sets (user_id, entry_id, set_number);

alter table public.exercises enable row level security;
alter table public.workout_sessions enable row level security;
alter table public.workout_entries enable row level security;
alter table public.workout_sets enable row level security;

create policy "Users manage their exercises"
  on public.exercises for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users manage their workout sessions"
  on public.workout_sessions for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users manage their workout entries"
  on public.workout_entries for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users manage their workout sets"
  on public.workout_sets for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

insert into storage.buckets (id, name, public)
values ('exercise-images', 'exercise-images', false)
on conflict (id) do update set public = false;

create policy "Users read their exercise images"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'exercise-images'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

create policy "Users upload their exercise images"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'exercise-images'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

create policy "Users update their exercise images"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'exercise-images'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  )
  with check (
    bucket_id = 'exercise-images'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

create policy "Users delete their exercise images"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'exercise-images'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );
