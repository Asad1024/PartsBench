/**
 * Honest enrichment using ONLY reliable free data:
 *  - Real one-line summaries from Wikidata (CPUs/GPUs that actually have entities).
 * No fake images and no fabricated rating/warranty/shipping. Every product keeps
 * its category-accurate generated placeholder card (public/products/<id>.svg).
 * Also cleans up any previously downloaded dummy images.
 *
 * Run: npm run data:enrich
 */
import { unlink } from "fs/promises";
import path from "path";
import { prisma } from "../lib/prisma";
import { parseSpec, type ProductSpec } from "../lib/types";

const UA = "PartsBench/1.0 (PC builder demo; data enrichment)";
const OUT_DIR = path.join(process.cwd(), "public", "products");

// Only these categories realistically have Wikidata entities.
const WIKIDATA_CATEGORIES = new Set(["cpu", "gpu"]);

// Categories we try to enrich with LIVE Wikipedia summaries (fallback: spec blurb).
const WIKIPEDIA_CATEGORIES = new Set([
  "os",
  "monitor",
  "fans",
  "keyboard",
  "mouse",
  "headset",
  "speakers",
  "webcam",
]);

// Operating systems map cleanly to real Wikipedia articles.
const OS_WIKIPEDIA_TITLES: Record<string, string> = {
  "windows-11-home": "Windows 11",
  "windows-11-pro": "Windows 11",
  "windows-10-pro": "Windows 10",
  "ubuntu-desktop-2404": "Ubuntu",
  "fedora-workstation-41": "Fedora Linux",
};

async function safe<T>(fn: () => Promise<T>, fallback: T, tries = 3): Promise<T> {
  for (let i = 0; i < tries; i++) {
    try {
      return await fn();
    } catch {
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  return fallback;
}

async function wikidataSummary(query: string): Promise<string | null> {
  const url = new URL("https://www.wikidata.org/w/api.php");
  url.search = new URLSearchParams({
    action: "wbsearchentities",
    search: query,
    language: "en",
    format: "json",
    limit: "1",
  }).toString();
  return safe(async () => {
    const r = await fetch(url, { headers: { "User-Agent": UA } });
    if (!r.ok) throw new Error(String(r.status));
    const d = (await r.json()) as { search?: { description?: string }[] };
    return d.search?.[0]?.description ?? null;
  }, null);
}

async function wikipediaSummaryByTitle(title: string): Promise<string | null> {
  const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
  return safe(async () => {
    const r = await fetch(url, { headers: { "User-Agent": UA } });
    if (!r.ok) throw new Error(String(r.status));
    const d = (await r.json()) as { extract?: string; type?: string };
    if (d.type === "disambiguation" || !d.extract) return null;
    return d.extract;
  }, null);
}

async function wikipediaSearchTitle(query: string): Promise<string | null> {
  const url = new URL("https://en.wikipedia.org/w/api.php");
  url.search = new URLSearchParams({
    action: "query",
    list: "search",
    srsearch: query,
    srlimit: "1",
    format: "json",
  }).toString();
  return safe(async () => {
    const r = await fetch(url, { headers: { "User-Agent": UA } });
    if (!r.ok) throw new Error(String(r.status));
    const d = (await r.json()) as { query?: { search?: { title?: string }[] } };
    return d.query?.search?.[0]?.title ?? null;
  }, null);
}

// Model tokens contain a digit (e.g. C920, K552, G502, 27GP850) — used to
// confirm a Wikipedia hit actually refers to THIS product, not a brand page.
function modelTokens(name: string): string[] {
  return name
    .split(/\s+/)
    .map((t) => t.replace(/[^a-z0-9]/gi, ""))
    .filter((t) => t.length >= 2 && /\d/.test(t));
}

async function livePeripheralSummary(name: string): Promise<string | null> {
  const title = await wikipediaSearchTitle(name);
  if (!title) return null;
  const tokens = modelTokens(name);
  const t = title.toLowerCase();
  // Only trust the hit if a model token appears in the article title.
  if (tokens.length && !tokens.some((tok) => t.includes(tok.toLowerCase()))) return null;
  return wikipediaSummaryByTitle(title);
}

// Honest fallback description derived from the product's real specs.
function specSummary(categoryId: string, spec: ProductSpec): string | null {
  const j = (...parts: (string | number | undefined)[]) =>
    parts.filter((x) => x !== undefined && x !== "").join(" ");
  switch (categoryId) {
    case "monitor":
      return j(spec.size, spec.resolution, spec.refreshHz && `${spec.refreshHz}Hz`, spec.panel, "monitor.") || null;
    case "fans":
      return j(spec.size, spec.connection, "case fan.") || null;
    case "keyboard":
      return j(spec.layout, spec.switchType, "mechanical keyboard", spec.connection && `(${spec.connection}).`) || null;
    case "mouse":
      return j(spec.dpi && `${spec.dpi} DPI`, spec.connection, "gaming mouse.") || null;
    case "headset":
      return j(spec.connection, "gaming headset.") || null;
    case "speakers":
      return j(spec.connection, "desktop speakers.") || null;
    case "webcam":
      return j(spec.resolution, "webcam.") || null;
    default:
      return null;
  }
}

async function removeIfExists(file: string) {
  try {
    await unlink(file);
  } catch {
    /* ignore */
  }
}

async function main() {
  const products = await prisma.product.findMany({ orderBy: { name: "asc" } });
  console.log(
    `Cleaning up + enriching ${products.length} products (Wikidata for CPUs/GPUs, live Wikipedia for OS/peripherals)…`,
  );

  let wikiHits = 0;
  let wikipediaHits = 0;
  let specHits = 0;
  let removedImages = 0;

  for (const product of products) {
    const spec = parseSpec(product.spec);

    // Strip any fake/dummy enrichment fields.
    delete spec.rating;
    delete spec.warranty;
    delete spec.shipping;

    let summary: string | null = null;
    let source: string | null = null;

    if (WIKIDATA_CATEGORIES.has(product.categoryId)) {
      // Real one-line descriptions from Wikidata (CPUs/GPUs).
      summary = await wikidataSummary(product.name);
      await new Promise((r) => setTimeout(r, 120));
      if (summary) {
        source = "Wikidata";
        wikiHits += 1;
      }
    } else if (WIKIPEDIA_CATEGORIES.has(product.categoryId)) {
      // Try LIVE Wikipedia first.
      if (product.categoryId === "os" && OS_WIKIPEDIA_TITLES[product.id]) {
        summary = await wikipediaSummaryByTitle(OS_WIKIPEDIA_TITLES[product.id]);
      } else {
        summary = await livePeripheralSummary(product.name);
      }
      await new Promise((r) => setTimeout(r, 120));

      if (summary) {
        // Trim long Wikipedia extracts to the first sentence or ~220 chars.
        summary = summary.split(". ")[0].slice(0, 220).trim();
        if (!/[.!?]$/.test(summary)) summary += ".";
        source = "Wikipedia";
        wikipediaHits += 1;
      } else {
        // Honest fallback derived from the product's real specs.
        summary = specSummary(product.categoryId, spec);
        if (summary) {
          source = "Spec summary";
          specHits += 1;
        }
      }
    }

    if (summary && source) {
      spec.summary = summary;
      spec.source = source;
    } else {
      delete spec.summary;
      delete spec.source;
    }

    // Remove any previously downloaded dummy image files.
    for (const ext of ["webp", "jpg", "jpeg", "png"]) {
      await removeIfExists(path.join(OUT_DIR, `${product.id}.${ext}`));
    }
    removedImages += 1;

    // Always use the honest, category-accurate placeholder card.
    const imageUrl = `/products/${product.id}.svg`;

    await prisma.product.update({
      where: { id: product.id },
      data: { spec: JSON.stringify(spec), imageUrl },
    });
  }

  console.log(
    `Done. Live summaries — Wikidata: ${wikiHits}, Wikipedia: ${wikipediaHits}; spec-derived fallback: ${specHits}. Reset ${removedImages} products to placeholder cards.`,
  );
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
