import { redirect } from "next/navigation";
import { icecatConfigured } from "@/lib/icecat";
import { isAdmin, signOut } from "@/lib/auth";
import { ImageImportForm, OfferCsvForm } from "@/components/AdminForms";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  if (!(await isAdmin())) redirect("/admin/login");
  const icecatReady = icecatConfigured();

  async function logout() {
    "use server";
    await signOut();
    redirect("/admin/login");
  }

  return (
    <div className="space-y-8 animate-in">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Import desk</h1>
          <p className="mt-1 text-muted">
            Load product photos and shop price CSVs. Icecat needs free account credentials in{" "}
            <code>.env</code>.
          </p>
        </div>
        <form action={logout}>
          <button className="btn btn-ghost">Sign out</button>
        </form>
      </div>

      <section className="card p-5">
        <h2 className="text-lg font-semibold">Product images</h2>
        <p className="mt-1 text-sm text-muted">
          Tries Icecat first if configured, then Wikimedia Commons, then generates a labeled product
          card so every part has a visible image.
        </p>
        <p className="mt-2 text-sm">
          Icecat:{" "}
          <span className={icecatReady ? "text-ok" : "text-warn"}>
            {icecatReady ? "credentials found" : "not configured (optional)"}
          </span>
        </p>
        <div className="mt-4">
          <ImageImportForm />
        </div>
      </section>

      <section className="card p-5">
        <h2 className="text-lg font-semibold">Shop price CSV</h2>
        <p className="mt-1 text-sm text-muted">
          Columns: <code>shop,slug,mpn,price,inStock,url</code>. Price is in <strong>USD dollars</strong>{" "}
          (e.g. <code>479.00</code>, not cents). Match a product by <code>slug</code> or{" "}
          <code>mpn</code>. <code>inStock</code> is <code>true</code>/<code>false</code>.
        </p>
        <a href="/sample-offers.csv" download className="btn btn-ghost btn-sm mt-3">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M12 3v12m0 0 4-4m-4 4-4-4M5 21h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Download sample CSV
        </a>
        <div className="mt-4">
          <OfferCsvForm />
        </div>
      </section>
    </div>
  );
}
