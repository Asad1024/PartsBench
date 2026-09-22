export type CategorySlug =
  | "cpu"
  | "cooler"
  | "motherboard"
  | "memory"
  | "storage"
  | "gpu"
  | "case"
  | "psu"
  // Peripherals & extras
  | "monitor"
  | "os"
  | "fans"
  | "keyboard"
  | "mouse"
  | "headset"
  | "speakers"
  | "webcam";

export type ProductSpec = {
  socket?: string;
  tdp?: number;
  memoryType?: string;
  formFactor?: string;
  supportedFormFactors?: string[];
  lengthMm?: number;
  maxGpuLengthMm?: number;
  wattage?: number;
  cores?: number;
  threads?: number;
  boostGhz?: number;
  capacity?: string;
  speed?: string;
  chips?: string;
  efficiency?: string;
  type?: string;
  // Motherboard fields
  memorySlots?: number;
  maxMemoryGb?: number;
  m2Slots?: number;
  sataPorts?: number;
  // Memory fields
  modules?: number;
  capacityGb?: number;
  // Cooler fields
  sockets?: string[];
  coolerWatts?: number;
  radiatorMm?: number;
  // Case fields
  maxRadiatorMm?: number;
  // PSU fields
  pcie8pin?: number;
  // GPU fields
  pcie8pinRequired?: number;
  // Peripheral / extra display fields
  size?: string;
  resolution?: string;
  refreshHz?: number;
  panel?: string;
  connection?: string;
  edition?: string;
  dpi?: number;
  switchType?: string;
  layout?: string;
  // Enrichment fields (free sources / dummy fallback)
  summary?: string;
  rating?: number;
  warranty?: string;
  shipping?: string;
  releaseYear?: number;
  source?: string;
};

// Keys that are rendered separately (not in the generic spec grid).
export const ENRICHMENT_KEYS: (keyof ProductSpec)[] = [
  "summary",
  "rating",
  "warranty",
  "shipping",
  "source",
];

// Categories that only make sense once per build (no quantity / no duplicates).
export const SINGLE_INSTANCE_CATEGORIES = new Set<CategorySlug>([
  "cpu",
  "motherboard",
  "cooler",
  "case",
  "psu",
  "os",
]);

export function isSingleInstance(categorySlug: string) {
  return SINGLE_INSTANCE_CATEGORIES.has(categorySlug as CategorySlug);
}

// Core build components — drive the /8 progress and the auto-complete flow.
export const BUILDER_CATEGORIES: { slug: CategorySlug; name: string }[] = [
  { slug: "cpu", name: "CPU" },
  { slug: "cooler", name: "CPU Cooler" },
  { slug: "motherboard", name: "Motherboard" },
  { slug: "memory", name: "Memory" },
  { slug: "storage", name: "Storage" },
  { slug: "gpu", name: "Video Card" },
  { slug: "case", name: "Case" },
  { slug: "psu", name: "Power Supply" },
];

// Optional peripherals & extras — browsable and addable, but not required for a build.
export const PERIPHERAL_CATEGORIES: { slug: CategorySlug; name: string }[] = [
  { slug: "os", name: "Operating System" },
  { slug: "monitor", name: "Monitor" },
  { slug: "fans", name: "Case Fans" },
  { slug: "keyboard", name: "Keyboard" },
  { slug: "mouse", name: "Mouse" },
  { slug: "headset", name: "Headset" },
  { slug: "speakers", name: "Speakers" },
  { slug: "webcam", name: "Webcam" },
];

export const ALL_CATEGORIES = [...BUILDER_CATEGORIES, ...PERIPHERAL_CATEGORIES];

export function parseSpec(raw: string): ProductSpec {
  try {
    return JSON.parse(raw) as ProductSpec;
  } catch {
    return {};
  }
}