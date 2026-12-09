alter table public.workout_sessions
  add column if not exists end_time time,
  add column if not exists is_active boolean not null default false,
  add column if not exists description text not null default '';

create unique index if not exists workout_sessions_one_active_per_user_idx
  on public.workout_sessions (user_id) where is_active;
