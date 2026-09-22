const CATEGORY_COLORS: Record<string, { bg: string; ink: string; accent: string }> = {
  cpu: { bg: "#DBEAFE", ink: "#1E3A8A", accent: "#2563EB" },
  cooler: { bg: "#E0E7FF", ink: "#312E81", accent: "#4F46E5" },
  motherboard: { bg: "#F3E8FF", ink: "#581C87", accent: "#7C3AED" },
  memory: { bg: "#CCFBF1", ink: "#134E4A", accent: "#0D9488" },
  storage: { bg: "#FEE2E2", ink: "#7F1D1D", accent: "#DC2626" },
  gpu: { bg: "#DCFCE7", ink: "#14532D", accent: "#16A34A" },
  case: { bg: "#E2E8F0", ink: "#0F172A", accent: "#334155" },
  psu: { bg: "#FEF3C7", ink: "#78350F", accent: "#D97706" },
  os: { bg: "#DBEAFE", ink: "#1E3A8A", accent: "#2563EB" },
  monitor: { bg: "#CFFAFE", ink: "#155E75", accent: "#0891B2" },
  fans: { bg: "#ECFCCB", ink: "#3F6212", accent: "#65A30D" },
  keyboard: { bg: "#FCE7F3", ink: "#831843", accent: "#DB2777" },
  mouse: { bg: "#FAE8FF", ink: "#701A75", accent: "#C026D3" },
  headset: { bg: "#EDE9FE", ink: "#4C1D95", accent: "#7C3AED" },
  speakers: { bg: "#FFE4E6", ink: "#881337", accent: "#E11D48" },
  webcam: { bg: "#FEF9C3", ink: "#713F12", accent: "#CA8A04" },
};

function escapeXml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function wrapName(name: string, size = 22) {
  const words = name.split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length > size && current) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 4);
}

export function productCardSvg(input: {
  name: string;
  brand: string;
  categoryId: string;
  specLine?: string;
}) {
  const colors = CATEGORY_COLORS[input.categoryId] ?? CATEGORY_COLORS.case;
  const lines = wrapName(input.name);
  const startY = 118 - (lines.length - 1) * 14;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360" viewBox="0 0 480 360">
  <rect width="480" height="360" rx="28" fill="${colors.bg}"/>
  <rect x="28" y="28" width="424" height="304" rx="20" fill="#ffffff" opacity="0.72"/>
  <rect x="44" y="44" width="120" height="36" rx="18" fill="${colors.accent}"/>
  <text x="104" y="68" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="14" font-weight="700" fill="#ffffff">${escapeXml(input.categoryId.toUpperCase())}</text>
  <text x="44" y="108" font-family="Segoe UI, Arial, sans-serif" font-size="18" font-weight="700" fill="${colors.accent}">${escapeXml(input.brand)}</text>
  ${lines
    .map(
      (line, index) =>
        `<text x="44" y="${startY + 28 + index * 28}" font-family="Segoe UI, Arial, sans-serif" font-size="24" font-weight="700" fill="${colors.ink}">${escapeXml(line)}</text>`,
    )
    .join("\n  ")}
  ${
    input.specLine
      ? `<text x="44" y="308" font-family="Segoe UI, Arial, sans-serif" font-size="16" fill="${colors.ink}">${escapeXml(input.specLine)}</text>`
      : ""
  }
</svg>`;
}