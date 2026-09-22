import { readFileSync, writeFileSync, existsSync, mkdirSync } from "fs";
import path from "path";

export type CatalogShop = {
  id: string;
  slug: string;
  name: string;
};

export type CatalogCategory = {
  id: string;
  slug: string;
  name: string;
  sortOrder: number;
};

export type CatalogOffer = {
  id: string;
  shopId: string;
  priceCents: number;
  inStock: boolean;
  url: string;
};

export type CatalogProduct = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  mpn?: string;
  imageUrl: string;
  spec: string;
  categoryId: string;
  offers: CatalogOffer[];
};

export type Catalog = {
  categories: CatalogCategory[];
  shops: CatalogShop[];
  products: CatalogProduct[];
};

export type BuildListItem = {
  id: string;
  productId: string;
  categoryId: string;
  qty: number;
};

export type BuildList = {
  id: string;
  items: BuildListItem[];
};

const CATALOG_PATH = path.join(process.cwd(), "data", "catalog.json");

let cache: Catalog | null = null;

export function catalogPath() {
  return CATALOG_PATH;
}

export function loadCatalog(): Catalog {
  if (cache) return cache;
  if (!existsSync(CATALOG_PATH)) {
    throw new Error(
      `Missing data/catalog.json. Run: npm run data:seed`,
    );
  }
  const raw = readFileSync(CATALOG_PATH, "utf8");
  cache = JSON.parse(raw) as Catalog;
  return cache;
}

export function saveCatalog(next: Catalog) {
  const dir = path.dirname(CATALOG_PATH);
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  writeFileSync(CATALOG_PATH, JSON.stringify(next, null, 2), "utf8");
  cache = next;
}

export function invalidateCatalogCache() {
  cache = null;
}

export function getShopMap(catalog: Catalog = loadCatalog()) {
  return new Map(catalog.shops.map((s) => [s.id, s]));
}

export function withShops(product: CatalogProduct, catalog: Catalog = loadCatalog()) {
  const shops = getShopMap(catalog);
  return {
    ...product,
    offers: product.offers
      .map((offer) => ({
        ...offer,
        shop: shops.get(offer.shopId) ?? { id: offer.shopId, slug: offer.shopId, name: offer.shopId },
      }))
      .sort((a, b) => a.priceCents - b.priceCents),
  };
}

export type ProductWithOffers = ReturnType<typeof withShops>;

export function findProductById(id: string, catalog: Catalog = loadCatalog()) {
  return catalog.products.find((p) => p.id === id) ?? null;
}

export function findProductBySlug(slug: string, catalog: Catalog = loadCatalog()) {
  return catalog.products.find((p) => p.slug === slug) ?? null;
}

export function findCategoryBySlug(slug: string, catalog: Catalog = loadCatalog()) {
  return catalog.categories.find((c) => c.slug === slug) ?? null;
}

/** Compact share payload for /list/[token] (no server DB needed). */
export function encodeShare(items: BuildListItem[]): string {
  const compact = items.map((i) => [i.productId, i.categoryId, i.qty] as const);
  return Buffer.from(JSON.stringify(compact), "utf8").toString("base64url");
}

export function decodeShare(token: string): BuildListItem[] | null {
  try {
    const raw = JSON.parse(Buffer.from(token, "base64url").toString("utf8")) as unknown;
    if (!Array.isArray(raw)) return null;
    return raw.map((row, index) => {
      const [productId, categoryId, qty] = row as [string, string, number];
      return {
        id: `shared-${index}`,
        productId,
        categoryId,
        qty: typeof qty === "number" ? qty : 1,
      };
    });
  } catch {
    return null;
  }
}
