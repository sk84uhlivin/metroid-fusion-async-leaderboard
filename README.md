# Metroid Fusion Async Leaderboard

A static leaderboard site for our weekly asynchronous races. It reads the results from the public Google Sheet and turns them into weekly standings, player profiles and all-time stats.

## Pages

- **Weekly**: podium and standings for each division (Beginner / Advanced) of a week, with RTA, IGT, the gap to first place, and links to each run's proof.
- **Players**: all-time table (weeks raced, wins, podiums, average rank) with Combined / Beginner / Advanced tabs, search and sorting. Click a player for their profile: placement chart, full history and personal bests.
  - **Power rankings** view: current form per tier over the last 16 weeks. Each race scores the share of opponents beaten (0–100); the rating is the average, with two extra scores of 50 mixed in. Players need 3 races to rank, one-finisher races don't count, and arrows show movement since the previous week.
- **Data**: participation trends, head-to-head records between any two players, fastest times per map, all-time top 10, closest finishes, fastest average RTA, and participation / win streaks.

## Getting started

Requires Node.js 18 or newer.

```sh
npm install
npm run dev
```

The dev server runs at http://127.0.0.1:5173/.

```sh
npm run build    # static site in dist/
npm run preview  # serve dist/ locally
```

`dist/` is plain static files and works on any static host (GitHub Pages, Netlify, etc.).

## Deploying to GitHub Pages

[`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) builds and publishes the site on every push to `main`, and can also be run by hand from the Actions tab.

## Fetching new results automatically

[`.github/workflows/fetch.yml`](.github/workflows/fetch.yml) runs daily at 11:00 PM UTC, and can also be run by hand from the Actions tab. If the sheet has changed, it commits the new data to a `week-N` branch (N is the newest week) and opens a pull request into `main`. Merging the pull request publishes the site.

- Until the pull request is merged, later runs rebuild the branch from `main` when the data changes, replacing any commits added to the branch by hand.
- If a newer week appears first, its pull request includes the older one's results, so the older pull request can be closed.
- GitHub disables schedules in public repos after 60 days without repo activity; re-enable it from the Actions tab.

## Updating the data

```sh
npm run update
```

This runs two steps, which can also be run separately:

| Command | What it does |
| --- | --- |
| `npm run fetch` | Downloads new tabs of the sheet, plus the newest week already saved, as CSV into `data/`, and reads their proof hyperlinks from the sheet's HTML view into `data/links.json` (the CSV export drops links). |
| `npm run data` | Parses `data/*.csv` and `data/links.json` into `src/data/results.json`, which the site imports. |

Older weeks are never overwritten, so manual edits to their CSVs (for example renaming a player) are kept; run `npm run data` to apply them. The newest saved week is always downloaded again, so fix its names in the sheet itself.

To download an older week again, delete its CSV from `data/` and run `npm run update`. This discards any manual edits to that week.

The sheet must stay shared as "anyone with the link can view" for the fetch to work.

## Data assumptions

- Each tab is named `Week N | date range`, and holds one race with two boards side by side. The left board is treated as Beginner and the right as Advanced, even when the titles differ.
- Boards are ranked by RTA, as in the sheet.
- Players are matched by name, ignoring capitalisation.
- Missing or "Unknown" times display as "—".

## Project structure

```
data/                  CSV exports, tabs.json (tab names and gids), links.json (proof URLs)
scripts/fetch-data.mjs Downloads the sheet
scripts/build-data.mjs Builds src/data/results.json
src/lib/data.js        Loads the results, builds player stats
src/lib/stats.js       Calculations for the Data page and power rankings
src/components/        Weekly, Players, Player and Data pages
src/assets/            Images used by the site
```

Built with Vite and React. Navigation uses URL hashes (`#/week/68`, `#/players`, `#/players/rankings`, `#/player/name`, `#/data`), so no server-side routing is needed.
