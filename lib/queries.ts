import { cookies } from "next/headers";
import { randomUUID } from "crypto";
import {
  decodeShare,
  encodeShare,
  findCategoryBySlug,
  findProductById,
  findProductBySlug,
  loadCatalog,
  withShops,
  type BuildList,
  type BuildListItem,
  type ProductWithOffers,
} from "./catalog";
import { parseSpec, type CategorySlug } from "./types";
import { evaluateCompatibility, itemsFromListItems } from "./compat";

const COOKIE = "pb_build";

export function cheapestOffer<T extends { inStock: boolean; priceCents: number }>(offers: T[]) {
  const inStock = offers.filter((offer) => offer.inStock);
  const pool = inStock.length > 0 ? inStock : offers;
  return [...pool].sort((a, b) => a.priceCents - b.priceCents)[0];
}

function parseList(raw: string | undefined): BuildList | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as BuildList;
    if (!data?.id || !Array.isArray(data.items)) return null;
    return data;
  } catch {
    return null;
  }
}

export async function readBuildList(): Promise<BuildList | null> {
  const store = await cookies();
  return parseList(store.get(COOKIE)?.value);
}

export async function writeBuildList(list: BuildList) {
  const store = await cookies();
  store.set(COOKIE, JSON.stringify(list), {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365,
  });
}

export async function getOrCreateBuildList(): Promise<BuildList> {
  const existing = await readBuildList();
  if (existing) return existing;
  const created: BuildList = { id: randomUUID(), items: [] };
  await writeBuildList(created);
  return created;
}

export function shareTokenFor(list: BuildList) {
  return encodeShare(list.items);
}

export async function getCategories() {
  return [...loadCatalog().categories].sort((a, b) => a.sortOrder - b.sortOrder);
}

export async function getProductsByCategory(categorySlug: string) {
  const catalog = loadCatalog();
  const category = findCategoryBySlug(categorySlug, catalog);
  if (!category) return null;

  const products = catalog.products
    .filter((p) => p.categoryId === category.id)
    .map((p) => withShops(p, catalog))
    .sort((a, b) => a.name.localeCompare(b.name));

  return { category, products };
}

export async function getProductBySlug(slug: string) {
  const catalog = loadCatalog();
  const product = findProductBySlug(slug, catalog);
  if (!product) return null;
  const category = findCategoryBySlug(product.categoryId, catalog);
  if (!category) return null;
  return {
    ...withShops(product, catalog),
    category,
  };
}

export type ListItemWithProduct = BuildListItem & {
  product: ProductWithOffers;
};

function hydrateItems(items: BuildListItem[]) {
  const catalog = loadCatalog();
  const hydrated: ListItemWithProduct[] = [];
  for (const item of items) {
    const product = findProductById(item.productId, catalog);
    if (!product) continue;
    hydrated.push({ ...item, product: withShops(product, catalog) });
  }
  return hydrated;
}

export async function getCurrentListWithProducts() {
  const list = await readBuildList();
  const items = hydrateItems(list?.items ?? []);
  const compat = evaluateCompatibility(itemsFromListItems(items));
  return {
    listId: list?.id ?? null,
    shareToken: list ? encodeShare(list.items) : null,
    items,
    compat,
  };
}

export async function getSharedListWithProducts(token: string) {
  const decoded = decodeShare(token);
  if (!decoded) return null;
  const items = hydrateItems(decoded);
  if (items.length === 0 && decoded.length > 0) return null;
  const compat = evaluateCompatibility(itemsFromListItems(items));
  return {
    list: { id: token, items },
    compat,
  };
}

export function productCard(product: {
  id: string;
  slug: string;
  name: string;
  brand: string;
  imageUrl: string;
  spec: string;
  categoryId: string;
  offers: { priceCents: number; inStock: boolean; shop: { name: string } }[];
}) {
  const offer = cheapestOffer(product.offers);
  return {
    ...product,
    specObj: parseSpec(product.spec),
    cheapest: offer,
    categorySlug: product.categoryId as CategorySlug,
  };
}
