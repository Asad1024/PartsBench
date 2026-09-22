export type OfferRow = {
  shop: string;
  slug?: string;
  mpn?: string;
  price: number;
  inStock: boolean;
  url?: string;
};

function splitCsvLine(line: string) {
  const cells: string[] = [];
  let current = "";
  let quoted = false;
  for (const char of line) {
    if (char === '"') {
      quoted = !quoted;
      continue;
    }
    if (char === "," && !quoted) {
      cells.push(current.trim());
      current = "";
      continue;
    }
    current += char;
  }
  cells.push(current.trim());
  return cells;
}

export function parseOfferCsv(text: string): OfferRow[] {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#"));
  if (lines.length < 2) return [];

  const headers = splitCsvLine(lines[0]).map((header) => header.toLowerCase());
  return lines.slice(1).map((line) => {
    const cells = splitCsvLine(line);
    const row = Object.fromEntries(headers.map((header, index) => [header, cells[index] ?? ""]));
    return {
      shop: row.shop || row.merchant,
      slug: row.slug || undefined,
      mpn: row.mpn || row.sku || undefined,
      price: Number(row.price || row.pkr || 0),
      inStock: !/^(0|false|no|out)$/i.test(row.instock || row.stock || "true"),
      url: row.url || undefined,
    };
  });
}