"use server";

import { revalidatePath, revalidateTag } from "next/cache";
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
  revalidateTag("offers");
  revalidateTag("products");
  revalidatePath("/");
  return result;
}

export async function runImageImport() {
  await assertAdmin();
  const result = await importProductImages();
  revalidateTag("products");
  revalidatePath("/");
  return { ...result, icecatReady: icecatConfigured() };
}
