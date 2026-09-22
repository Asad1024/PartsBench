import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateCompatibility, productFitsBuild, type CompatItem } from "./compat";

function item(categoryId: CompatItem["categoryId"], spec: CompatItem["spec"], qty = 1): CompatItem {
  return { categoryId, spec, name: `${categoryId}`, qty };
}

test("empty build has no issues and zero wattage", () => {
  const result = evaluateCompatibility([]);
  assert.equal(result.hasIssues, false);
  assert.equal(result.estimatedWattage, 0);
  assert.equal(result.recommendedWattage, 0);
});

test("flags CPU/motherboard socket mismatch", () => {
  const result = evaluateCompatibility([
    item("cpu", { socket: "AM5", tdp: 120 }),
    item("motherboard", { socket: "LGA1700", memoryType: "DDR5", formFactor: "ATX" }),
  ]);
  assert.equal(result.hasIssues, true);
  assert.ok(result.notes.some((n) => n.level === "issue" && n.message.includes("socket")));
});

test("flags memory type mismatch", () => {
  const result = evaluateCompatibility([
    item("motherboard", { memoryType: "DDR5" }),
    item("memory", { memoryType: "DDR4" }),
  ]);
  assert.ok(result.notes.some((n) => n.level === "issue" && n.message.includes("Memory type")));
});

test("flags GPU too long for case", () => {
  const result = evaluateCompatibility([
    item("gpu", { lengthMm: 340, tdp: 300 }),
    item("case", { supportedFormFactors: ["ATX"], maxGpuLengthMm: 300 }),
  ]);
  assert.ok(result.notes.some((n) => n.level === "issue" && n.message.includes("exceeds case")));
});

test("estimates wattage and accounts for quantity", () => {
  const result = evaluateCompatibility([
    item("cpu", { socket: "AM5", tdp: 100 }),
    item("gpu", { tdp: 200 }, 2),
  ]);
  // 100 (cpu) + 200*2 (gpu) + 75 base = 575
  assert.equal(result.estimatedWattage, 575);
  assert.equal(result.recommendedWattage, 700); // ceil(575*1.2/50)*50 = 700
});

test("warns when PSU is below recommended wattage", () => {
  const result = evaluateCompatibility([
    item("cpu", { socket: "AM5", tdp: 170 }),
    item("gpu", { tdp: 575 }),
    item("psu", { wattage: 650 }),
  ]);
  assert.ok(result.notes.some((n) => n.level === "warn" && n.message.includes("PSU")));
});

test("flags cooler that does not support the CPU socket", () => {
  const result = evaluateCompatibility([
    item("cpu", { socket: "LGA1851", tdp: 125 }),
    item("cooler", { sockets: ["AM4", "AM5", "LGA1700"], coolerWatts: 180 }),
  ]);
  assert.ok(
    result.notes.some((n) => n.level === "issue" && n.message.includes("does not support socket")),
  );
});

test("accepts cooler that supports the CPU socket", () => {
  const result = evaluateCompatibility([
    item("cpu", { socket: "AM5", tdp: 120 }),
    item("cooler", { sockets: ["AM4", "AM5", "LGA1700", "LGA1851"], coolerWatts: 250 }),
  ]);
  assert.equal(
    result.notes.some((n) => n.level === "issue" && n.message.includes("socket")),
    false,
  );
});

test("warns when cooler cooling capacity is below CPU TDP", () => {
  const result = evaluateCompatibility([
    item("cpu", { socket: "AM5", tdp: 170 }),
    item("cooler", { sockets: ["AM5"], coolerWatts: 150 }),
  ]);
  assert.ok(
    result.notes.some((n) => n.level === "warn" && n.message.includes("cooling may be insufficient")),
  );
});

test("flags too many memory sticks for DIMM slots", () => {
  const result = evaluateCompatibility([
    item("motherboard", { memorySlots: 2, maxMemoryGb: 96 }),
    item("memory", { modules: 2, capacityGb: 32 }, 2),
  ]);
  assert.ok(
    result.notes.some((n) => n.level === "issue" && n.message.includes("DIMM slots")),
  );
});

test("flags memory capacity over motherboard maximum", () => {
  const result = evaluateCompatibility([
    item("motherboard", { memorySlots: 4, maxMemoryGb: 96 }),
    item("memory", { modules: 2, capacityGb: 64 }, 2),
  ]);
  assert.ok(
    result.notes.some((n) => n.level === "issue" && n.message.includes("exceeds the motherboard maximum")),
  );
});

test("flags too many NVMe drives for M.2 slots", () => {
  const result = evaluateCompatibility([
    item("motherboard", { m2Slots: 1, sataPorts: 4 }),
    item("storage", { type: "NVMe" }, 2),
  ]);
  assert.ok(
    result.notes.some((n) => n.level === "issue" && n.message.includes("M.2 slot")),
  );
});

test("flags too many SATA drives for SATA ports", () => {
  const result = evaluateCompatibility([
    item("motherboard", { m2Slots: 2, sataPorts: 1 }),
    item("storage", { type: "HDD" }, 2),
  ]);
  assert.ok(
    result.notes.some((n) => n.level === "issue" && n.message.includes("SATA port")),
  );
});

test("flags insufficient PSU PCIe power connectors", () => {
  const result = evaluateCompatibility([
    item("gpu", { tdp: 575, pcie8pinRequired: 4 }),
    item("psu", { wattage: 1000, pcie8pin: 2 }),
  ]);
  assert.ok(
    result.notes.some((n) => n.level === "issue" && n.message.includes("PCIe power connectors")),
  );
});

test("flags AIO radiator too large for case", () => {
  const result = evaluateCompatibility([
    item("cooler", { radiatorMm: 360 }),
    item("case", { maxRadiatorMm: 240 }),
  ]);
  assert.ok(
    result.notes.some((n) => n.level === "issue" && n.message.includes("radiator")),
  );
});

test("productFitsBuild rejects incompatible and accepts compatible candidate", () => {
  const current = [item("cpu", { socket: "AM5", tdp: 120 })];
  const bad = productFitsBuild(current, item("motherboard", { socket: "LGA1700" }));
  const good = productFitsBuild(current, item("motherboard", { socket: "AM5" }));
  assert.equal(bad.compatible, false);
  assert.ok(bad.issues.length > 0);
  assert.equal(good.compatible, true);
});

test("compatible build reports no issues", () => {
  const result = evaluateCompatibility([
    item("cpu", { socket: "AM5", tdp: 120 }),
    item("motherboard", { socket: "AM5", memoryType: "DDR5", formFactor: "ATX" }),
    item("memory", { memoryType: "DDR5" }),
    item("gpu", { tdp: 250, lengthMm: 300 }),
    item("case", { supportedFormFactors: ["ATX"], maxGpuLengthMm: 400 }),
    item("psu", { wattage: 850 }),
  ]);
  assert.equal(result.hasIssues, false);
});
