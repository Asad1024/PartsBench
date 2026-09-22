# PartsBench

A PCPartPicker-style PC build planner: pick parts, get real-time **compatibility checks**, estimate wattage, compare sample shop prices, and share your build.

Built with **Next.js 15 (App Router, RSC + Server Actions)**, **Prisma + SQLite**, and **Tailwind CSS**.

## Features

- **16 categories / 150+ parts** — core components (CPU, cooler, motherboard, memory, storage, GPU, case, PSU) plus peripherals & extras (OS, monitor, case fans, keyboard, mouse, headset, speakers, webcam).
- **Compatibility engine** — CPU↔socket, memory type, cooler↔socket & cooling capacity, case form factor, GPU length, RAM slots/capacity, storage M.2/SATA, PSU PCIe connectors, and AIO radiator fit.
- **Wattage estimate** with recommended PSU sizing.
- **Compatibility-aware browsing** — "Compatible / Won't fit" badges and a "compatible only" filter.
- **Auto-pick** — one click fills every empty core slot with the cheapest compatible part.
- **Shareable builds** via permalink, multi-quantity items, and single-instance swap.
- **Admin import** — CSV price import and product image refresh.
- **Honest data enrichment** — live Wikidata/Wikipedia summaries where available, spec-derived fallbacks otherwise.

## Getting started

```bash
npm install
cp .env.example .env   # then set ADMIN_PASSWORD and DATABASE_URL
npm run db:push        # create the SQLite schema
npm run db:seed        # seed products, shops, and offers
npm run dev            # http://localhost:3000
```

## Scripts

- `npm run dev` — start the dev server
- `npm run build` / `npm start` — production build & serve
- `npm run db:seed` — seed the database
- `npm run data:enrich` — enrich products with live summaries (Wikidata/Wikipedia)
- `npm test` — run the compatibility engine unit tests

> Prices are sample/demo data for illustration, not live retailer quotes.
