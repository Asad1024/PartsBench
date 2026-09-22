# PartsBench

A PCPartPicker-style PC build planner: pick parts, get real-time **compatibility checks**, estimate wattage, compare sample shop prices, and share your build.

Built with **Next.js 15 (App Router, RSC + Server Actions)**, a **JSON catalog** (no hosted database required), and **Tailwind CSS**.

## Features

- **16 categories / 150+ parts** — core components plus peripherals & extras.
- **Compatibility engine** — socket, memory, cooler, case, GPU length, RAM slots, storage, PSU connectors, radiator fit.
- **Wattage estimate** with recommended PSU sizing.
- **Compatibility-aware browsing** and **Auto-pick**.
- **Shareable builds** encoded in the URL (no server DB).
- **Admin import** — CSV prices / image refresh (writes `data/catalog.json` locally).

## Data (no DATABASE_URL)

Product data lives in **`data/catalog.json`**. Build lists are stored in an HTTP-only cookie; share links encode the parts in the URL.

```bash
npm install
cp .env.example .env   # set ADMIN_PASSWORD (no database URL needed)
npm run data:seed      # writes data/catalog.json + placeholder SVGs
npm run dev            # http://localhost:3000
```

## Deploy on Vercel

1. Push this repo.
2. In Vercel → Environment Variables, set only:
   - `ADMIN_PASSWORD` (required for `/admin`)
   - optional Icecat credentials
3. **Do not set `DATABASE_URL`** — it is unused.
4. Deploy. The seeded `data/catalog.json` ships with the app.

> Admin CSV/image imports update the JSON file on disk. On Vercel’s read-only filesystem those writes won’t persist across deploys — re-seed locally and redeploy, or keep imports for local use.

## Scripts

- `npm run data:seed` — regenerate `data/catalog.json`
- `npm run data:enrich` — live Wikidata/Wikipedia summaries into the catalog
- `npm test` — compatibility unit tests

> Prices are sample/demo data for illustration, not live retailer quotes.
