-- Add reps-only and timed exercise tracking while preserving existing logs.
-- Existing exercises and workout entries default to weighted to retain their
-- current reps/weight interpretation. Users can change an exercise's mode later.

alter table public.exercises
  add column if not exists tracking_type text not null default 'weighted';

alter table public.workout_entries
  add column if not exists tracking_type text not null default 'weighted';

alter table public.workout_sets
  add column if not exists time_seconds integer;

alter table public.workout_sets
  alter column reps drop not null,
  alter column weight drop not null,
  alter column weight drop default;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'exercises_tracking_type_check'
      and conrelid = 'public.exercises'::regclass
  ) then
    alter table public.exercises
      add constraint exercises_tracking_type_check
      check (tracking_type in ('weighted', 'reps', 'time'));
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'workout_entries_tracking_type_check'
      and conrelid = 'public.workout_entries'::regclass
  ) then
    alter table public.workout_entries
      add constraint workout_entries_tracking_type_check
      check (tracking_type in ('weighted', 'reps', 'time'));
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'workout_sets_measurement_values_check'
      and conrelid = 'public.workout_sets'::regclass
  ) then
    alter table public.workout_sets
      add constraint workout_sets_measurement_values_check
      check (
        (reps is not null and reps > 0 and weight is not null and weight >= 0 and time_seconds is null)
        or (reps is not null and reps > 0 and weight is null and time_seconds is null)
        or (reps is null and weight is null and time_seconds is not null and time_seconds > 0)
      );
  end if;
end
$$;
