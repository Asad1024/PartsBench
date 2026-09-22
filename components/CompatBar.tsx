import type { CompatResult } from "@/lib/compat";

function StatusIcon({ tone }: { tone: "ok" | "warn" | "issue" }) {
  if (tone === "issue") {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
        <path d="M12 7v6M12 16.5v.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (tone === "warn") {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
        <path d="M12 3.5 21 19H3L12 3.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M12 9v4M12 16.5v.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
      <path d="m8 12 2.5 2.5L16 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function CompatBar({ compat }: { compat: CompatResult }) {
  const issues = compat.notes.filter((note) => note.level === "issue");
  const warns = compat.notes.filter((note) => note.level === "warn");
  const tone: "ok" | "warn" | "issue" = issues.length ? "issue" : warns.length ? "warn" : "ok";

  const label = issues.length
    ? `${issues.length} compatibility issue${issues.length === 1 ? "" : "s"} found`
    : warns.length
      ? "Check the notes below"
      : "No issues or incompatibilities found";

  const color = { ok: "var(--ok)", warn: "var(--warn)", issue: "var(--issue)" }[tone];

  const est = compat.estimatedWattage;
  const rec = compat.recommendedWattage || Math.max(est, 1);
  const pct = Math.min(100, Math.round((est / (rec || 1)) * 100));

  return (
    <div className="card overflow-hidden animate-in">
      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span
            className="grid h-10 w-10 place-items-center rounded-xl text-white"
            style={{ background: color }}
          >
            <StatusIcon tone={tone} />
          </span>
          <div>
            <div className="text-xs font-medium uppercase tracking-wide text-muted">Compatibility</div>
            <div className="font-semibold" style={{ color }}>
              {label}
            </div>
          </div>
        </div>

        <div className="min-w-[220px] sm:w-72">
          <div className="mb-1 flex items-center justify-between text-xs text-muted">
            <span>Estimated draw</span>
            <span className="font-semibold text-ink">{est}W</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full surface-2">
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${pct}%`,
                background: `linear-gradient(90deg, var(--ok), ${pct > 85 ? "var(--warn)" : "var(--brand)"})`,
              }}
            />
          </div>
          <div className="mt-1 text-right text-xs text-muted">
            Recommended PSU: <span className="font-semibold text-ink">{compat.recommendedWattage || 0}W</span>
          </div>
        </div>
      </div>
    </div>
  );
}
