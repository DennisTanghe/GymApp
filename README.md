# Gymbook

A mobile-friendly workout journal built with React, Supabase Auth, a PostgreSQL database, and Supabase Storage. Exercise details, photos, and workout history sync to the signed-in user's account.

The app is written in TypeScript and organizes UI code using Atomic Design:

- `src/components/atoms` contains foundational UI, such as icons.
- `src/components/molecules` contains reusable control and layout combinations.
- `src/components/organisms` contains feature sections and dialogs.
- `src/components/pages` contains the main application pages.
- `src/data`, `src/types`, and `src/utils` contain typed models, storage, and shared logic.

## Run locally

```sh
npm install
npm run dev
```

Before running locally, copy `.env.example` to `.env` and add your Supabase project URL and publishable/anon key.

Check TypeScript with `npm run typecheck` and create a production build with `npm run build`.

## Features

- Build your exercise library with multiple target muscle groups and uploadable start-position, end-position, and muscle-diagram images.
- Filter exercises by muscle group and equipment, or search by name.
- Edit exercise details and manage step-by-step instructions, key tips, and things to avoid as bullet lists.
- Log a workout with its date and start time, and record multiple exercises and their sets, reps, and weight in one session.
- Choose whether each exercise tracks reps and weight, reps only, or hold time in seconds.
- Export a JSON backup or restore one to your account. Import replaces that account's exercises and workout history.
- Responsive layout with a mobile navigation bar for phones and tablets.

Your exercise and workout data is stored in Supabase and follows your account across devices. Supabase Auth keeps the sign-in session in the browser; app records and photos are stored remotely. Data refreshes when the app is opened or returns to the foreground. Export backups regularly for an additional copy. Uploaded images are resized before being uploaded.

## Supabase database schema

The SQL setup in [`supabase/schema.sql`](./supabase/schema.sql) creates user-owned exercise, workout-session, workout-entry, and set tables. It enables Row Level Security (RLS) so signed-in users can access only their own rows. It also creates a private `exercise-images` Storage bucket with policies that restrict each user's files to a folder named for their auth user ID.

To create the schema in a new Supabase project:

1. Create a Supabase project and open **SQL Editor → New query**.
2. Copy the contents of `supabase/schema.sql` into the query editor and run it once.
3. Enable **Email** under **Authentication → Providers**. The app is sign-in only; create/invite users in **Authentication → Users**.
4. In **Authentication → URL Configuration**, add your local URL (for example, `http://localhost:5173/**`) and your GitHub Pages URL (for this repository, `https://<github-user>.github.io/GymApp/**`) to the allowed redirect URLs.
5. Copy `.env.example` to `.env` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to the project URL and publishable/anon key from **Project Settings → API**. Restart the Vite dev server after editing `.env`.
6. To deploy, add GitHub repository Actions secrets named `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` with those same values. The workflow passes them to Vite at build time.

New accounts start with empty exercise and workout tables; add exercises from the app. Existing browser data is not automatically migrated. The browser only receives the Supabase publishable/anon key, which is safe to use with the configured RLS policies. Never expose the `service_role` key. Test with separate accounts to confirm that their data is isolated.

### Updating an existing database

If you already ran the original schema and have workout data, **do not rerun `schema.sql`**. Copy and run `supabase/migrations/20261206000000_add_workout_start_time.sql` once in the Supabase SQL Editor instead. It adds a nullable `start_time` column and an index; existing workouts and their exercise/set rows remain unchanged. Their start time will show as “Time not recorded,” since the old app did not save it, and old sessions remain separate rather than being automatically merged. New sessions record their chosen start time and can contain multiple exercises.

To add the new exercise measurement modes to an existing database, run `supabase/migrations/20261206000001_add_exercise_tracking_types.sql` in the SQL Editor. It preserves current sets and defaults existing exercises and log entries to reps-and-weight; edit existing bodyweight or isometric exercises to choose their tracking mode. If you have not yet applied the start-time migration above, run that migration first.

## Deploy to GitHub Pages

The included GitHub Actions workflow builds and deploys the app when changes are pushed to `main`.

1. Push the repository to GitHub.
2. In **Settings → Pages**, set the build and deployment source to **GitHub Actions**.
3. Push to `main` or run the **Deploy to GitHub Pages** workflow manually.

The Vite base path is configured for this repository's project site (`/GymApp/`).
