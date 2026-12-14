# Trainwise

Personal fitness coach: workouts with RPE, body measurements, nutrition and recovery tracking, with AI coaching added in later phases.

## Run it locally

```bash
npm install
cp .env.example .env.local   # then paste the Supabase publishable key
npm run dev
```

Open the printed URL. On a phone on the same network, use `npm run dev -- --host` and open the network URL.

## Check it

```bash
npm test
npm run lint
npm run build
```

## Install on your phone

After deploying the `dist/` folder to any static host (for example GitHub Pages), open the site in Safari, tap Share, then Add to Home Screen. The app opens full screen and works offline.

See `CLAUDE.md` for project rules and the build plan.
