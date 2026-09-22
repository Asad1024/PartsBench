import {
  invalidateCatalogCache,
  loadCatalog,
  saveCatalog,
} from "./catalog";
import { parseOfferCsv, type OfferRow } from "./csv";

function slugify(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function rowId() {
  return Math.random().toString(36).slice(2, 10);
}

export async function importOfferRows(rows: OfferRow[]) {
  let updated = 0;
  const errors: string[] = [];
  const catalog = loadCatalog();

  for (const [index, row] of rows.entries()) {
    if (!row.shop || !row.price) {
      errors.push(`Row ${index + 2}: shop and price are required`);
      continue;
    }

    const product = row.slug
      ? catalog.products.find((p) => p.slug === row.slug)
      : row.mpn
        ? catalog.products.find((p) => p.mpn === row.mpn)
        : null;

    if (!product) {
      errors.push(`Row ${index + 2}: product not found (${row.slug || row.mpn || "no id"})`);
      continue;
    }

    const shopSlug = slugify(row.shop);
    let shop = catalog.shops.find((s) => s.slug === shopSlug);
    if (!shop) {
      shop = { id: shopSlug, slug: shopSlug, name: row.shop };
      catalog.shops.push(shop);
    } else {
      shop.name = row.shop;
    }

    const priceCents = Math.round(row.price * 100);
    const url = row.url || `https://example.com/${shop.slug}/${product.slug}`;
    const existing = product.offers.find((o) => o.shopId === shop!.id);
    if (existing) {
      existing.priceCents = priceCents;
      existing.inStock = row.inStock;
      existing.url = url;
    } else {
      product.offers.push({
        id: rowId(),
        shopId: shop.id,
        priceCents,
        inStock: row.inStock,
        url,
      });
    }
    updated += 1;
  }

  saveCatalog(catalog);
  invalidateCatalogCache();
  return { updated, errors };
}

export async function importOfferCsv(text: string) {
  return importOfferRows(parseOfferCsv(text));
}
