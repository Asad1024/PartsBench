import { prisma } from "./prisma";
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

  for (const [index, row] of rows.entries()) {
    if (!row.shop || !row.price) {
      errors.push(`Row ${index + 2}: shop and price are required`);
      continue;
    }

    const product = row.slug
      ? await prisma.product.findUnique({ where: { slug: row.slug } })
      : row.mpn
        ? await prisma.product.findFirst({ where: { mpn: row.mpn } })
        : null;

    if (!product) {
      errors.push(`Row ${index + 2}: product not found (${row.slug || row.mpn || "no id"})`);
      continue;
    }

    const shopSlug = slugify(row.shop);
    const shop = await prisma.shop.upsert({
      where: { slug: shopSlug },
      update: { name: row.shop },
      create: { id: shopSlug, slug: shopSlug, name: row.shop },
    });

    await prisma.offer.upsert({
      where: { productId_shopId: { productId: product.id, shopId: shop.id } },
      update: {
        priceCents: Math.round(row.price * 100),
        inStock: row.inStock,
        url: row.url || `https://example.com/${shop.slug}/${product.slug}`,
      },
      create: {
        id: rowId(),
        productId: product.id,
        shopId: shop.id,
        priceCents: Math.round(row.price * 100),
        inStock: row.inStock,
        url: row.url || `https://example.com/${shop.slug}/${product.slug}`,
      },
    });
    updated += 1;
  }

  return { updated, errors };
}

export async function importOfferCsv(text: string) {
  return importOfferRows(parseOfferCsv(text));
}