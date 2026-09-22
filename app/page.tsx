import { cookies } from "next/headers";
import { BUILDER_CATEGORIES, PERIPHERAL_CATEGORIES } from "@/lib/types";
import { prisma } from "@/lib/prisma";
import { cheapestOffer } from "@/lib/queries";
import { evaluateCompatibility, itemsFromListItems } from "@/lib/compat";
import { formatMoney } from "@/lib/money";
import { CompatBar } from "@/components/CompatBar";
import { PartRow, type BuilderItem } from "@/components/PartRow";
import { CategoryIcon } from "@/components/CategoryIcon";
import { startNewList, autoCompleteBuild } from "./actions";

export const dynamic = "force-dynamic";

export default async function BuilderPage() {
  const listId = (await cookies()).get("pb_list")?.value;
  const list = listId
    ? await prisma.buildList.findUnique({
        where: { id: listId },
        include: {
          items: {
            include: { product: { include: { offers: { include: { shop: true } } } } },
          },
        },
      })
    : null;

  const items = list?.items ?? [];

  const grouped: Record<string, BuilderItem[]> = {};
  for (const item of items) {
    (grouped[item.categoryId] ??= []).push({
      id: item.id,
      qty: item.qty,
      product: item.product,
      cheapest: cheapestOffer(item.product.offers),
    });
  }

  const compat = evaluateCompatibility(itemsFromListItems(items));
  const total = items.reduce((sum, item) => {
    const offer = cheapestOffer(item.product.offers);
    return sum + (offer?.priceCents ?? 0) * item.qty;
  }, 0);
  const partCount = items.reduce((n, item) => n + item.qty, 0);
  const coreCount = BUILDER_CATEGORIES.length;
  const filledCategories = BUILDER_CATEGORIES.filter((c) => grouped[c.slug]).length;
  const missingCategories = BUILDER_CATEGORIES.filter((c) => !grouped[c.slug]);

  return (
    <div className="space-y-6">
      <section className="card relative overflow-hidden p-6 animate-in">
        <div
          className="pointer-events-none absolute inset-0 opacity-70"
          style={{
            background:
              "radial-gradient(600px 200px at 90% -20%, color-mix(in srgb, var(--brand) 22%, transparent), transparent 70%)",
          }}
        />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">Choose your parts</h1>
            <p className="mt-1 text-muted">Build a list, check fit, and compare sample shop prices.</p>
            <div className="mt-3 flex items-center gap-3 text-sm text-muted">
              <span className="chip">{filledCategories}/{coreCount} core parts</span>
              <span className="chip">{partCount} part{partCount === 1 ? "" : "s"}</span>
              {listId ? (
                <span className="chip font-mono">/list/{listId.slice(0, 8)}</span>
              ) : null}
            </div>
          </div>
          <div className="flex gap-2">
            {listId ? (
              <a href={`/list/${listId}`} className="btn btn-ghost">
                Copy permalink
              </a>
            ) : null}
            <form action={startNewList}>
              <button className="btn btn-ghost">Start new</button>
            </form>
          </div>
        </div>
        <div className="relative mt-4 h-2 w-full overflow-hidden rounded-full surface-2">
          <div
            className="h-full rounded-full transition-all"
            style={{
              width: `${Math.min(100, (filledCategories / coreCount) * 100)}%`,
              background: "linear-gradient(90deg, var(--brand), var(--ok))",
            }}
          />
        </div>
      </section>

      <CompatBar compat={compat} />

      {missingCategories.length > 0 ? (
        <section className="card flex flex-wrap items-center justify-between gap-3 p-4 animate-in">
          <div>
            <h2 className="font-semibold">Complete your build</h2>
            <p className="mt-1 text-sm text-muted">
              {missingCategories.length} categor{missingCategories.length === 1 ? "y" : "ies"} still
              empty. Auto-pick fills each with the cheapest part that stays compatible.
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {missingCategories.map((category) => (
                <a key={category.slug} href={`/products/${category.slug}`} className="chip hover:bg-panel2">
                  <CategoryIcon slug={category.slug} className="h-3.5 w-3.5" />
                  {category.name}
                </a>
              ))}
            </div>
          </div>
          <form action={autoCompleteBuild}>
            <button className="btn btn-primary">Auto-pick compatible parts</button>
          </form>
        </section>
      ) : null}

      <div className="space-y-3">
        {BUILDER_CATEGORIES.map((category) => (
          <PartRow
            key={category.slug}
            categoryName={category.name}
            categorySlug={category.slug}
            items={grouped[category.slug] ?? []}
          />
        ))}
      </div>

      <div className="space-y-3">
        <div className="flex items-center gap-3 pt-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
            Peripherals &amp; extras
          </h2>
          <span className="chip">optional</span>
          <div className="h-px flex-1 bg-line" />
        </div>
        {PERIPHERAL_CATEGORIES.map((category) => (
          <PartRow
            key={category.slug}
            categoryName={category.name}
            categorySlug={category.slug}
            items={grouped[category.slug] ?? []}
          />
        ))}
      </div>

      <div className="card sticky bottom-4 flex items-center justify-between px-5 py-4 text-lg font-semibold shadow-lg">
        <span className="text-sm font-normal text-muted">Estimated build total</span>
        <span>{formatMoney(total)}</span>
      </div>

      {compat.notes.filter((n) => n.level !== "ok").length > 0 || compat.notes.length > 0 ? (
        <section className="card p-4">
          <h2 className="mb-2 font-semibold">Compatibility notes</h2>
          <ul className="space-y-1.5 text-sm">
            {compat.notes.map((note) => (
              <li key={note.message} className="flex items-start gap-2">
                <span
                  className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                  style={{
                    background:
                      note.level === "issue"
                        ? "var(--issue)"
                        : note.level === "warn"
                          ? "var(--warn)"
                          : "var(--ok)",
                  }}
                />
                <span className="text-muted">{note.message}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
