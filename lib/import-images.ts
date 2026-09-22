import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { prisma } from "./prisma";
import { productCardSvg } from "./product-card";
import { fetchIcecatProduct, icecatConfigured } from "./icecat";
import { parseSpec } from "./types";

const UA = "PartsBench/1.0 (PC builder demo; local import)";

function specLine(raw: string) {
  const spec = parseSpec(raw);
  return [spec.socket, spec.memoryType, spec.capacity, spec.tdp ? `${spec.tdp}W` : spec.wattage ? `${spec.wattage}W` : null]
    .filter(Boolean)
    .join(" · ");
}

async function downloadBinary(url: string) {
  const response = await fetch(url, { headers: { "User-Agent": UA } });
  if (!response.ok) return null;
  const type = response.headers.get("content-type") ?? "";
  if (!type.includes("image") && !url.match(/\.(jpg|jpeg|png|webp|svg)(\?|$)/i)) return null;
  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.length < 800) return null;
  return { buffer, type };
}

function extensionFor(type: string, url: string) {
  if (type.includes("png") || url.includes(".png")) return "png";
  if (type.includes("webp") || url.includes(".webp")) return "webp";
  if (type.includes("svg")) return "svg";
  return "jpg";
}

async function wikimediaImage(query: string) {
  const search = new URL("https://commons.wikimedia.org/w/api.php");
  search.searchParams.set("action", "query");
  search.searchParams.set("list", "search");
  search.searchParams.set("srsearch", `${query} box OR product`);
  search.searchParams.set("srnamespace", "6");
  search.searchParams.set("srlimit", "8");
  search.searchParams.set("format", "json");

  const found = await fetch(search, { headers: { "User-Agent": UA } });
  if (!found.ok) return null;
  const data = (await found.json()) as {
    query?: { search?: { title: string }[] };
  };
  const title = data.query?.search?.find(
    (item) => !/video|screenshot|logo|icon/i.test(item.title),
  )?.title;
  if (!title) return null;

  const info = new URL("https://commons.wikimedia.org/w/api.php");
  info.searchParams.set("action", "query");
  info.searchParams.set("titles", title);
  info.searchParams.set("prop", "imageinfo");
  info.searchParams.set("iiprop", "url");
  info.searchParams.set("iiurlwidth", "640");
  info.searchParams.set("format", "json");

  const details = await fetch(info, { headers: { "User-Agent": UA } });
  if (!details.ok) return null;
  const pages = (await details.json()) as {
    query?: { pages?: Record<string, { imageinfo?: { thumburl?: string; url?: string }[] }> };
  };
  const image = Object.values(pages.query?.pages ?? {})[0]?.imageinfo?.[0];
  return image?.thumburl || image?.url || null;
}

export async function importProductImages(options?: { skipRemote?: boolean }) {
  const outDir = path.join(process.cwd(), "public", "products");
  await mkdir(outDir, { recursive: true });

  const products = await prisma.product.findMany();
  const summary = { cards: 0, wiki: 0, icecat: 0, remoteErrors: 0 };
  const skipRemote = options?.skipRemote ?? process.env.SKIP_REMOTE === "1";

  for (const product of products) {
    const cardSvg = productCardSvg({
      name: product.name,
      brand: product.brand,
      categoryId: product.categoryId,
      specLine: specLine(product.spec),
    });
    const cardName = `${product.id}.svg`;
    await writeFile(path.join(outDir, cardName), cardSvg, "utf8");
    await prisma.product.update({
      where: { id: product.id },
      data: { imageUrl: `/products/${cardName}` },
    });
    summary.cards += 1;

    if (skipRemote) continue;

    // Remote lookups may fail (offline, blocked host, rate limits). Never let a
    // network error abort the whole import — the placeholder card is already saved.
    try {
      let remote: string | null = null;

      if (icecatConfigured() && product.mpn) {
        const hit = await fetchIcecatProduct(product.brand, product.mpn);
        remote = hit?.imageUrl ?? null;
        if (remote) summary.icecat += 1;
      }

      if (!remote) {
        remote = await wikimediaImage(`${product.brand} ${product.name}`);
        if (remote) summary.wiki += 1;
      }

      if (remote) {
        const file = await downloadBinary(remote);
        if (file) {
          const ext = extensionFor(file.type, remote);
          const filename = `${product.id}.${ext}`;
          await writeFile(path.join(outDir, filename), file.buffer);
          await prisma.product.update({
            where: { id: product.id },
            data: { imageUrl: `/products/${filename}` },
          });
          await new Promise((resolve) => setTimeout(resolve, 150));
        }
      }
    } catch {
      summary.remoteErrors += 1;
    }
  }

  return summary;
}