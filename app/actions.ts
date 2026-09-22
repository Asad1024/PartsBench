"use server";

import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isSingleInstance, parseSpec, type CategorySlug } from "@/lib/types";
import {
  cheapestOffer,
  getOrCreateBuildList,
  writeBuildList,
} from "@/lib/queries";
import {
  decodeShare,
  findProductById,
  loadCatalog,
  withShops,
  type BuildListItem,
} from "@/lib/catalog";
import { itemsFromListItems, productFitsBuild, type CompatItem } from "@/lib/compat";

function newId() {
  return randomUUID();
}

export async function addPartToList(productId: string): Promise<void> {
  const product = findProductById(productId);
  if (!product) return;

  const list = await getOrCreateBuildList();

  if (isSingleInstance(product.categoryId)) {
    list.items = list.items.filter((i) => i.categoryId !== product.categoryId);
    list.items.push({
      id: newId(),
      productId: product.id,
      categoryId: product.categoryId,
      qty: 1,
    });
  } else {
    const existing = list.items.find(
      (i) => i.categoryId === product.categoryId && i.productId === product.id,
    );
    if (existing) {
      existing.qty = Math.min(existing.qty + 1, 99);
    } else {
      list.items.push({
        id: newId(),
        productId: product.id,
        categoryId: product.categoryId,
        qty: 1,
      });
    }
  }

  await writeBuildList(list);
  revalidatePath("/");
  redirect("/");
}

export async function setItemQty(itemId: string, qty: number): Promise<void> {
  const list = await getOrCreateBuildList();
  const item = list.items.find((i) => i.id === itemId);
  if (!item) return;

  if (qty <= 0) {
    list.items = list.items.filter((i) => i.id !== itemId);
  } else {
    item.qty = Math.min(qty, 99);
  }
  await writeBuildList(list);
  revalidatePath("/");
}

export async function removeItem(itemId: string): Promise<void> {
  const list = await getOrCreateBuildList();
  list.items = list.items.filter((i) => i.id !== itemId);
  await writeBuildList(list);
  revalidatePath("/");
}

const AUTO_ORDER: CategorySlug[] = [
  "cpu",
  "motherboard",
  "memory",
  "gpu",
  "cooler",
  "case",
  "storage",
  "psu",
];

export async function autoCompleteBuild(): Promise<void> {
  const list = await getOrCreateBuildList();
  const catalog = loadCatalog();
  const present = new Set(list.items.map((i) => i.categoryId));
  const missing = AUTO_ORDER.filter((c) => !present.has(c));
  if (missing.length === 0) {
    redirect("/");
  }

  const current: CompatItem[] = itemsFromListItems(
    list.items.map((item) => {
      const product = findProductById(item.productId, catalog)!;
      return {
        qty: item.qty,
        product: { categoryId: product.categoryId, name: product.name, spec: product.spec },
      };
    }).filter((row) => row.product),
  );

  for (const categoryId of missing) {
    const ranked = catalog.products
      .filter((p) => p.categoryId === categoryId)
      .map((product) => ({ product, offer: cheapestOffer(withShops(product, catalog).offers) }))
      .filter((r) => r.offer)
      .sort((a, b) => {
        const aStock = a.offer!.inStock ? 0 : 1;
        const bStock = b.offer!.inStock ? 0 : 1;
        if (aStock !== bStock) return aStock - bStock;
        return a.offer!.priceCents - b.offer!.priceCents;
      });

    if (ranked.length === 0) continue;

    const pick =
      ranked.find(
        (r) =>
          productFitsBuild(current, {
            categoryId,
            spec: parseSpec(r.product.spec),
            name: r.product.name,
            qty: 1,
          }).compatible,
      ) ?? ranked[0];

    list.items.push({
      id: newId(),
      productId: pick.product.id,
      categoryId,
      qty: 1,
    });
    current.push({
      categoryId,
      spec: parseSpec(pick.product.spec),
      name: pick.product.name,
      qty: 1,
    });
  }

  await writeBuildList(list);
  revalidatePath("/");
  redirect("/");
}

export async function startNewList(): Promise<void> {
  await writeBuildList({ id: newId(), items: [] });
  revalidatePath("/");
}

export async function copySharedList(token: string): Promise<void> {
  const decoded = decodeShare(token);
  if (!decoded) return;

  const items: BuildListItem[] = decoded.map((item) => ({
    id: newId(),
    productId: item.productId,
    categoryId: item.categoryId,
    qty: item.qty,
  }));

  await writeBuildList({ id: newId(), items });
  revalidatePath("/");
  redirect("/");
}
