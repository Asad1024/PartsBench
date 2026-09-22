export type IcecatHit = {
  title?: string;
  brand?: string;
  mpn?: string;
  imageUrl?: string;
  specs: Record<string, string>;
};

function icecatAuthHeader() {
  const user = process.env.ICECAT_USERNAME;
  const password = process.env.ICECAT_PASSWORD;
  if (!user || !password) return null;
  return `Basic ${Buffer.from(`${user}:${password}`).toString("base64")}`;
}

export function icecatConfigured() {
  return Boolean(process.env.ICECAT_USERNAME && process.env.ICECAT_PASSWORD);
}

export async function fetchIcecatProduct(brand: string, mpn: string): Promise<IcecatHit | null> {
  const auth = icecatAuthHeader();
  const url = new URL("https://live.icecat.biz/api");
  url.searchParams.set("lang", "en");
  url.searchParams.set("brand", brand);
  url.searchParams.set("ProductCode", mpn);
  if (process.env.ICECAT_USERNAME) {
    url.searchParams.set("UserName", process.env.ICECAT_USERNAME);
  }

  const headers: Record<string, string> = { Accept: "application/json" };
  if (auth) headers.Authorization = auth;

  const response = await fetch(url, { headers });
  if (!response.ok) return null;

  const payload = (await response.json()) as {
    data?: {
      GeneralInfo?: { Title?: string; Brand?: string; BrandPartCode?: string };
      Image?: { HighPic?: string; LowPic?: string };
      FeaturesGroups?: { Features?: { Feature?: { Name?: { Value?: string }; PresentationValue?: string } }[] }[];
    };
    msg?: string;
  };

  const data = payload.data;
  if (!data) return null;

  const specs: Record<string, string> = {};
  for (const group of data.FeaturesGroups ?? []) {
    for (const feature of group.Features ?? []) {
      const name = feature.Feature?.Name?.Value;
      const value = feature.Feature?.PresentationValue;
      if (name && value) specs[name] = value;
    }
  }

  return {
    title: data.GeneralInfo?.Title,
    brand: data.GeneralInfo?.Brand,
    mpn: data.GeneralInfo?.BrandPartCode ?? mpn,
    imageUrl: data.Image?.HighPic || data.Image?.LowPic,
    specs,
  };
}