"use server";

import { randomUUID } from "crypto";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { isSingleInstance, parseSpec, type CategorySlug } from "@/lib/types";
import { cheapestOffer } from "@/lib/queries";
import { itemsFromListItems, productFitsBuild, type CompatItem } from "@/lib/compat";

const COOKIE = "pb_list";

function newId() {
  return randomUUID();
}

export async function getOrCreateListId() {
  const store = await cookies();
  const existing = store.get(COOKIE)?.value;
  if (existing) {
    const found = await prisma.buildList.findUnique({ where: { id: existing } });
    if (found) return found.id;
  }

  const created = await prisma.buildList.create({ data: { id: newId() } });
  store.set(COOKIE, created.id, { path: "/", httpOnly: true, sameSite: "lax" });
  return created.id;
}

export async function addPartToList(productId: string): Promise<void> {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) return;

  const listId = await getOrCreateListId();

  if (isSingleInstance(product.categoryId)) {
    // Only one of these per build — swap out anything already selected.
    await prisma.listItem.deleteMany({ where: { listId, categoryId: product.categoryId } });
    await prisma.listItem.create({
      data: {
        id: newId(),
        listId,
        productId: product.id,
        categoryId: product.categoryId,
      },
    });
  } else {
    const existing = await prisma.listItem.findFirst({
      where: { listId, categoryId: product.categoryId, productId: product.id },
    });

    if (existing) {
      await prisma.listItem.update({
        where: { id: existing.id },
        data: { qty: existing.qty + 1 },
      });
    } else {
      await prisma.listItem.create({
        data: {
          id: newId(),
          listId,
          productId: product.id,
          categoryId: product.categoryId,
        },
      });
    }
  }

  await prisma.buildList.update({ where: { id: listId }, data: { updatedAt: new Date() } });

  revalidatePath("/");
  revalidatePath(`/list/${listId}`);
  redirect("/");
}

export async function setItemQty(itemId: string, qty: number): Promise<void> {
  const listId = await getOrCreateListId();
  const item = await prisma.listItem.findFirst({ where: { id: itemId, listId } });
  if (!item) return;

  if (qty <= 0) {
    await prisma.listItem.delete({ where: { id: item.id } });
  } else {
    await prisma.listItem.update({ where: { id: item.id }, data: { qty: Math.min(qty, 99) } });
  }
  revalidatePath("/");
}

export async function removeItem(itemId: string): Promise<void> {
  const listId = await getOrCreateListId();
  await prisma.listItem.deleteMany({ where: { id: itemId, listId } });
  revalidatePath("/");
}

// Order chosen so earlier picks constrain later ones sensibly
// (CPU/board first, PSU/case last once power draw & GPU size are known).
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
  const listId = await getOrCreateListId();
  const list = await prisma.buildList.findUnique({
    where: { id: listId },
    include: { items: { include: { product: true } } },
  });

  const present = new Set((list?.items ?? []).map((i) => i.categoryId));
  const missing = AUTO_ORDER.filter((c) => !present.has(c));
  if (missing.length === 0) {
    redirect("/");
  }

  // Running compatibility context that grows as we add parts.
  const current: CompatItem[] = list ? itemsFromListItems(list.items) : [];

  for (const categoryId of missing) {
    const products = await prisma.product.findMany({
      where: { categoryId },
      include: { offers: true },
    });

    // Sort by cheapest in-stock price ascending.
    const ranked = products
      .map((product) => ({ product, offer: cheapestOffer(product.offers) }))
      .filter((r) => r.offer)
      .sort((a, b) => {
        const aStock = a.offer!.inStock ? 0 : 1;
        const bStock = b.offer!.inStock ? 0 : 1;
        if (aStock !== bStock) return aStock - bStock;
        return a.offer!.priceCents - b.offer!.priceCents;
      });

    if (ranked.length === 0) continue;

    // Prefer the cheapest option that keeps the build compatible; fall back to cheapest.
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

    await prisma.listItem.create({
      data: { id: newId(), listId, productId: pick.product.id, categoryId },
    });
    current.push({
      categoryId,
      spec: parseSpec(pick.product.spec),
      name: pick.product.name,
      qty: 1,
    });
  }

  await prisma.buildList.update({ where: { id: listId }, data: { updatedAt: new Date() } });
  revalidatePath("/");
  redirect("/");
}

export async function startNewList(): Promise<void> {
  const store = await cookies();
  const created = await prisma.buildList.create({ data: { id: newId() } });
  store.set(COOKIE, created.id, { path: "/", httpOnly: true, sameSite: "lax" });
  revalidatePath("/");
}

export async function copySharedList(sourceId: string): Promise<void> {
  const source = await prisma.buildList.findUnique({
    where: { id: sourceId },
    include: { items: true },
  });
  if (!source) return;

  const created = await prisma.buildList.create({
    data: {
      id: newId(),
      items: {
        create: source.items.map((item) => ({
          id: newId(),
          productId: item.productId,
          categoryId: item.categoryId,
          qty: item.qty,
        })),
      },
    },
  });

  const store = await cookies();
  store.set(COOKIE, created.id, { path: "/", httpOnly: true, sameSite: "lax" });
  revalidatePath("/");
  redirect("/");
}
