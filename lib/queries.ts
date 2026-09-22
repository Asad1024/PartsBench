import { unstable_cache } from "next/cache";
import { prisma } from "./prisma";
import { parseSpec, type CategorySlug } from "./types";
import { evaluateCompatibility, itemsFromListItems } from "./compat";

export async function getCategories() {
  return prisma.category.findMany({ orderBy: { sortOrder: "asc" } });
}

export function getProductsByCategory(categorySlug: string) {
  return unstable_cache(
    async () => {
      const category = await prisma.category.findUnique({ where: { slug: categorySlug } });
      if (!category) return null;

      const products = await prisma.product.findMany({
        where: { categoryId: category.id },
        include: { offers: { include: { shop: true } } },
        orderBy: { name: "asc" },
      });

      return { category, products };
    },
    ["products-by-category", categorySlug],
    { tags: ["products", "offers", `category:${categorySlug}`], revalidate: 300 },
  )();
}

export function getProductBySlug(slug: string) {
  return unstable_cache(
    async () =>
      prisma.product.findUnique({
        where: { slug },
        include: {
          category: true,
          offers: { include: { shop: true }, orderBy: { priceCents: "asc" } },
        },
      }),
    ["product-by-slug", slug],
    { tags: ["products", "offers", `product:${slug}`], revalidate: 300 },
  )();
}

export function cheapestOffer<T extends { inStock: boolean; priceCents: number }>(offers: T[]) {
  const inStock = offers.filter((offer) => offer.inStock);
  const pool = inStock.length > 0 ? inStock : offers;
  return [...pool].sort((a, b) => a.priceCents - b.priceCents)[0];
}

export async function getListWithProducts(listId: string) {
  const list = await prisma.buildList.findUnique({
    where: { id: listId },
    include: {
      items: {
        include: {
          product: {
            include: { offers: { include: { shop: true } } },
          },
        },
      },
    },
  });

  if (!list) return null;

  const compat = evaluateCompatibility(itemsFromListItems(list.items));

  return { list, compat };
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
