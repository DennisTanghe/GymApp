# Gymbook

A mobile-friendly workout journal built with React. Gymbook has no backend or account: exercise details, photos, and workout history are stored in the browser's local storage.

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

Check TypeScript with `npm run typecheck` and create a production build with `npm run build`.

## Features

- Browse a starter exercise library or add your own movements, target multiple muscle groups, and upload start-position, end-position, and muscle-diagram images.
- Filter exercises by muscle group and equipment, or search by name.
- Edit exercise details and manage step-by-step instructions, key tips, and things to avoid as bullet lists.
- Log sets, reps, and weight; review previous sessions and personal bests per exercise.
- Export a JSON backup and import it on another device. Import replaces the current device's data.
- Responsive layout with a mobile navigation bar for phones and tablets.

Your data stays in this browser. Clearing site data or using a different browser/device will not carry it over, so export backups regularly. Uploaded images are resized before saving to help fit browser storage limits. Older Gymbook backups and saved exercises are upgraded when loaded.

## Deploy to GitHub Pages

The included GitHub Actions workflow builds and deploys the app when changes are pushed to `main`.

1. Push the repository to GitHub.
2. In **Settings → Pages**, set the build and deployment source to **GitHub Actions**.
3. Push to `main` or run the **Deploy to GitHub Pages** workflow manually.

The Vite base path is configured for this repository's project site (`/GymApp/`).
