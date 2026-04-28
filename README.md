# Exercise Tracker

A simple, mobile-friendly tracker for the **280 → 200** plan: 3 lifting days a week, walks in between, daily weigh-ins, slow steady progression.

## What it tracks

- **Body weight** per day
- **Steps** per day (target 7,000–10,000)
- **Workout** for the day:
  - **Strength A** — Squats, Push-ups, Rows, Plank, (optional) Curls
  - **Strength B** — RDLs, Overhead Press, Pulldown/Pull-ups, Step-ups/Lunges, Side Plank
  - Walk / light activity / rest
- **Per-set weight and reps** for every lift
- **Notes** (soreness, sleep, energy)

## Views

- **Today** — log everything for the selected date. The day's planned workout is suggested automatically based on the Mon/Wed/Fri schedule.
- **History** — every entry, newest first. Export/import JSON, clear data.
- **Progress** — body-weight chart with a 200 lb goal line, best-set per exercise, and a 7-day summary.
- **Plan** — full schedule, both workouts, progression rule, nutrition target.

## Run locally

Just open `index.html` in a browser. All data lives in your browser's `localStorage` (no server, no account).

## Hosting on GitHub Pages

A workflow at `.github/workflows/pages.yml` deploys this site to GitHub Pages on every push to `main` or `claude/fitness-tracker-app-Hx0wv`.

One-time setup (in the GitHub UI):

1. **Settings → Pages**
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.

After the next push the workflow will publish and the URL appears in the Actions run summary (and on the Pages settings page). Typical URL:

```
https://<your-user>.github.io/exercise-tracker/
```

## Data

- Stored locally per browser. Use **Export JSON** in the History tab to back it up.
- **Import JSON** merges into existing data (same dates are overwritten).
