import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { PrismaClient } from "@prisma/client";
import { productCardSvg } from "../lib/product-card";

const prisma = new PrismaClient();

type Spec = Record<string, unknown>;

type SeedProduct = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  mpn?: string;
  categoryId: string;
  spec: Spec;
  prices: [number, number, number];
};

// Demo prices in the source data are expressed in PKR minor units (paisa).
// The storefront is global/USD, so convert at seed time. Adjust if you re-price.
const USD_RATE = 300; // approx PKR per USD, used only to derive demo USD prices

const shops = [
  { id: "demotech", slug: "demotech", name: "DemoTech" },
  { id: "bytehub", slug: "bytehub", name: "ByteHub" },
  { id: "pakrigs", slug: "pakrigs", name: "PrimeRigs" },
];

const categories = [
  { id: "cpu", slug: "cpu", name: "CPU", sortOrder: 1 },
  { id: "cooler", slug: "cooler", name: "CPU Cooler", sortOrder: 2 },
  { id: "motherboard", slug: "motherboard", name: "Motherboard", sortOrder: 3 },
  { id: "memory", slug: "memory", name: "Memory", sortOrder: 4 },
  { id: "storage", slug: "storage", name: "Storage", sortOrder: 5 },
  { id: "gpu", slug: "gpu", name: "Video Card", sortOrder: 6 },
  { id: "case", slug: "case", name: "Case", sortOrder: 7 },
  { id: "psu", slug: "psu", name: "Power Supply", sortOrder: 8 },
  { id: "os", slug: "os", name: "Operating System", sortOrder: 9 },
  { id: "monitor", slug: "monitor", name: "Monitor", sortOrder: 10 },
  { id: "fans", slug: "fans", name: "Case Fans", sortOrder: 11 },
  { id: "keyboard", slug: "keyboard", name: "Keyboard", sortOrder: 12 },
  { id: "mouse", slug: "mouse", name: "Mouse", sortOrder: 13 },
  { id: "headset", slug: "headset", name: "Headset", sortOrder: 14 },
  { id: "speakers", slug: "speakers", name: "Speakers", sortOrder: 15 },
  { id: "webcam", slug: "webcam", name: "Webcam", sortOrder: 16 },
];

function p(
  id: string,
  name: string,
  brand: string,
  categoryId: string,
  spec: Spec,
  prices: [number, number, number],
  mpn?: string,
): SeedProduct {
  return {
    id,
    slug: id,
    name,
    brand,
    mpn,
    categoryId,
    spec,
    prices,
  };
}

const products: SeedProduct[] = [
  // CPUs
  p("amd-ryzen-7-9800x3d", "AMD Ryzen 7 9800X3D", "AMD", "cpu", { socket: "AM5", cores: 8, threads: 16, boostGhz: 5.2, tdp: 120 }, [22900000, 23400000, 24100000], "100-1000001084WOF"),
  p("amd-ryzen-7-7800x3d", "AMD Ryzen 7 7800X3D", "AMD", "cpu", { socket: "AM5", cores: 8, threads: 16, boostGhz: 5.0, tdp: 120 }, [19800000, 20400000, 20900000], "100-100000910WOF"),
  p("amd-ryzen-5-9600x", "AMD Ryzen 5 9600X", "AMD", "cpu", { socket: "AM5", cores: 6, threads: 12, boostGhz: 5.4, tdp: 65 }, [11900000, 12300000, 12600000], "100-100001405BOX"),
  p("amd-ryzen-5-7600x", "AMD Ryzen 5 7600X", "AMD", "cpu", { socket: "AM5", cores: 6, threads: 12, boostGhz: 5.3, tdp: 105 }, [10900000, 11200000, 11600000], "100-100000593WOF"),
  p("amd-ryzen-7-7700x", "AMD Ryzen 7 7700X", "AMD", "cpu", { socket: "AM5", cores: 8, threads: 16, boostGhz: 5.4, tdp: 105 }, [14900000, 15400000, 15900000], "100-100000591WOF"),
  p("amd-ryzen-9-9950x3d", "AMD Ryzen 9 9950X3D", "AMD", "cpu", { socket: "AM5", cores: 16, threads: 32, boostGhz: 5.7, tdp: 170 }, [34900000, 35800000, 36500000], "100-100001405WOF"),
  p("amd-ryzen-5-5600", "AMD Ryzen 5 5600", "AMD", "cpu", { socket: "AM4", cores: 6, threads: 12, boostGhz: 4.4, tdp: 65 }, [3900000, 4100000, 4300000], "100-100000927BOX"),
  p("amd-ryzen-5-5500", "AMD Ryzen 5 5500", "AMD", "cpu", { socket: "AM4", cores: 6, threads: 12, boostGhz: 4.2, tdp: 65 }, [2900000, 3100000, 3300000], "100-100000457BOX"),
  p("amd-ryzen-7-5700x", "AMD Ryzen 7 5700X", "AMD", "cpu", { socket: "AM4", cores: 8, threads: 16, boostGhz: 4.6, tdp: 65 }, [5400000, 5600000, 5900000], "100-100000926BOX"),
  p("intel-core-ultra-7-265k", "Intel Core Ultra 7 265K", "Intel", "cpu", { socket: "LGA1851", cores: 20, threads: 20, boostGhz: 5.5, tdp: 125 }, [18900000, 19400000, 19900000], "BX80768265K"),
  p("intel-core-ultra-5-245k", "Intel Core Ultra 5 245K", "Intel", "cpu", { socket: "LGA1851", cores: 14, threads: 14, boostGhz: 5.2, tdp: 125 }, [14900000, 15300000, 15800000], "BX80768245K"),
  p("intel-core-i7-14700k", "Intel Core i7-14700K", "Intel", "cpu", { socket: "LGA1700", cores: 20, threads: 28, boostGhz: 5.6, tdp: 125 }, [16900000, 17400000, 17900000], "BX8071514700K"),
  p("intel-core-i5-14600k", "Intel Core i5-14600K", "Intel", "cpu", { socket: "LGA1700", cores: 14, threads: 20, boostGhz: 5.3, tdp: 125 }, [12900000, 13300000, 13800000], "BX8071514600K"),
  p("intel-core-i5-12400f", "Intel Core i5-12400F", "Intel", "cpu", { socket: "LGA1700", cores: 6, threads: 12, boostGhz: 4.4, tdp: 65 }, [4900000, 5200000, 5400000], "BX8071512400F"),
  p("intel-core-i3-12100f", "Intel Core i3-12100F", "Intel", "cpu", { socket: "LGA1700", cores: 4, threads: 8, boostGhz: 4.3, tdp: 58 }, [2800000, 3000000, 3200000], "BX8071512100F"),

  // Coolers
  p("thermalright-peerless-assassin", "Thermalright Peerless Assassin 120 SE", "Thermalright", "cooler", { type: "Air", sockets: ["AM4", "AM5", "LGA1700", "LGA1851"], coolerWatts: 220 }, [1100000, 1250000, 1350000]),
  p("thermalright-assassin-x", "Thermalright Assassin X 120 Refined SE", "Thermalright", "cooler", { type: "Air", sockets: ["AM4", "AM5", "LGA1700"], coolerWatts: 180 }, [700000, 800000, 900000]),
  p("noctua-nh-d15", "Noctua NH-D15 chromax.black", "Noctua", "cooler", { type: "Air", sockets: ["AM4", "AM5", "LGA1700", "LGA1851"], coolerWatts: 250 }, [3200000, 3350000, 3500000]),
  p("noctua-nh-u12s", "Noctua NH-U12S chromax.black", "Noctua", "cooler", { type: "Air", sockets: ["AM4", "AM5", "LGA1700", "LGA1851"], coolerWatts: 180 }, [2200000, 2300000, 2450000]),
  p("deepcool-ak620", "DeepCool AK620 Digital", "DeepCool", "cooler", { type: "Air", sockets: ["AM4", "AM5", "LGA1700", "LGA1851"], coolerWatts: 260 }, [1800000, 1900000, 2050000]),
  p("cooler-master-hyper-212", "Cooler Master Hyper 212 Black", "Cooler Master", "cooler", { type: "Air", sockets: ["AM4", "AM5", "LGA1700"], coolerWatts: 150 }, [950000, 1050000, 1150000]),
  p("arctic-liquid-freezer-iii-360", "ARCTIC Liquid Freezer III 360", "ARCTIC", "cooler", { type: "AIO 360mm", sockets: ["AM4", "AM5", "LGA1700", "LGA1851"], coolerWatts: 300, radiatorMm: 360 }, [3900000, 4100000, 4300000]),
  p("nzxt-kraken-360", "NZXT Kraken 360 RGB", "NZXT", "cooler", { type: "AIO 360mm", sockets: ["AM4", "AM5", "LGA1700", "LGA1851"], coolerWatts: 300, radiatorMm: 360 }, [5200000, 5450000, 5700000]),
  p("corsair-h150i", "Corsair iCUE H150i ELITE LCD", "Corsair", "cooler", { type: "AIO 360mm", sockets: ["AM4", "AM5", "LGA1700", "LGA1851"], coolerWatts: 300, radiatorMm: 360 }, [6900000, 7200000, 7500000]),
  p("id-cooling-se-224", "ID-COOLING SE-224-XTS", "ID-COOLING", "cooler", { type: "Air", sockets: ["AM4", "AM5", "LGA1700"], coolerWatts: 180 }, [650000, 750000, 850000]),

  // Motherboards
  p("msi-b850-tomahawk", "MSI MAG B850 Tomahawk WiFi", "MSI", "motherboard", { socket: "AM5", memoryType: "DDR5", formFactor: "ATX", memorySlots: 4, maxMemoryGb: 256, m2Slots: 3, sataPorts: 4 }, [7900000, 8200000, 8500000]),
  p("gigabyte-b650-eagle", "Gigabyte B650 Eagle AX", "Gigabyte", "motherboard", { socket: "AM5", memoryType: "DDR5", formFactor: "ATX", memorySlots: 4, maxMemoryGb: 192, m2Slots: 2, sataPorts: 4 }, [5200000, 5450000, 5700000]),
  p("asus-tuf-b650-plus", "ASUS TUF Gaming B650-PLUS WIFI", "ASUS", "motherboard", { socket: "AM5", memoryType: "DDR5", formFactor: "ATX", memorySlots: 4, maxMemoryGb: 192, m2Slots: 3, sataPorts: 4 }, [6100000, 6400000, 6700000]),
  p("asrock-b650m-pro-rs", "ASRock B650M Pro RS WiFi", "ASRock", "motherboard", { socket: "AM5", memoryType: "DDR5", formFactor: "Micro-ATX", memorySlots: 4, maxMemoryGb: 128, m2Slots: 2, sataPorts: 4 }, [4800000, 5000000, 5300000]),
  p("msi-x870-tomahawk", "MSI MAG X870 Tomahawk WiFi", "MSI", "motherboard", { socket: "AM5", memoryType: "DDR5", formFactor: "ATX", memorySlots: 4, maxMemoryGb: 256, m2Slots: 3, sataPorts: 4 }, [9900000, 10300000, 10700000]),
  p("gigabyte-b550m-ds3h", "Gigabyte B550M DS3H", "Gigabyte", "motherboard", { socket: "AM4", memoryType: "DDR4", formFactor: "Micro-ATX", memorySlots: 4, maxMemoryGb: 128, m2Slots: 2, sataPorts: 4 }, [2600000, 2750000, 2900000]),
  p("msi-b550-tomahawk", "MSI MAG B550 Tomahawk", "MSI", "motherboard", { socket: "AM4", memoryType: "DDR4", formFactor: "ATX", memorySlots: 4, maxMemoryGb: 128, m2Slots: 2, sataPorts: 6 }, [3900000, 4100000, 4300000]),
  p("asus-prime-b550m-k", "ASUS Prime B550M-K", "ASUS", "motherboard", { socket: "AM4", memoryType: "DDR4", formFactor: "Micro-ATX", memorySlots: 4, maxMemoryGb: 128, m2Slots: 1, sataPorts: 4 }, [2400000, 2550000, 2700000]),
  p("msi-z790-tomahawk", "MSI MAG Z790 Tomahawk WiFi", "MSI", "motherboard", { socket: "LGA1700", memoryType: "DDR5", formFactor: "ATX", memorySlots: 4, maxMemoryGb: 192, m2Slots: 4, sataPorts: 6 }, [8900000, 9300000, 9700000]),
  p("gigabyte-b760m-ds3h", "Gigabyte B760M DS3H AX", "Gigabyte", "motherboard", { socket: "LGA1700", memoryType: "DDR5", formFactor: "Micro-ATX", memorySlots: 4, maxMemoryGb: 192, m2Slots: 2, sataPorts: 4 }, [4200000, 4450000, 4700000]),
  p("asrock-b760m-pro-rs", "ASRock B760M Pro RS", "ASRock", "motherboard", { socket: "LGA1700", memoryType: "DDR4", formFactor: "Micro-ATX", memorySlots: 4, maxMemoryGb: 128, m2Slots: 2, sataPorts: 4 }, [3600000, 3800000, 4000000]),
  p("asus-prime-z890-p", "ASUS Prime Z890-P WIFI", "ASUS", "motherboard", { socket: "LGA1851", memoryType: "DDR5", formFactor: "ATX", memorySlots: 4, maxMemoryGb: 256, m2Slots: 4, sataPorts: 4 }, [9900000, 10400000, 10900000]),
  p("msi-b860-tomahawk", "MSI MAG B860 Tomahawk WiFi", "MSI", "motherboard", { socket: "LGA1851", memoryType: "DDR5", formFactor: "ATX", memorySlots: 4, maxMemoryGb: 256, m2Slots: 3, sataPorts: 4 }, [8600000, 9000000, 9400000]),
  p("gigabyte-b860m-eagle", "Gigabyte B860M Eagle WIFI6E", "Gigabyte", "motherboard", { socket: "LGA1851", memoryType: "DDR5", formFactor: "Micro-ATX", memorySlots: 4, maxMemoryGb: 192, m2Slots: 2, sataPorts: 4 }, [6900000, 7200000, 7500000]),
  p("asrock-a620m-hdv", "ASRock A620M-HDV/M.2", "ASRock", "motherboard", { socket: "AM5", memoryType: "DDR5", formFactor: "Micro-ATX", memorySlots: 2, maxMemoryGb: 96, m2Slots: 1, sataPorts: 4 }, [3200000, 3400000, 3600000]),

  // Memory
  p("gskill-32-6000-cl30", "G.Skill Flare X5 32GB (2x16) DDR5-6000 CL30", "G.Skill", "memory", { memoryType: "DDR5", capacity: "32GB", speed: "6000 CL30", modules: 2, capacityGb: 32 }, [3900000, 4100000, 4300000]),
  p("gskill-32-6000-cl36", "G.Skill Ripjaws S5 32GB (2x16) DDR5-6000 CL36", "G.Skill", "memory", { memoryType: "DDR5", capacity: "32GB", speed: "6000 CL36", modules: 2, capacityGb: 32 }, [3400000, 3600000, 3800000]),
  p("corsair-32-6000", "Corsair Vengeance 32GB (2x16) DDR5-6000", "Corsair", "memory", { memoryType: "DDR5", capacity: "32GB", speed: "6000", modules: 2, capacityGb: 32 }, [3700000, 3900000, 4100000]),
  p("kingston-32-5600", "Kingston Fury Beast 32GB (2x16) DDR5-5600", "Kingston", "memory", { memoryType: "DDR5", capacity: "32GB", speed: "5600", modules: 2, capacityGb: 32 }, [3100000, 3300000, 3500000]),
  p("teamgroup-32-6000", "Teamgroup T-Create 32GB (2x16) DDR5-6000", "Teamgroup", "memory", { memoryType: "DDR5", capacity: "32GB", speed: "6000", modules: 2, capacityGb: 32 }, [3000000, 3200000, 3400000]),
  p("gskill-64-6000", "G.Skill Flare X5 64GB (2x32) DDR5-6000 CL30", "G.Skill", "memory", { memoryType: "DDR5", capacity: "64GB", speed: "6000 CL30", modules: 2, capacityGb: 64 }, [7900000, 8300000, 8700000]),
  p("corsair-16-3200", "Corsair Vengeance LPX 16GB (2x8) DDR4-3200", "Corsair", "memory", { memoryType: "DDR4", capacity: "16GB", speed: "3200", modules: 2, capacityGb: 16 }, [1400000, 1550000, 1650000]),
  p("gskill-32-3600", "G.Skill Ripjaws V 32GB (2x16) DDR4-3600", "G.Skill", "memory", { memoryType: "DDR4", capacity: "32GB", speed: "3600", modules: 2, capacityGb: 32 }, [2200000, 2350000, 2500000]),
  p("kingston-16-3200", "Kingston Fury Beast 16GB (2x8) DDR4-3200", "Kingston", "memory", { memoryType: "DDR4", capacity: "16GB", speed: "3200", modules: 2, capacityGb: 16 }, [1300000, 1450000, 1550000]),
  p("teamgroup-32-3600", "Teamgroup T-Force Vulcan 32GB (2x16) DDR4-3600", "Teamgroup", "memory", { memoryType: "DDR4", capacity: "32GB", speed: "3600", modules: 2, capacityGb: 32 }, [2000000, 2150000, 2300000]),
  p("corsair-48-6400", "Corsair Vengeance 48GB (2x24) DDR5-6400", "Corsair", "memory", { memoryType: "DDR5", capacity: "48GB", speed: "6400", modules: 2, capacityGb: 48 }, [6200000, 6500000, 6800000]),
  p("gskill-16-6000", "G.Skill Flare X5 16GB (2x8) DDR5-6000 CL32", "G.Skill", "memory", { memoryType: "DDR5", capacity: "16GB", speed: "6000 CL32", modules: 2, capacityGb: 16 }, [2400000, 2550000, 2700000]),

  // Storage
  p("wd-sn850x-1tb", "WD Black SN850X 1TB", "Western Digital", "storage", { type: "NVMe", capacity: "1TB" }, [3900000, 4100000, 4300000]),
  p("wd-sn850x-2tb", "WD Black SN850X 2TB", "Western Digital", "storage", { type: "NVMe", capacity: "2TB" }, [6900000, 7200000, 7500000]),
  p("samsung-990-pro-1tb", "Samsung 990 PRO 1TB", "Samsung", "storage", { type: "NVMe", capacity: "1TB" }, [4500000, 4700000, 4950000]),
  p("samsung-990-pro-2tb", "Samsung 990 PRO 2TB", "Samsung", "storage", { type: "NVMe", capacity: "2TB" }, [7900000, 8200000, 8600000]),
  p("crucial-t500-1tb", "Crucial T500 1TB", "Crucial", "storage", { type: "NVMe", capacity: "1TB" }, [3200000, 3400000, 3600000]),
  p("crucial-p3-plus-1tb", "Crucial P3 Plus 1TB", "Crucial", "storage", { type: "NVMe", capacity: "1TB" }, [2200000, 2350000, 2500000]),
  p("kingston-nv3-1tb", "Kingston NV3 1TB", "Kingston", "storage", { type: "NVMe", capacity: "1TB" }, [1900000, 2050000, 2200000]),
  p("lexar-nm790-2tb", "Lexar NM790 2TB", "Lexar", "storage", { type: "NVMe", capacity: "2TB" }, [4200000, 4450000, 4700000]),
  p("seagate-barracuda-2tb", "Seagate Barracuda 2TB 7200RPM", "Seagate", "storage", { type: "HDD", capacity: "2TB" }, [1600000, 1750000, 1900000]),
  p("wd-blue-1tb-hdd", "WD Blue 1TB 7200RPM", "Western Digital", "storage", { type: "HDD", capacity: "1TB" }, [1100000, 1200000, 1300000]),
  p("samsung-870-evo-1tb", "Samsung 870 EVO 1TB SATA", "Samsung", "storage", { type: "SATA SSD", capacity: "1TB" }, [2800000, 2950000, 3100000]),
  p("wd-sn7100-1tb", "WD Blue SN7100 1TB", "Western Digital", "storage", { type: "NVMe", capacity: "1TB" }, [2600000, 2750000, 2900000]),

  // GPUs
  p("rtx-5090", "NVIDIA GeForce RTX 5090 32GB", "NVIDIA", "gpu", { tdp: 575, lengthMm: 304, chips: "GB202", pcie8pinRequired: 4 }, [74900000, 76900000, 78900000]),
  p("rtx-5080", "NVIDIA GeForce RTX 5080 16GB", "NVIDIA", "gpu", { tdp: 360, lengthMm: 304, chips: "GB203", pcie8pinRequired: 3 }, [39900000, 41500000, 42900000]),
  p("rtx-5070-ti", "NVIDIA GeForce RTX 5070 Ti 16GB", "NVIDIA", "gpu", { tdp: 300, lengthMm: 300, chips: "GB203", pcie8pinRequired: 2 }, [28900000, 29900000, 30900000]),
  p("rtx-5070", "NVIDIA GeForce RTX 5070 12GB", "NVIDIA", "gpu", { tdp: 250, lengthMm: 285, chips: "GB205", pcie8pinRequired: 2 }, [21900000, 22900000, 23900000]),
  p("rtx-5060-ti", "NVIDIA GeForce RTX 5060 Ti 16GB", "NVIDIA", "gpu", { tdp: 180, lengthMm: 245, chips: "GB206", pcie8pinRequired: 1 }, [16900000, 17600000, 18300000]),
  p("rtx-4070-super", "NVIDIA GeForce RTX 4070 SUPER 12GB", "NVIDIA", "gpu", { tdp: 220, lengthMm: 285, chips: "AD104", pcie8pinRequired: 2 }, [19900000, 20900000, 21900000]),
  p("rtx-4060", "NVIDIA GeForce RTX 4060 8GB", "NVIDIA", "gpu", { tdp: 115, lengthMm: 240, chips: "AD107", pcie8pinRequired: 1 }, [10900000, 11400000, 11900000]),
  p("rx-9070-xt", "AMD Radeon RX 9070 XT 16GB", "AMD", "gpu", { tdp: 304, lengthMm: 295, chips: "Navi 48", pcie8pinRequired: 3 }, [24900000, 25900000, 26900000]),
  p("rx-9070", "AMD Radeon RX 9070 16GB", "AMD", "gpu", { tdp: 220, lengthMm: 280, chips: "Navi 48", pcie8pinRequired: 2 }, [21900000, 22700000, 23500000]),
  p("rx-7800-xt", "AMD Radeon RX 7800 XT 16GB", "AMD", "gpu", { tdp: 263, lengthMm: 287, chips: "Navi 32", pcie8pinRequired: 2 }, [17900000, 18600000, 19300000]),
  p("rx-7600", "AMD Radeon RX 7600 8GB", "AMD", "gpu", { tdp: 165, lengthMm: 204, chips: "Navi 33", pcie8pinRequired: 1 }, [8900000, 9400000, 9900000]),
  p("rx-6600", "AMD Radeon RX 6600 8GB", "AMD", "gpu", { tdp: 132, lengthMm: 190, chips: "Navi 23", pcie8pinRequired: 1 }, [6200000, 6600000, 7000000]),
  p("rtx-3060", "NVIDIA GeForce RTX 3060 12GB", "NVIDIA", "gpu", { tdp: 170, lengthMm: 242, chips: "GA106", pcie8pinRequired: 1 }, [7900000, 8400000, 8900000]),
  p("arc-b580", "Intel Arc B580 12GB", "Intel", "gpu", { tdp: 190, lengthMm: 272, chips: "BMG-G21", pcie8pinRequired: 1 }, [9900000, 10400000, 10900000]),
  p("rtx-5050", "NVIDIA GeForce RTX 5050 8GB", "NVIDIA", "gpu", { tdp: 130, lengthMm: 220, chips: "GB207", pcie8pinRequired: 1 }, [8900000, 9400000, 9900000]),

  // Cases
  p("lian-li-lancool-216", "Lian Li Lancool 216", "Lian Li", "case", { formFactor: "ATX", supportedFormFactors: ["ATX", "Micro-ATX", "Mini-ITX"], maxGpuLengthMm: 392, maxRadiatorMm: 360 }, [3900000, 4100000, 4300000]),
  p("fractal-north", "Fractal Design North TG", "Fractal", "case", { formFactor: "ATX", supportedFormFactors: ["ATX", "Micro-ATX", "Mini-ITX"], maxGpuLengthMm: 355, maxRadiatorMm: 360 }, [4900000, 5200000, 5500000]),
  p("nzxt-h5-flow", "NZXT H5 Flow", "NZXT", "case", { formFactor: "ATX", supportedFormFactors: ["ATX", "Micro-ATX", "Mini-ITX"], maxGpuLengthMm: 365, maxRadiatorMm: 280 }, [3600000, 3800000, 4000000]),
  p("corsair-4000d", "Corsair 4000D Airflow", "Corsair", "case", { formFactor: "ATX", supportedFormFactors: ["ATX", "Micro-ATX", "Mini-ITX"], maxGpuLengthMm: 360, maxRadiatorMm: 360 }, [3400000, 3600000, 3800000]),
  p("montech-air-903", "Montech AIR 903 MAX", "Montech", "case", { formFactor: "ATX", supportedFormFactors: ["ATX", "Micro-ATX", "Mini-ITX"], maxGpuLengthMm: 400, maxRadiatorMm: 360 }, [2800000, 3000000, 3200000]),
  p("deepcool-cc560", "DeepCool CC560 V2", "DeepCool", "case", { formFactor: "ATX", supportedFormFactors: ["ATX", "Micro-ATX", "Mini-ITX"], maxGpuLengthMm: 370, maxRadiatorMm: 360 }, [1900000, 2100000, 2300000]),
  p("coolermaster-q300l", "Cooler Master MasterBox Q300L", "Cooler Master", "case", { formFactor: "Micro-ATX", supportedFormFactors: ["Micro-ATX", "Mini-ITX"], maxGpuLengthMm: 360, maxRadiatorMm: 240 }, [1600000, 1750000, 1900000]),
  p("fractal-ridge", "Fractal Design Ridge", "Fractal", "case", { formFactor: "Mini-ITX", supportedFormFactors: ["Mini-ITX"], maxGpuLengthMm: 325, maxRadiatorMm: 240 }, [5200000, 5500000, 5800000]),
  p("lian-li-a3", "Lian Li A3-mATX", "Lian Li", "case", { formFactor: "Micro-ATX", supportedFormFactors: ["Micro-ATX", "Mini-ITX"], maxGpuLengthMm: 415, maxRadiatorMm: 240 }, [4100000, 4300000, 4500000]),
  p("antec-cx200m", "Antec CX200M RGB Elite", "Antec", "case", { formFactor: "Micro-ATX", supportedFormFactors: ["Micro-ATX", "Mini-ITX"], maxGpuLengthMm: 330, maxRadiatorMm: 240 }, [1400000, 1550000, 1700000]),
  p("phanteks-xt-pro", "Phanteks XT PRO Ultra", "Phanteks", "case", { formFactor: "ATX", supportedFormFactors: ["ATX", "Micro-ATX", "Mini-ITX"], maxGpuLengthMm: 435, maxRadiatorMm: 360 }, [3700000, 3900000, 4100000]),
  p("nzxt-h6-flow", "NZXT H6 Flow", "NZXT", "case", { formFactor: "ATX", supportedFormFactors: ["ATX", "Micro-ATX", "Mini-ITX"], maxGpuLengthMm: 365, maxRadiatorMm: 360 }, [4500000, 4750000, 5000000]),

  // PSUs
  p("corsair-rm750e", "Corsair RM750e 750W 80+ Gold", "Corsair", "psu", { wattage: 750, efficiency: "80+ Gold", pcie8pin: 3 }, [3900000, 4100000, 4300000]),
  p("corsair-rm850e", "Corsair RM850e 850W 80+ Gold", "Corsair", "psu", { wattage: 850, efficiency: "80+ Gold", pcie8pin: 4 }, [4600000, 4800000, 5100000]),
  p("corsair-rm1000x", "Corsair RM1000x 1000W 80+ Gold", "Corsair", "psu", { wattage: 1000, efficiency: "80+ Gold", pcie8pin: 6 }, [6200000, 6500000, 6800000]),
  p("seasonic-focus-750", "Seasonic Focus GX 750W 80+ Gold", "Seasonic", "psu", { wattage: 750, efficiency: "80+ Gold", pcie8pin: 4 }, [4200000, 4400000, 4600000]),
  p("seasonic-focus-850", "Seasonic Focus GX 850W 80+ Gold", "Seasonic", "psu", { wattage: 850, efficiency: "80+ Gold", pcie8pin: 4 }, [4900000, 5200000, 5500000]),
  p("msi-mag-a750gl", "MSI MAG A750GL PCIE5 750W", "MSI", "psu", { wattage: 750, efficiency: "80+ Gold", pcie8pin: 3 }, [3600000, 3800000, 4000000]),
  p("msi-mag-a850gl", "MSI MAG A850GL PCIE5 850W", "MSI", "psu", { wattage: 850, efficiency: "80+ Gold", pcie8pin: 4 }, [4300000, 4500000, 4800000]),
  p("coolermaster-mwe-650", "Cooler Master MWE Gold 650 V2", "Cooler Master", "psu", { wattage: 650, efficiency: "80+ Gold", pcie8pin: 2 }, [2800000, 3000000, 3200000]),
  p("coolermaster-mwe-550", "Cooler Master MWE Bronze 550 V2", "Cooler Master", "psu", { wattage: 550, efficiency: "80+ Bronze", pcie8pin: 2 }, [1900000, 2100000, 2300000]),
  p("antec-g750", "Antec NeoECO Gold 750W", "Antec", "psu", { wattage: 750, efficiency: "80+ Gold", pcie8pin: 4 }, [3100000, 3300000, 3500000]),
  p("thermaltake-toughpower-850", "Thermaltake Toughpower GF A3 850W", "Thermaltake", "psu", { wattage: 850, efficiency: "80+ Gold", pcie8pin: 4 }, [4000000, 4200000, 4500000]),
  p("bequiet-pure-power-12-750", "be quiet! Pure Power 12 M 750W", "be quiet!", "psu", { wattage: 750, efficiency: "80+ Gold", pcie8pin: 4 }, [4100000, 4300000, 4600000]),

  // Operating System
  p("windows-11-home", "Microsoft Windows 11 Home", "Microsoft", "os", { type: "OS", edition: "Home (64-bit)" }, [3600000, 3750000, 3900000]),
  p("windows-11-pro", "Microsoft Windows 11 Pro", "Microsoft", "os", { type: "OS", edition: "Pro (64-bit)" }, [5900000, 6100000, 6300000]),
  p("windows-10-pro", "Microsoft Windows 10 Pro", "Microsoft", "os", { type: "OS", edition: "Pro (64-bit)" }, [4400000, 4600000, 4800000]),
  p("ubuntu-desktop-2404", "Ubuntu 24.04 LTS Desktop", "Canonical", "os", { type: "OS", edition: "Free / Open source" }, [0, 0, 0]),
  p("fedora-workstation-41", "Fedora Workstation 41", "Fedora Project", "os", { type: "OS", edition: "Free / Open source" }, [0, 0, 0]),

  // Monitors
  p("aoc-24g2", "AOC 24G2 24\" 144Hz", "AOC", "monitor", { type: "Monitor", size: "24\"", resolution: "1080p", refreshHz: 144, panel: "IPS" }, [4500000, 4700000, 4900000]),
  p("dell-s2725ds", "Dell S2725DS 27\" 100Hz", "Dell", "monitor", { type: "Monitor", size: "27\"", resolution: "1440p", refreshHz: 100, panel: "IPS" }, [6600000, 6900000, 7200000]),
  p("gigabyte-m27q", "Gigabyte M27Q 27\" 170Hz", "Gigabyte", "monitor", { type: "Monitor", size: "27\"", resolution: "1440p", refreshHz: 170, panel: "IPS" }, [9000000, 9300000, 9600000]),
  p("lg-27gp850", "LG UltraGear 27GP850-B", "LG", "monitor", { type: "Monitor", size: "27\"", resolution: "1440p", refreshHz: 165, panel: "Nano IPS" }, [10500000, 10900000, 11300000]),
  p("asus-tuf-vg259qm", "ASUS TUF Gaming VG259QM", "ASUS", "monitor", { type: "Monitor", size: "24.5\"", resolution: "1080p", refreshHz: 280, panel: "IPS" }, [9000000, 9400000, 9800000]),
  p("samsung-odyssey-g7-27", "Samsung Odyssey G7 27\"", "Samsung", "monitor", { type: "Monitor", size: "27\"", resolution: "1440p", refreshHz: 240, panel: "VA" }, [15000000, 15600000, 16200000]),
  p("dell-u2723qe", "Dell UltraSharp U2723QE 4K", "Dell", "monitor", { type: "Monitor", size: "27\"", resolution: "4K", refreshHz: 60, panel: "IPS Black" }, [15000000, 15600000, 16200000]),
  p("samsung-odyssey-g9-49", "Samsung Odyssey G9 49\" DQHD", "Samsung", "monitor", { type: "Monitor", size: "49\"", resolution: "DQHD", refreshHz: 240, panel: "VA" }, [30000000, 31200000, 32400000]),

  // Case Fans
  p("arctic-p12-pwm", "Arctic P12 PWM 120mm", "Arctic", "fans", { type: "Case Fan", size: "120mm", connection: "4-pin PWM" }, [300000, 330000, 360000]),
  p("arctic-p14-pwm", "Arctic P14 PWM 140mm", "Arctic", "fans", { type: "Case Fan", size: "140mm", connection: "4-pin PWM" }, [360000, 390000, 420000]),
  p("noctua-nf-a12x25", "Noctua NF-A12x25 PWM", "Noctua", "fans", { type: "Case Fan", size: "120mm", connection: "4-pin PWM" }, [1050000, 1110000, 1170000]),
  p("bequiet-silent-wings-4", "be quiet! Silent Wings 4 120mm", "be quiet!", "fans", { type: "Case Fan", size: "120mm", connection: "4-pin PWM" }, [750000, 810000, 870000]),
  p("corsair-ll120-3pack", "Corsair LL120 RGB (3-pack)", "Corsair", "fans", { type: "Case Fan", size: "120mm", connection: "RGB + PWM" }, [2700000, 2850000, 3000000]),
  p("lianli-uni-sl120-3pack", "Lian Li Uni Fan SL120 (3-pack)", "Lian Li", "fans", { type: "Case Fan", size: "120mm", connection: "RGB + PWM" }, [2100000, 2250000, 2400000]),

  // Keyboard
  p("redragon-k552", "Redragon K552 Kumara TKL", "Redragon", "keyboard", { type: "Keyboard", switchType: "Outemu Blue", layout: "TKL", connection: "Wired" }, [900000, 990000, 1080000]),
  p("keychron-k2", "Keychron K2 (V2)", "Keychron", "keyboard", { type: "Keyboard", switchType: "Gateron Brown", layout: "75%", connection: "Wireless / Wired" }, [2400000, 2550000, 2700000]),
  p("razer-huntsman-v3-pro", "Razer Huntsman V3 Pro", "Razer", "keyboard", { type: "Keyboard", switchType: "Analog Optical", layout: "Full", connection: "Wired" }, [4500000, 4700000, 4900000]),
  p("corsair-k70-rgb-pro", "Corsair K70 RGB Pro", "Corsair", "keyboard", { type: "Keyboard", switchType: "Cherry MX Red", layout: "Full", connection: "Wired" }, [4800000, 5000000, 5200000]),
  p("steelseries-apex-pro-tkl", "SteelSeries Apex Pro TKL", "SteelSeries", "keyboard", { type: "Keyboard", switchType: "OmniPoint 2.0", layout: "TKL", connection: "Wired" }, [5400000, 5600000, 5800000]),
  p("logitech-g915-tkl", "Logitech G915 TKL", "Logitech", "keyboard", { type: "Keyboard", switchType: "GL Tactile", layout: "TKL", connection: "Wireless" }, [6000000, 6300000, 6600000]),

  // Mouse
  p("steelseries-rival-3", "SteelSeries Rival 3", "SteelSeries", "mouse", { type: "Mouse", dpi: 8500, connection: "Wired" }, [900000, 990000, 1080000]),
  p("glorious-model-o", "Glorious Model O", "Glorious", "mouse", { type: "Mouse", dpi: 12000, connection: "Wired" }, [1500000, 1650000, 1800000]),
  p("logitech-g502-x", "Logitech G502 X", "Logitech", "mouse", { type: "Mouse", dpi: 25600, connection: "Wired" }, [1800000, 1950000, 2100000]),
  p("razer-deathadder-v3", "Razer DeathAdder V3", "Razer", "mouse", { type: "Mouse", dpi: 30000, connection: "Wired" }, [2100000, 2250000, 2400000]),
  p("logitech-superlight-2", "Logitech G Pro X Superlight 2", "Logitech", "mouse", { type: "Mouse", dpi: 32000, connection: "Wireless" }, [4800000, 5000000, 5200000]),
  p("razer-viper-v3-pro", "Razer Viper V3 Pro", "Razer", "mouse", { type: "Mouse", dpi: 35000, connection: "Wireless" }, [4800000, 5000000, 5200000]),

  // Headset
  p("corsair-hs55-stereo", "Corsair HS55 Stereo", "Corsair", "headset", { type: "Headset", connection: "Wired (3.5mm)" }, [1500000, 1650000, 1800000]),
  p("razer-blackshark-v2", "Razer BlackShark V2", "Razer", "headset", { type: "Headset", connection: "Wired (USB)" }, [3000000, 3150000, 3300000]),
  p("hyperx-cloud-ii", "HyperX Cloud II", "HyperX", "headset", { type: "Headset", connection: "Wired (USB)" }, [2400000, 2550000, 2700000]),
  p("steelseries-arctis-nova-7", "SteelSeries Arctis Nova 7", "SteelSeries", "headset", { type: "Headset", connection: "Wireless" }, [5400000, 5600000, 5800000]),
  p("sennheiser-hd560s", "Sennheiser HD 560S", "Sennheiser", "headset", { type: "Headphones", connection: "Wired (3.5mm)" }, [6000000, 6300000, 6600000]),
  p("logitech-g-pro-x-2", "Logitech G Pro X 2 Lightspeed", "Logitech", "headset", { type: "Headset", connection: "Wireless" }, [7500000, 7800000, 8100000]),

  // Speakers
  p("creative-pebble-v3", "Creative Pebble V3", "Creative", "speakers", { type: "Speakers", connection: "USB-C / Bluetooth" }, [1200000, 1320000, 1440000]),
  p("logitech-z407", "Logitech Z407 2.1", "Logitech", "speakers", { type: "Speakers", connection: "Bluetooth" }, [2100000, 2250000, 2400000]),
  p("edifier-r1280t", "Edifier R1280T", "Edifier", "speakers", { type: "Speakers", connection: "RCA / AUX" }, [3600000, 3750000, 3900000]),
  p("razer-nommo-v2", "Razer Nommo V2", "Razer", "speakers", { type: "Speakers", connection: "USB / Bluetooth" }, [4500000, 4700000, 4900000]),
  p("logitech-z623", "Logitech Z623 2.1", "Logitech", "speakers", { type: "Speakers", connection: "3.5mm / RCA" }, [4500000, 4700000, 4900000]),

  // Webcam
  p("anker-powerconf-c200", "Anker PowerConf C200 2K", "Anker", "webcam", { type: "Webcam", resolution: "2K" }, [1800000, 1950000, 2100000]),
  p("logitech-c920", "Logitech C920 HD Pro", "Logitech", "webcam", { type: "Webcam", resolution: "1080p" }, [2100000, 2250000, 2400000]),
  p("razer-kiyo-pro", "Razer Kiyo Pro", "Razer", "webcam", { type: "Webcam", resolution: "1080p60" }, [3900000, 4050000, 4200000]),
  p("elgato-facecam", "Elgato Facecam", "Elgato", "webcam", { type: "Webcam", resolution: "1080p60" }, [4500000, 4700000, 4900000]),
  p("logitech-brio-4k", "Logitech Brio 4K", "Logitech", "webcam", { type: "Webcam", resolution: "4K" }, [6000000, 6300000, 6600000]),
];

async function main() {
  await prisma.listItem.deleteMany();
  await prisma.buildList.deleteMany();
  await prisma.offer.deleteMany();
  await prisma.product.deleteMany();
  await prisma.shop.deleteMany();
  await prisma.category.deleteMany();

  await prisma.category.createMany({ data: categories });
  await prisma.shop.createMany({ data: shops });

  const productDir = path.join(process.cwd(), "public", "products");
  await mkdir(productDir, { recursive: true });

  for (const product of products) {
    const specLine = [
      product.spec.socket,
      product.spec.memoryType,
      product.spec.capacity,
      product.spec.size,
      product.spec.resolution,
      product.spec.refreshHz ? `${product.spec.refreshHz}Hz` : null,
      product.spec.edition,
      product.spec.switchType,
      product.spec.dpi ? `${product.spec.dpi} DPI` : null,
      product.spec.connection,
      product.spec.tdp ? `${product.spec.tdp}W` : product.spec.wattage ? `${product.spec.wattage}W` : null,
    ]
      .filter(Boolean)
      .slice(0, 3)
      .join(" · ");
    await writeFile(
      path.join(productDir, `${product.id}.svg`),
      productCardSvg({
        name: product.name,
        brand: product.brand,
        categoryId: product.categoryId,
        specLine,
      }),
      "utf8",
    );

    await prisma.product.create({
      data: {
        id: product.id,
        slug: product.slug,
        name: product.name,
        brand: product.brand,
        mpn: product.mpn,
        imageUrl: `/products/${product.id}.svg`,
        spec: JSON.stringify(product.spec),
        categoryId: product.categoryId,
        offers: {
          create: shops.map((shop, index) => ({
            id: `${product.id}-${shop.id}`,
            shopId: shop.id,
            priceCents: Math.round(product.prices[index] / USD_RATE),
            inStock: !(index === 2 && product.id.endsWith("x3d")),
            url: `https://example.com/${shop.slug}/${product.slug}`,
          })),
        },
      },
    });
  }

  console.log(`Seeded ${products.length} products across ${categories.length} categories.`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
