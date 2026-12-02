"use client";

// components/agency/creators/AgencyCreatorsClient.tsx

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AddCreatorButton } from "./AddCreatorButton";
import { AgencyCreateCampaignButton } from "@/components/campaigns/AgencyCreateCampaignButton";
import Image from "next/image";

const V      = "#7c3aed";
const CARD   = "#1a1635";
const BORDER = "rgba(124,58,237,0.18)";
const TEXT   = "#f0eaff";
const MUTED  = "rgba(240,234,255,0.45)";

interface CreatorListItem {
  creatorId:       string;
  userId:          string;
  name:            string;
  username:        string;
  avatarUrl:       string | null;
  isVerified:      boolean;
  subscriberCount: number;
  postCount:       number;
  standardPrice:   number | null;
  vipPrice:        number | null;
}

function fmt(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000)     return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}

const PLACEHOLDER_GRADS = [
  "linear-gradient(135deg,#7c3aed,#ef3976)",
  "linear-gradient(135deg,#0ea5e9,#7c3aed)",
  "linear-gradient(135deg,#f59e0b,#ef3976)",
  "linear-gradient(135deg,#4ade80,#06b6d4)",
];
function placeholderGrad(id: string) {
  return PLACEHOLDER_GRADS[id.split("").reduce((a, c) => a + c.charCodeAt(0), 0) % PLACEHOLDER_GRADS.length];
}

function CreatorRow({ creator }: { creator: CreatorListItem }) {
  const router = useRouter();
  return (
    <button
      onClick={() => router.push(`/dashboard/agency/creators/${creator.creatorId}`)}
      className="flex items-center gap-4 rounded-[18px] border p-4 text-left w-full transition-all hover:opacity-90 active:scale-[0.99]"
      style={{ background: CARD, borderColor: BORDER }}
    >
      <div className="size-14 rounded-full overflow-hidden shrink-0 flex items-center justify-center font-black text-white text-[18px]"
        style={{ background: creator.avatarUrl ? "transparent" : placeholderGrad(creator.creatorId), border: `2px solid ${V}50` }}>
        {creator.avatarUrl
          ? <Image src={creator.avatarUrl} width={56} height={56} className="size-full object-cover" alt={creator.name} />
          : creator.name.charAt(0).toUpperCase()
        }
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <p className="text-[14px] font-black truncate" style={{ color: TEXT }}>{creator.name}</p>
          {creator.isVerified && (
            <svg className="size-4 shrink-0" viewBox="0 0 20 20" fill="#38bdf8">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z"/>
            </svg>
          )}
        </div>
        <p className="text-[11px]" style={{ color: MUTED }}>@{creator.username}</p>
      </div>

      <div className="hidden sm:flex items-center gap-5 shrink-0">
        <div className="text-right">
          <p className="text-[14px] font-black" style={{ color: TEXT }}>{fmt(creator.subscriberCount)}</p>
          <p className="text-[9px] font-bold uppercase tracking-wider" style={{ color: MUTED }}>Subs</p>
        </div>
        <div className="text-right">
          <p className="text-[14px] font-black" style={{ color: TEXT }}>{fmt(creator.postCount)}</p>
          <p className="text-[9px] font-bold uppercase tracking-wider" style={{ color: MUTED }}>Posts</p>
        </div>
        <div className="text-right">
          <p className="text-[14px] font-black" style={{ color: TEXT }}>
            {creator.standardPrice != null ? `${Math.round(creator.standardPrice)} coins` : "–"}
          </p>
          <p className="text-[9px] font-bold uppercase tracking-wider" style={{ color: MUTED }}>/mo</p>
        </div>
      </div>

      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={MUTED} strokeWidth="2" strokeLinecap="round" className="shrink-0">
        <path d="M9 18l6-6-6-6"/>
      </svg>
    </button>
  );
}

export function AgencyCreatorsClient({
  initialCreators,
  initialArchivedCreators,
}: {
  initialCreators: CreatorListItem[];
  initialArchivedCreators: CreatorListItem[];
}) {
  const router = useRouter();
  const [creatorsList, setCreatorsList] = useState(initialCreators);
  const [archivedCreators, setArchivedCreators] = useState(initialArchivedCreators);
  const [search, setSearch] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [restoringId, setRestoringId] = useState<string | null>(null);

  const visibleCreators = showArchived ? archivedCreators : creatorsList;
  const filtered = visibleCreators.filter((c) =>
    !search ||
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.username.toLowerCase().includes(search.toLowerCase())
  );

  async function restoreCreator(creatorId: string) {
    setRestoringId(creatorId);
    try {
      const response = await fetch(`/api/agency/creators/${creatorId}/restore`, { method: "POST" });
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.error ?? "Failed to restore creator");
      }
      const creator = archivedCreators.find((item) => item.creatorId === creatorId);
      setArchivedCreators((current) => current.filter((item) => item.creatorId !== creatorId));
      if (creator) {
        setCreatorsList((current) => [
          creator,
          ...current.filter((item) => item.creatorId !== creatorId),
        ]);
      }
    } catch (error) {
      console.error("Restore creator error:", error);
      alert(error instanceof Error ? error.message : "Failed to restore creator");
    } finally {
      setRestoringId(null);
    }
  }

  return (
    <div className="flex flex-col gap-6" style={{ fontFamily: "'Be Vietnam Pro', sans-serif" }}>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-black" style={{ color: TEXT }}>My Creators</h1>
          <p className="text-[12px] mt-0.5" style={{ color: MUTED }}>
            {creatorsList.length} active · {archivedCreators.length} archived
          </p>
        </div>

        {/* Quick actions */}
        <div className="flex items-center gap-2 flex-wrap">
          <AddCreatorButton onCreated={(c) => {
            setCreatorsList((prev) => [{
              creatorId:       c.creatorId,
              userId:          c.userId,
              name:            c.name,
              username:        c.username,
              avatarUrl:       null,
              isVerified:      false,
              subscriberCount: 0,
              postCount:       0,
              standardPrice:   null,
              vipPrice:        null,
            }, ...prev]);
          }} />
          <AgencyCreateCampaignButton onCreated={() => router.refresh()} />
        </div>
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setShowArchived(false)}
          className="rounded-xl border px-4 py-2 text-[12px] font-bold"
          style={{
            background: showArchived ? "transparent" : `${V}22`,
            borderColor: showArchived ? BORDER : `${V}80`,
            color: TEXT,
          }}
        >
          Active ({creatorsList.length})
        </button>
        <button
          type="button"
          onClick={() => setShowArchived(true)}
          className="rounded-xl border px-4 py-2 text-[12px] font-bold"
          style={{
            background: showArchived ? `${V}22` : "transparent",
            borderColor: showArchived ? `${V}80` : BORDER,
            color: TEXT,
          }}
        >
          Archived ({archivedCreators.length})
        </button>
      </div>

      {/* Search */}
      <div className="relative w-full sm:max-w-xs">
        <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 size-3.5" viewBox="0 0 24 24"
          fill="none" stroke="rgba(240,234,255,0.35)" strokeWidth="2" strokeLinecap="round">
          <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
        </svg>
        <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="Search creators…"
          className="w-full rounded-2xl border pl-10 pr-4 py-2.5 text-[12px] outline-none transition-all focus:border-[#7c3aed]"
          style={{ background: "rgba(255,255,255,0.03)", borderColor: BORDER, color: TEXT, fontFamily: "inherit" }} />
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-4 py-20 text-center rounded-4xl border" style={{ background: CARD, borderColor: BORDER }}>
          <span className="text-5xl">{search ? "🔍" : "👥"}</span>
          <div>
            <p className="text-[16px] font-black" style={{ color: TEXT }}>
              {search ? "No creators found" : showArchived ? "No archived creators" : "No creators yet"}
            </p>
            <p className="text-[13px] mt-1" style={{ color: MUTED }}>
              {search ? "Try a different search" : showArchived ? "Removed creators will appear here" : "Add your first creator to get started"}
            </p>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {filtered.map((creator) => showArchived ? (
            <div
              key={creator.creatorId}
              className="flex items-center gap-4 rounded-[18px] border p-4"
              style={{ background: CARD, borderColor: BORDER }}
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-black" style={{ color: TEXT }}>{creator.name}</p>
                <p className="text-[11px]" style={{ color: MUTED }}>@{creator.username}</p>
              </div>
              <button
                type="button"
                disabled={restoringId === creator.creatorId}
                onClick={() => restoreCreator(creator.creatorId)}
                className="rounded-xl border px-4 py-2 text-[12px] font-bold disabled:opacity-50"
                style={{ borderColor: `${V}80`, color: TEXT }}
              >
                {restoringId === creator.creatorId ? "Restoring…" : "Restore"}
              </button>
            </div>
          ) : (
            <CreatorRow key={creator.creatorId} creator={creator} />
          ))}
        </div>
      )}
    </div>
  );
}