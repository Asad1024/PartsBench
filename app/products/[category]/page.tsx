import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { ALL_CATEGORIES, BUILDER_CATEGORIES, parseSpec, type CategorySlug } from "@/lib/types";
import { getProductsByCategory, cheapestOffer } from "@/lib/queries";
import { prisma } from "@/lib/prisma";
import { itemsFromListItems, productFitsBuild, type CompatItem } from "@/lib/compat";
import { ProductBrowser, type BrowseRow } from "@/components/ProductBrowser";

export const dynamic = "force-dynamic";

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category: slug } = await params;
  const data = await getProductsByCategory(slug);
  if (!data) notFound();

  // Load the current build so we can flag which products fit.
  const listId = (await cookies()).get("pb_list")?.value;
  const list = listId
    ? await prisma.buildList.findUnique({
        where: { id: listId },
        include: { items: { include: { product: true } } },
      })
    : null;
  const currentItems: CompatItem[] = list ? itemsFromListItems(list.items) : [];
  // Only core components participate in compatibility checks; peripherals don't.
  const isCore = BUILDER_CATEGORIES.some((c) => c.slug === slug);
  const hasBuild = currentItems.length > 0 && isCore;

  const rows: BrowseRow[] = data.products.map((product) => {
    const spec = parseSpec(product.spec);
    const offer = cheapestOffer(product.offers);
    const bits = [
      spec.socket,
      spec.memoryType,
      spec.formFactor,
      spec.capacity,
      spec.size,
      spec.resolution,
      spec.refreshHz ? `${spec.refreshHz}Hz` : null,
      spec.panel,
      spec.edition,
      spec.switchType,
      spec.layout,
      spec.dpi ? `${spec.dpi} DPI` : null,
      spec.connection,
      spec.tdp ? `${spec.tdp}W` : null,
      spec.wattage ? `${spec.wattage}W` : null,
    ]
      .filter(Boolean)
      .slice(0, 4);

    const fit = hasBuild
      ? productFitsBuild(currentItems, {
          categoryId: slug as CategorySlug,
          spec,
          name: product.name,
          qty: 1,
        })
      : null;

    return {
      id: product.id,
      slug: product.slug,
      name: product.name,
      brand: product.brand,
      imageUrl: product.imageUrl,
      specText: bits.join(" · "),
      priceCents: offer?.priceCents ?? null,
      inStock: offer?.inStock ?? false,
      compatible: fit ? fit.compatible : null,
      issues: fit ? fit.issues : [],
    };
  });

  return (
    <ProductBrowser
      categorySlug={slug}
      categoryName={data.category.name}
      categories={ALL_CATEGORIES}
      products={rows}
      hasBuild={hasBuild}
    />
  );
}
