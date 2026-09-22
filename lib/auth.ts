import { createHash, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const COOKIE = "pb_admin";

function adminPassword() {
  return process.env.ADMIN_PASSWORD ?? "";
}

export function adminConfigured() {
  return adminPassword().length > 0;
}

export function expectedToken() {
  return createHash("sha256").update(`${adminPassword()}:pb-admin-v1`).digest("hex");
}

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

export async function isAdmin() {
  if (!adminConfigured()) return false;
  const token = (await cookies()).get(COOKIE)?.value ?? "";
  if (!token) return false;
  return safeEqual(token, expectedToken());
}

export async function assertAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}

export async function signInWithPassword(password: string) {
  if (!adminConfigured()) return { error: "Admin is not configured. Set ADMIN_PASSWORD in .env." };
  if (!safeEqual(password, adminPassword())) return { error: "Incorrect password." };
  const store = await cookies();
  store.set(COOKIE, expectedToken(), {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 8,
  });
  return { ok: true };
}

export async function signOut() {
  const store = await cookies();
  store.delete(COOKIE);
}
