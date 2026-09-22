"use server";

import { revalidatePath } from "next/cache";
import { importOfferCsv } from "@/lib/import-offers";
import { importProductImages } from "@/lib/import-images";
import { icecatConfigured } from "@/lib/icecat";
import { assertAdmin } from "@/lib/auth";

export async function uploadOffersCsv(formData: FormData) {
  await assertAdmin();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Choose a CSV file first." };
  }
  const text = await file.text();
  const result = await importOfferCsv(text);
  revalidatePath("/");
  revalidatePath("/products");
  return result;
}

export async function runImageImport() {
  await assertAdmin();
  const result = await importProductImages();
  revalidatePath("/");
  revalidatePath("/products");
  return { ...result, icecatReady: icecatConfigured() };
}
