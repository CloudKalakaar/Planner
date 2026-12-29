# 2027 Seasonal Digital Life Planner

A responsive, seasonal Japanese-watercolor inspired digital life planner designed for both **desktop (horizontal)** and **mobile (vertical)** viewports. All planner data is stored privately in your browser's `localStorage` on your device with JSON backup export/import.

## Features

- **4 Seasonal Themes**: Winter Cranes, Spring Sakura, Summer Koi (with animated koi & ripples), and Autumn Maple — switchable anytime from the sidebar or mobile menu.
- **Home Dashboard**: Live greeting, clock, date, interactive `Day X of 365` year progress timeline, today's schedule & due tasks, step counter ring, and animated water glass.
- **11 Integrated Sections**:
  - **Home** — Daily overview bento
  - **Calendar** — Monthly calendar synced with Home schedule & due tasks
  - **To-do** — Custom lists (`Everything`, `Due today`, custom lists), due dates, and collapsible finished items
  - **Goals** — Category goals with checkable milestones and progress bars
  - **Habits** — 7-day interactive grid with streak tracking
  - **Health** — Steps ring, 7-day bar chart with dashed goal line, water glass tracker, daily mood check-in, and sleep tracker
  - **Fitness** — Weekly KPIs and workout log
  - **Finances** — Overview donuts, category budgets, transaction ledger, annual cash-flow chart, and Net Worth tracker
  - **Notes** — Folders, pinning, search, and auto-saving note editor
  - **Journal** — Quick-access floating book button, daily reminder modal, browser voice dictation (where supported), writing prompts, and auto-saving entries
  - **Settings and backup** — Personalize name/year/currency/time format, export/import `.json` backups, optional local folder auto-copy (Chrome/Edge desktop), or clear sample data to start fresh.

## Local Development

```bash
npm install
npm run dev
```

## Hosting on GitHub Pages

This project is preconfigured for GitHub Pages (`base: './'` in `vite.config.ts`, `public/.nojekyll`, and `.github/workflows/deploy.yml`).

1. Push the contents of `2027-life-planner/` to a GitHub repository with a `main` branch.
2. In your GitHub repository, go to **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions**.
4. The included workflow `.github/workflows/deploy.yml` will automatically build and publish your site to `https://<your-username>.github.io/<your-repo>/`.
