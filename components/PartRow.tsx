import Link from "next/link";
import { formatMoney } from "@/lib/money";
import { removeItem, setItemQty } from "@/app/actions";
import { isSingleInstance } from "@/lib/types";
import { ProductImage } from "./ProductImage";
import { CategoryIcon } from "./CategoryIcon";

type Offer = {
  priceCents: number;
  inStock: boolean;
  url: string;
  shop: { name: string };
};

export type BuilderItem = {
  id: string;
  qty: number;
  product: {
    slug: string;
    name: string;
    brand: string;
    imageUrl: string;
  };
  cheapest?: Offer;
};

export function PartRow({
  categoryName,
  categorySlug,
  items,
}: {
  categoryName: string;
  categorySlug: string;
  items: BuilderItem[];
}) {
  const hasItems = items.length > 0;
  const allowMultiple = !isSingleInstance(categorySlug);

  return (
    <section className="card p-4 transition-shadow hover:shadow-lg">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-semibold text-brandink">
          <span className="grid h-7 w-7 place-items-center rounded-lg surface-2 text-brand">
            <CategoryIcon slug={categorySlug} />
          </span>
          {categoryName}
        </div>
        {hasItems && allowMultiple ? (
          <Link href={`/products/${categorySlug}`} className="link-brand text-sm">
            + Add another
          </Link>
        ) : hasItems ? (
          <Link href={`/products/${categorySlug}`} className="link-brand text-sm">
            Change
          </Link>
        ) : null}
      </div>

      {hasItems ? (
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col gap-4 rounded-lg border border-line surface-2 p-3 md:flex-row md:items-center md:justify-between"
            >
              <div className="flex items-center gap-4">
                <ProductImage src={item.product.imageUrl} alt={item.product.name} size="md" />
                <div>
                  <Link href={`/product/${item.product.slug}`} className="font-medium hover:underline">
                    {item.product.name}
                  </Link>
                  <div className="text-sm text-muted">{item.product.brand}</div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-sm">
                {allowMultiple ? (
                  <div className="flex items-center gap-1">
                    <form action={setItemQty.bind(null, item.id, item.qty - 1)}>
                      <button className="btn btn-ghost btn-sm h-8 w-8 !px-0" aria-label="Decrease quantity">
                        −
                      </button>
                    </form>
                    <span className="w-6 text-center font-semibold tabular-nums">{item.qty}</span>
                    <form action={setItemQty.bind(null, item.id, item.qty + 1)}>
                      <button className="btn btn-ghost btn-sm h-8 w-8 !px-0" aria-label="Increase quantity">
                        +
                      </button>
                    </form>
                  </div>
                ) : null}

                {item.cheapest ? (
                  <>
                    <div>
                      <div className="text-xs text-muted">Price{item.qty > 1 ? ` ×${item.qty}` : ""}</div>
                      <div className="font-semibold text-ok">
                        {formatMoney(item.cheapest.priceCents * item.qty)}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-muted">Where</div>
                      <div>{item.cheapest.shop.name}</div>
                    </div>
                    <span className={`chip ${item.cheapest.inStock ? "" : "text-warn"}`}>
                      {item.cheapest.inStock ? "In stock" : "Out of stock"}
                    </span>
                    <a href={item.cheapest.url} target="_blank" rel="noreferrer" className="btn btn-success">
                      Buy
                    </a>
                  </>
                ) : (
                  <span className="text-muted">No offers</span>
                )}

                <form action={removeItem.bind(null, item.id)}>
                  <button className="btn btn-danger btn-sm" aria-label="Remove item">
                    Remove
                  </button>
                </form>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <Link href={`/products/${categorySlug}`} className="btn btn-primary">
          + Choose a {categoryName}
        </Link>
      )}
    </section>
  );
}
