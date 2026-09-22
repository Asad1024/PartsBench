import Link from "next/link";
import { notFound } from "next/navigation";
import { getListWithProducts, cheapestOffer } from "@/lib/queries";
import { formatMoney } from "@/lib/money";
import { ALL_CATEGORIES, BUILDER_CATEGORIES } from "@/lib/types";
import { CompatBar } from "@/components/CompatBar";
import { copySharedList } from "@/app/actions";

export const dynamic = "force-dynamic";

export default async function SharedListPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await getListWithProducts(id);
  if (!data) notFound();

  const grouped: Record<string, typeof data.list.items> = {};
  for (const item of data.list.items) {
    (grouped[item.categoryId] ??= []).push(item);
  }

  const total = data.list.items.reduce((sum, item) => {
    const offer = cheapestOffer(item.product.offers);
    return sum + (offer?.priceCents ?? 0) * item.qty;
  }, 0);

  const coreSlugs = new Set(BUILDER_CATEGORIES.map((c) => c.slug));

  return (
    <div className="space-y-6 animate-in">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Shared part list</h1>
          <p className="mt-1 font-mono text-sm text-muted">/list/{id}</p>
        </div>
        <form action={copySharedList.bind(null, id)}>
          <button className="btn btn-primary">Copy to my builder</button>
        </form>
      </div>

      <CompatBar compat={data.compat} />

      <div className="card overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="surface-2 text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Component</th>
              <th className="px-4 py-3 font-medium">Selection</th>
              <th className="px-4 py-3 font-medium">Qty</th>
              <th className="px-4 py-3 font-medium">Price</th>
            </tr>
          </thead>
          <tbody>
            {ALL_CATEGORIES.map((category) => {
              const rows = grouped[category.slug] ?? [];
              if (rows.length === 0) {
                // Core parts always show as a placeholder; optional peripherals are hidden when empty.
                if (!coreSlugs.has(category.slug)) return null;
                return (
                  <tr key={category.slug} className="border-t border-line">
                    <td className="px-4 py-3 font-medium">{category.name}</td>
                    <td className="px-4 py-3 text-muted" colSpan={3}>
                      Not selected
                    </td>
                  </tr>
                );
              }
              return rows.map((item, idx) => {
                const offer = cheapestOffer(item.product.offers);
                return (
                  <tr key={item.id} className="border-t border-line">
                    <td className="px-4 py-3 font-medium">{idx === 0 ? category.name : ""}</td>
                    <td className="px-4 py-3">
                      <Link href={`/product/${item.product.slug}`} className="hover:underline">
                        {item.product.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3">×{item.qty}</td>
                    <td className="px-4 py-3">
                      {offer ? formatMoney(offer.priceCents * item.qty) : "—"}
                    </td>
                  </tr>
                );
              });
            })}
          </tbody>
        </table>
      </div>

      <div className="card flex items-center justify-between px-5 py-4 text-lg font-semibold">
        <span className="text-sm font-normal text-muted">Estimated total</span>
        <span>{formatMoney(total)}</span>
      </div>
    </div>
  );
}
