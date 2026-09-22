import { redirect } from "next/navigation";
import { adminConfigured, isAdmin, signInWithPassword } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  if (await isAdmin()) redirect("/admin");
  const { error } = await searchParams;
  const configured = adminConfigured();

  async function login(formData: FormData) {
    "use server";
    const password = String(formData.get("password") ?? "");
    const result = await signInWithPassword(password);
    if ("error" in result && result.error) {
      redirect(`/admin/login?error=${encodeURIComponent(result.error)}`);
    }
    redirect("/admin");
  }

  async function demoLogin() {
    "use server";
    const result = await signInWithPassword(process.env.ADMIN_PASSWORD ?? "");
    if ("error" in result && result.error) {
      redirect(`/admin/login?error=${encodeURIComponent(result.error)}`);
    }
    redirect("/admin");
  }

  return (
    <div className="mx-auto max-w-md animate-in">
      <div className="card p-6">
        <div className="mb-4 flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-blue-500 to-emerald-500 text-white">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
              <rect x="4" y="10" width="16" height="10" rx="2" stroke="currentColor" strokeWidth="1.8" />
              <path d="M8 10V7a4 4 0 1 1 8 0v3" stroke="currentColor" strokeWidth="1.8" />
            </svg>
          </span>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Import desk sign in</h1>
            <p className="text-sm text-muted">This area manages product images and prices.</p>
          </div>
        </div>

        {!configured ? (
          <div className="rounded-lg border border-line surface-2 p-3 text-sm text-warn">
            Admin is not configured. Add <code>ADMIN_PASSWORD</code> to <code>.env</code> and restart.
          </div>
        ) : (
          <form action={login} className="space-y-3">
            <label className="block text-sm font-medium">
              Password
              <input
                type="password"
                name="password"
                autoFocus
                required
                className="input mt-1"
                placeholder="Enter admin password"
              />
            </label>
            {error ? <p className="text-sm text-issue">{error}</p> : null}
            <button className="btn btn-primary w-full">Sign in</button>
          </form>
        )}

        {configured ? (
          <>
            <div className="my-4 flex items-center gap-3 text-xs text-muted">
              <span className="h-px flex-1 bg-line" />
              or
              <span className="h-px flex-1 bg-line" />
            </div>
            <form action={demoLogin}>
              <button className="btn btn-ghost w-full">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
                  <path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                </svg>
                Demo login (one click)
              </button>
            </form>
            <p className="mt-2 text-center text-xs text-muted">
              Instantly signs in with the demo admin account.
            </p>
          </>
        ) : null}
      </div>
    </div>
  );
}
