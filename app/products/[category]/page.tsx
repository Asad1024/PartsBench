import { notFound } from "next/navigation";
import { ALL_CATEGORIES, BUILDER_CATEGORIES, parseSpec, type CategorySlug } from "@/lib/types";
import { getProductsByCategory, cheapestOffer, readBuildList } from "@/lib/queries";
import { findProductById, loadCatalog } from "@/lib/catalog";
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

  const list = await readBuildList();
  const catalog = loadCatalog();
  const currentItems: CompatItem[] = list
    ? itemsFromListItems(
        list.items
          .map((item) => {
            const product = findProductById(item.productId, catalog);
            if (!product) return null;
            return {
              qty: item.qty,
              product: {
                categoryId: product.categoryId,
                name: product.name,
                spec: product.spec,
              },
            };
          })
          .filter((x): x is NonNullable<typeof x> => x != null),
      )
    : [];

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
