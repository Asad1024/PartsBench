"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ProductImage } from "@/components/ProductImage";
import { CategoryIcon } from "@/components/CategoryIcon";
import { formatMoney } from "@/lib/money";
import { addPartToList } from "@/app/actions";

export type BrowseRow = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  imageUrl: string;
  specText: string;
  priceCents: number | null;
  inStock: boolean;
  compatible: boolean | null;
  issues: string[];
};

type Cat = { slug: string; name: string };
type Sort = "name" | "price-asc" | "price-desc";

export function ProductBrowser({
  categorySlug,
  categoryName,
  categories,
  products,
  hasBuild = false,
}: {
  categorySlug: string;
  categoryName: string;
  categories: Cat[];
  products: BrowseRow[];
  hasBuild?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("name");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [compatibleOnly, setCompatibleOnly] = useState(false);

  const incompatibleCount = useMemo(
    () => products.filter((p) => p.compatible === false).length,
    [products],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let rows = products.filter((p) => {
      if (inStockOnly && !p.inStock) return false;
      if (compatibleOnly && p.compatible === false) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.specText.toLowerCase().includes(q)
      );
    });
    rows = [...rows].sort((a, b) => {
      if (sort === "name") return a.name.localeCompare(b.name);
      const ap = a.priceCents ?? Number.MAX_SAFE_INTEGER;
      const bp = b.priceCents ?? Number.MAX_SAFE_INTEGER;
      return sort === "price-asc" ? ap - bp : bp - ap;
    });
    return rows;
  }, [products, query, sort, inStockOnly, compatibleOnly]);

  return (
    <div className="space-y-6 animate-in">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-3xl font-semibold tracking-tight">
            <span className="grid h-9 w-9 place-items-center rounded-xl surface-2 text-brand">
              <CategoryIcon slug={categorySlug} />
            </span>
            Choose a {categoryName}
          </h1>
          <p className="mt-1 text-muted">
            {filtered.length} of {products.length} products
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {categories.map((category) => (
          <Link
            key={category.slug}
            href={`/products/${category.slug}`}
            className={`pill ${category.slug === categorySlug ? "pill-active" : ""}`}
          >
            <CategoryIcon slug={category.slug} className="h-4 w-4" />
            {category.name}
          </Link>
        ))}
      </div>

      <div className="card flex flex-wrap items-center gap-3 p-3">
        <div className="relative min-w-[200px] flex-1">
          <svg
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden
          >
            <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
            <path d="m20 20-3-3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${categoryName.toLowerCase()}…`}
            className="input !pl-10"
          />
        </div>
        <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="select w-auto">
          <option value="name">Sort: Name (A–Z)</option>
          <option value="price-asc">Sort: Price (low → high)</option>
          <option value="price-desc">Sort: Price (high → low)</option>
        </select>
        <label className="pill cursor-pointer select-none">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
            className="accent-[var(--brand)]"
          />
          In stock only
        </label>
        {hasBuild ? (
          <label className="pill cursor-pointer select-none" title="Hide parts that don't fit your current build">
            <input
              type="checkbox"
              checked={compatibleOnly}
              onChange={(e) => setCompatibleOnly(e.target.checked)}
              className="accent-[var(--brand)]"
            />
            Compatible only{incompatibleCount ? ` (${incompatibleCount} hidden)` : ""}
          </label>
        ) : null}
      </div>

      <div className="card overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="surface-2 text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="hidden px-4 py-3 font-medium sm:table-cell">Key specs</th>
              <th className="px-4 py-3 font-medium">Price</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {filtered.map((product) => (
              <tr key={product.id} className="border-t border-line transition-colors hover:bg-panel2">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <ProductImage src={product.imageUrl} alt={product.name} size="sm" />
                    <div className="min-w-0">
                      <Link href={`/product/${product.slug}`} className="font-medium hover:underline">
                        {product.name}
                      </Link>
                      {product.compatible === false ? (
                        <div
                          className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-[color-mix(in_srgb,var(--issue)_14%,transparent)] px-2 py-0.5 text-xs font-medium text-issue"
                          title={product.issues.join(" ")}
                        >
                          <span aria-hidden>⚠</span> Won&apos;t fit
                        </div>
                      ) : product.compatible === true ? (
                        <div className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-[color-mix(in_srgb,var(--ok)_14%,transparent)] px-2 py-0.5 text-xs font-medium text-ok">
                          <span aria-hidden>✓</span> Compatible
                        </div>
                      ) : null}
                    </div>
                  </div>
                </td>
                <td className="hidden px-4 py-3 text-muted sm:table-cell">
                  {product.specText || product.brand}
                </td>
                <td className="px-4 py-3">
                  <div className="font-semibold">
                    {product.priceCents != null ? formatMoney(product.priceCents) : "—"}
                  </div>
                  {product.priceCents != null && !product.inStock ? (
                    <div className="text-xs text-warn">Out of stock at cheapest shop</div>
                  ) : null}
                </td>
                <td className="px-4 py-3 text-right">
                  <form action={addPartToList.bind(null, product.id)}>
                    <button
                      className={`btn btn-sm ${product.compatible === false ? "btn-ghost" : "btn-primary"}`}
                      title={product.compatible === false ? product.issues.join(" ") : undefined}
                    >
                      {product.compatible === false ? "Add anyway" : "Add"}
                    </button>
                  </form>
                </td>
              </tr>
            ))}
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-10 text-center text-muted">
                  No products match your search.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
