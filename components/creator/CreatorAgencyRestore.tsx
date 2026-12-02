"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function CreatorAgencyRestore({ agencyId, agencyName }: { agencyId: string; agencyName: string }) {
  const router = useRouter();
  const [isRestoring, setIsRestoring] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function restoreAgency() {
    setIsRestoring(true);
    setError(null);
    try {
      const response = await fetch("/api/creator/agency/restore", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agencyId }),
      });
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.error ?? "Could not restore the agency relationship");
      }
      router.refresh();
    } catch (restoreError) {
      setError(restoreError instanceof Error ? restoreError.message : "Could not restore the agency relationship");
    } finally {
      setIsRestoring(false);
    }
  }

  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-amber-400/30 bg-amber-400/10 p-5 text-amber-100 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 className="font-semibold">Your agency relationship is archived</h2>
        <p className="mt-1 text-sm text-amber-100/70">
          {agencyName} no longer manages you. Restore the relationship to return to its active creator list.
        </p>
        {error && <p role="alert" className="mt-2 text-sm text-red-300">{error}</p>}
      </div>
      <button
        type="button"
        onClick={restoreAgency}
        disabled={isRestoring}
        className="shrink-0 rounded-xl bg-amber-300 px-4 py-2.5 text-sm font-bold text-zinc-950 disabled:opacity-50"
      >
        {isRestoring ? "Restoring…" : "Restore relationship"}
      </button>
    </section>
  );
}
