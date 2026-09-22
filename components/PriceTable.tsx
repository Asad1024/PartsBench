import { formatMoney } from "@/lib/money";

type Offer = {
  id: string;
  priceCents: number;
  inStock: boolean;
  url: string;
  shop: { name: string };
};

export function PriceTable({ offers, bestId }: { offers: Offer[]; bestId?: string }) {
  return (
    <div className="card overflow-hidden">
      <table className="w-full text-left text-sm">
        <thead className="surface-2 text-muted">
          <tr>
            <th className="px-4 py-3 font-medium">Merchant</th>
            <th className="px-4 py-3 font-medium">Availability</th>
            <th className="px-4 py-3 font-medium">Price</th>
            <th className="px-4 py-3" />
          </tr>
        </thead>
        <tbody>
          {offers.map((offer) => {
            const best = offer.id === bestId;
            return (
              <tr key={offer.id} className="border-t border-line">
                <td className="px-4 py-3 font-medium">
                  <span className="flex items-center gap-2">
                    {offer.shop.name}
                    {best ? <span className="chip !text-ok">Best price</span> : null}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className={`chip ${offer.inStock ? "" : "!text-warn"}`}>
                    {offer.inStock ? "In stock" : "Out of stock"}
                  </span>
                </td>
                <td className={`px-4 py-3 font-semibold ${best ? "text-ok" : ""}`}>
                  {formatMoney(offer.priceCents)}
                </td>
                <td className="px-4 py-3 text-right">
                  <a href={offer.url} target="_blank" rel="noreferrer" className="btn btn-success btn-sm">
                    Buy
                  </a>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
