import Link from "next/link";
import { ProductImage } from "@/components/ProductImage";
import { notFound } from "next/navigation";
import { getProductBySlug, cheapestOffer } from "@/lib/queries";
import { parseSpec, ENRICHMENT_KEYS } from "@/lib/types";
import { formatMoney } from "@/lib/money";
import { PriceTable } from "@/components/PriceTable";
import { addPartToList } from "@/app/actions";

export const dynamic = "force-dynamic";

const SPEC_LABELS: Record<string, string> = {
  socket: "Socket",
  tdp: "TDP (W)",
  memoryType: "Memory type",
  formFactor: "Form factor",
  supportedFormFactors: "Supported form factors",
  lengthMm: "Length (mm)",
  maxGpuLengthMm: "Max GPU length (mm)",
  wattage: "Wattage (W)",
  cores: "Cores",
  threads: "Threads",
  boostGhz: "Boost clock (GHz)",
  capacity: "Capacity",
  speed: "Speed",
  chips: "Chipset",
  efficiency: "Efficiency",
  type: "Type",
  memorySlots: "Memory slots",
  maxMemoryGb: "Max memory (GB)",
  m2Slots: "M.2 slots",
  sataPorts: "SATA ports",
  modules: "Modules",
  capacityGb: "Capacity (GB)",
  sockets: "Supported sockets",
  coolerWatts: "Cooling capacity (W)",
  radiatorMm: "Radiator size (mm)",
  maxRadiatorMm: "Max radiator (mm)",
  pcie8pin: "PCIe power connectors",
  pcie8pinRequired: "PCIe power required",
  size: "Size",
  resolution: "Resolution",
  refreshHz: "Refresh rate (Hz)",
  panel: "Panel",
  connection: "Connection",
  edition: "Edition",
  dpi: "DPI",
  switchType: "Switch type",
  layout: "Layout",
};

function specLabel(key: string): string {
  if (SPEC_LABELS[key]) return SPEC_LABELS[key];
  const spaced = key.replace(/([a-z0-9])([A-Z])/g, "$1 $2");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const spec = parseSpec(product.spec);
  const best = cheapestOffer(product.offers);
  const specEntries = Object.entries(spec).filter(
    ([key]) => !ENRICHMENT_KEYS.includes(key as keyof typeof spec),
  );
  const ratingStars = spec.rating != null ? Math.round(spec.rating) : 0;

  return (
    <div className="space-y-6 animate-in">
      <Link href={`/products/${product.category.slug}`} className="link-brand text-sm">
        ← Back to {product.category.name}
      </Link>

      <div className="grid gap-6 md:grid-cols-[260px_1fr]">
        <div className="card grid place-items-center p-6">
          <ProductImage src={product.imageUrl} alt={product.name} size="lg" className="mx-auto" />
        </div>
        <div className="card p-6">
          <span className="chip">{product.category.name}</span>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">{product.name}</h1>
          <p className="mt-1 text-muted">
            {product.brand}
            {product.mpn ? ` · ${product.mpn}` : ""}
          </p>
          {spec.summary ? <p className="mt-2 text-sm text-muted">{spec.summary}</p> : null}
          {spec.rating != null ? (
            <div className="mt-2 flex items-center gap-1 text-sm">
              <span aria-hidden className="text-warn">
                {"★".repeat(ratingStars)}
                <span className="text-muted">{"★".repeat(Math.max(0, 5 - ratingStars))}</span>
              </span>
              <span className="text-muted">{spec.rating.toFixed(1)} / 5</span>
            </div>
          ) : null}
          <div className="mt-3 flex flex-wrap gap-2">
            {spec.warranty ? <span className="chip">🛡 {spec.warranty}</span> : null}
            {spec.shipping ? <span className="chip">🚚 {spec.shipping}</span> : null}
          </div>
          {best ? (
            <div className="mt-4 flex items-end gap-2">
              <span className="text-3xl font-semibold text-ok">{formatMoney(best.priceCents)}</span>
              <span className="pb-1 text-sm text-muted">from {best.shop.name}</span>
            </div>
          ) : null}
          <form action={addPartToList.bind(null, product.id)} className="mt-5">
            <button className="btn btn-primary">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
              Add to part list
            </button>
          </form>
        </div>
      </div>

      <section>
        <h2 className="mb-3 text-xl font-semibold">Prices</h2>
        <PriceTable offers={product.offers} bestId={best?.id} />
      </section>

      <section className="card p-5">
        <h2 className="mb-3 text-xl font-semibold">Specifications</h2>
        <dl className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
          {specEntries.map(([key, value]) => (
            <div key={key} className="flex items-center justify-between border-b border-line py-2">
              <dt className="text-xs uppercase tracking-wide text-muted">{specLabel(key)}</dt>
              <dd className="font-medium">{Array.isArray(value) ? value.join(", ") : String(value)}</dd>
            </div>
          ))}
        </dl>
        {spec.source ? (
          <p className="mt-3 text-xs text-muted">Data source: {spec.source}</p>
        ) : null}
      </section>
    </div>
  );
}
