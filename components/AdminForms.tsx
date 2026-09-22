"use client";

import { useState } from "react";
import { runImageImport, uploadOffersCsv } from "@/app/admin/actions";

export function ImageImportForm() {
  const [status, setStatus] = useState("");
  const [pending, setPending] = useState(false);

  return (
    <form
      onSubmit={async (event) => {
        event.preventDefault();
        setPending(true);
        setStatus("Importing… this can take a minute.");
        const result = await runImageImport();
        setPending(false);
        setStatus(
          `Done. Cards ${result.cards}, Wikimedia ${result.wiki}, Icecat ${result.icecat}.` +
            `${result.remoteErrors ? ` ${result.remoteErrors} remote lookups failed (offline or blocked host) — placeholder cards kept.` : ""}` +
            ` Icecat ${result.icecatReady ? "was used" : "not configured"}.`,
        );
      }}
    >
      <button disabled={pending} className="btn btn-primary">
        {pending ? "Working…" : "Refresh images"}
      </button>
      {status ? <p className="mt-3 text-sm text-muted">{status}</p> : null}
    </form>
  );
}

export function OfferCsvForm() {
  const [status, setStatus] = useState("");
  const [pending, setPending] = useState(false);

  return (
    <form
      onSubmit={async (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        setPending(true);
        setStatus("Importing prices…");
        const result = await uploadOffersCsv(new FormData(form));
        setPending(false);
        if ("error" in result) {
          setStatus(result.error);
          return;
        }
        setStatus(
          `Updated ${result.updated} offers.${result.errors?.length ? ` ${result.errors.join(" ")}` : ""}`,
        );
      }}
      className="flex flex-wrap items-end gap-3"
    >
      <input type="file" name="file" accept=".csv,text/csv" required className="text-sm" />
      <button disabled={pending} className="btn btn-success">
        {pending ? "Importing…" : "Import prices"}
      </button>
      {status ? <p className="w-full text-sm text-muted">{status}</p> : null}
    </form>
  );
}
