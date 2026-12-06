-- Add session start times without changing or deleting existing workout data.
-- Existing sessions keep a NULL start time because the original app did not record one.

alter table public.workout_sessions
  add column if not exists start_time time;

create index if not exists workout_sessions_user_date_time_idx
  on public.workout_sessions (user_id, performed_on desc, start_time desc);
