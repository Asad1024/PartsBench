import { isSingleInstance, parseSpec, type CategorySlug, type ProductSpec } from "./types";

export type CompatItem = {
  categoryId: CategorySlug;
  spec: ProductSpec;
  name: string;
  qty: number;
};

export type CompatNote = {
  level: "ok" | "warn" | "issue";
  message: string;
};

export type CompatResult = {
  notes: CompatNote[];
  estimatedWattage: number;
  recommendedWattage: number;
  hasIssues: boolean;
};

const BASE_WATTS = 75;

function specOf(item?: CompatItem) {
  return item?.spec ?? {};
}

export function evaluateCompatibility(items: CompatItem[]): CompatResult {
  const firstByCat = {} as Partial<Record<CategorySlug, CompatItem>>;
  for (const item of items) {
    if (!firstByCat[item.categoryId]) firstByCat[item.categoryId] = item;
  }

  const cpu = specOf(firstByCat.cpu);
  const motherboard = specOf(firstByCat.motherboard);
  const memory = specOf(firstByCat.memory);
  const cooler = specOf(firstByCat.cooler);
  const pcCase = specOf(firstByCat.case);
  const psu = specOf(firstByCat.psu);

  const gpuItems = items.filter((i) => i.categoryId === "gpu");
  const memoryItems = items.filter((i) => i.categoryId === "memory");
  const storageItems = items.filter((i) => i.categoryId === "storage");

  const notes: CompatNote[] = [];

  if (cpu.socket && motherboard.socket && cpu.socket !== motherboard.socket) {
    notes.push({
      level: "issue",
      message: `CPU socket ${cpu.socket} does not match motherboard socket ${motherboard.socket}.`,
    });
  }

  if (memory.memoryType && motherboard.memoryType && memory.memoryType !== motherboard.memoryType) {
    notes.push({
      level: "issue",
      message: `Memory type ${memory.memoryType} does not match motherboard ${motherboard.memoryType}.`,
    });
  }

  if (cpu.socket && cooler.sockets?.length && !cooler.sockets.includes(cpu.socket)) {
    notes.push({
      level: "issue",
      message: `CPU cooler does not support socket ${cpu.socket} (supports ${cooler.sockets.join(", ")}).`,
    });
  }

  if (cpu.tdp && cooler.coolerWatts && cpu.tdp > cooler.coolerWatts) {
    notes.push({
      level: "warn",
      message: `CPU cooler is rated for ~${cooler.coolerWatts}W but the CPU is ${cpu.tdp}W; cooling may be insufficient.`,
    });
  }

  if (motherboard.formFactor && pcCase.supportedFormFactors?.length) {
    if (!pcCase.supportedFormFactors.includes(motherboard.formFactor)) {
      notes.push({
        level: "issue",
        message: `Motherboard ${motherboard.formFactor} is not listed as supported by this case.`,
      });
    }
  }

  const longestGpu = gpuItems.reduce((max, i) => Math.max(max, i.spec.lengthMm ?? 0), 0);
  if (longestGpu && pcCase.maxGpuLengthMm && longestGpu > pcCase.maxGpuLengthMm) {
    notes.push({
      level: "issue",
      message: `GPU length ${longestGpu}mm exceeds case clearance ${pcCase.maxGpuLengthMm}mm.`,
    });
  }

  // Memory: number of sticks vs available DIMM slots.
  const totalModules = memoryItems.reduce((sum, i) => sum + (i.spec.modules ?? 1) * i.qty, 0);
  if (totalModules && motherboard.memorySlots && totalModules > motherboard.memorySlots) {
    notes.push({
      level: "issue",
      message: `Selected memory needs ${totalModules} DIMM slots but the motherboard only has ${motherboard.memorySlots}.`,
    });
  }

  // Memory: total capacity vs motherboard maximum.
  const totalMemoryGb = memoryItems.reduce((sum, i) => sum + (i.spec.capacityGb ?? 0) * i.qty, 0);
  if (totalMemoryGb && motherboard.maxMemoryGb && totalMemoryGb > motherboard.maxMemoryGb) {
    notes.push({
      level: "issue",
      message: `Total memory ${totalMemoryGb}GB exceeds the motherboard maximum of ${motherboard.maxMemoryGb}GB.`,
    });
  }

  // Storage: NVMe drives vs M.2 slots, SATA drives vs SATA ports.
  const isNvme = (spec: ProductSpec) => (spec.type ?? "").toLowerCase().includes("nvme");
  const nvmeCount = storageItems.reduce((sum, i) => sum + (isNvme(i.spec) ? i.qty : 0), 0);
  const sataCount = storageItems.reduce((sum, i) => sum + (!isNvme(i.spec) ? i.qty : 0), 0);
  if (nvmeCount && motherboard.m2Slots != null && nvmeCount > motherboard.m2Slots) {
    notes.push({
      level: "issue",
      message: `${nvmeCount} NVMe drives selected but the motherboard has ${motherboard.m2Slots} M.2 slot(s).`,
    });
  }
  if (sataCount && motherboard.sataPorts != null && sataCount > motherboard.sataPorts) {
    notes.push({
      level: "issue",
      message: `${sataCount} SATA drives selected but the motherboard has ${motherboard.sataPorts} SATA port(s).`,
    });
  }

  // PSU: PCIe 8-pin power connectors required by GPUs vs. available on the PSU.
  const requiredPcie8pin = gpuItems.reduce((sum, i) => sum + (i.spec.pcie8pinRequired ?? 0) * i.qty, 0);
  if (requiredPcie8pin && psu.pcie8pin != null && requiredPcie8pin > psu.pcie8pin) {
    notes.push({
      level: "issue",
      message: `GPU(s) need ${requiredPcie8pin} PCIe power connectors but the PSU provides ${psu.pcie8pin}.`,
    });
  }

  // AIO radiator size vs. case support.
  if (cooler.radiatorMm && pcCase.maxRadiatorMm && cooler.radiatorMm > pcCase.maxRadiatorMm) {
    notes.push({
      level: "issue",
      message: `Cooler needs a ${cooler.radiatorMm}mm radiator but the case supports up to ${pcCase.maxRadiatorMm}mm.`,
    });
  }

  const cpuWatts = (cpu.tdp ?? 0) * (firstByCat.cpu?.qty ?? 0);
  const gpuWatts = gpuItems.reduce((sum, i) => sum + (i.spec.tdp ?? 0) * i.qty, 0);
  const estimatedWattage = items.length > 0 ? cpuWatts + gpuWatts + BASE_WATTS : 0;
  const recommendedWattage = estimatedWattage > 0 ? Math.ceil((estimatedWattage * 1.2) / 50) * 50 : 0;

  if (psu.wattage && estimatedWattage > 0 && psu.wattage < recommendedWattage) {
    notes.push({
      level: "warn",
      message: `PSU ${psu.wattage}W is below the recommended ${recommendedWattage}W for this estimate.`,
    });
  }

  if (items.length > 0) {
    notes.push({
      level: "ok",
      message: "Some physical constraints are not checked, such as RAM clearance with CPU coolers.",
    });
  }

  return {
    notes,
    estimatedWattage,
    recommendedWattage,
    hasIssues: notes.some((note) => note.level === "issue"),
  };
}

/**
 * Evaluate whether adding `candidate` to the current build introduces any NEW
 * compatibility issue that wasn't already present. Used for browsing badges and
 * the guided "complete your build" flow.
 */
export function productFitsBuild(
  currentItems: CompatItem[],
  candidate: CompatItem,
): { compatible: boolean; issues: string[] } {
  const baseline = new Set(
    evaluateCompatibility(currentItems)
      .notes.filter((n) => n.level === "issue")
      .map((n) => n.message),
  );

  // Simulate the resulting build. Single-instance parts replace any existing one.
  const kept = isSingleInstance(candidate.categoryId)
    ? currentItems.filter((i) => i.categoryId !== candidate.categoryId)
    : currentItems;
  const simulated = [...kept, candidate];

  const newIssues = evaluateCompatibility(simulated)
    .notes.filter((n) => n.level === "issue" && !baseline.has(n.message))
    .map((n) => n.message);

  return { compatible: newIssues.length === 0, issues: newIssues };
}

export function itemsFromListItems(
  listItems: { qty: number; product: { categoryId: string; name: string; spec: string } }[],
): CompatItem[] {
  return listItems.map((item) => ({
    categoryId: item.product.categoryId as CategorySlug,
    name: item.product.name,
    qty: item.qty,
    spec: parseSpec(item.product.spec),
  }));
}
