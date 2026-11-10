// components/agency/CreatorCard.tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertCircle, BadgeCheck, Loader2, LogIn, MessageSquare, Settings } from "lucide-react";

function fmt(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}

interface CreatorCardProps {
  creator: any;
}

export function CreatorCard({ creator }: CreatorCardProps) {
  const [isImpersonating, setIsImpersonating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const unreadMessages = Number(creator.unread_messages ?? 0);
  const hasUnread = unreadMessages > 0;

  async function handleImpersonate() {
    setIsImpersonating(true);
    setError(null);
    try {
      const res = await fetch("/api/agency/impersonate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ creatorUserId: creator.creator_user_id }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to impersonate");
      }
      const data = await res.json();
      // Hard navigation on purpose: the role switch requires a full
      // server-state reload (session, cookies, RSC cache).
      window.location.href = data.redirectTo ?? "/dashboard/creator";
    } catch (err: any) {
      setError(err.message ?? "Failed to impersonate creator");
      setIsImpersonating(false);
    }
  }

  return (
    <div
      className={`group flex flex-col overflow-hidden rounded-xl border bg-zinc-900/60 transition-all duration-200 hover:-translate-y-0.5 hover:border-white/15 ${
        hasUnread ? "border-pink-500/30" : "border-white/6"
      }`}
    >
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-3 p-4">
        {/* Avatar with unread dot */}
        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full bg-white/6">
          {creator.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={creator.avatar_url}
              alt={creator.creator_name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-base font-semibold text-zinc-300">
              {creator.creator_name?.charAt(0).toUpperCase()}
            </div>
          )}
          {hasUnread && (
            <span
              aria-hidden
              className="absolute right-0 top-0 h-2.5 w-2.5 rounded-full bg-pink-500 ring-2 ring-zinc-900"
            />
          )}
        </div>

        {/* Name + username */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p className="truncate text-sm font-semibold text-white">{creator.creator_name}</p>
            {creator.is_verified && <BadgeCheck className="h-4 w-4 shrink-0 text-sky-400" />}
          </div>
          <p className="truncate text-xs text-zinc-500">@{creator.username}</p>
        </div>

        {/* Impersonate */}
        <button
          onClick={handleImpersonate}
          disabled={isImpersonating}
          title="Log in as this creator"
          aria-label={`Log in as ${creator.creator_name}`}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-white/6 bg-white/3 text-zinc-400 transition-colors hover:border-pink-500/40 hover:bg-pink-500/10 hover:text-pink-400 disabled:opacity-60"
        >
          {isImpersonating ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <LogIn className="h-4 w-4" />
          )}
        </button>
      </div>

      {/* ── Stats grid ─────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-2 px-4 pb-4">
        <StatTile label="Subscribers" value={fmt(Number(creator.active_subscribers ?? 0))} />
        <StatTile label="Unread DMs" value={fmt(unreadMessages)} highlight={hasUnread} />
        <StatTile
          label="Revenue"
          value={`$${parseFloat(creator.total_revenue ?? "0").toLocaleString()}`}
          tone="emerald"
        />
        <StatTile
          label="Pricing"
          value={`${Math.round(Number(creator.standard_price ?? 0))} / ${Math.round(Number(creator.vip_price ?? 0) * 100)} coins`}
        />
      </div>

      {/* ── Inline error (replaces blocking alert()) ───────────────────── */}
      {error && (
        <div
          role="alert"
          className="mx-4 mb-3 flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{error}</span>
        </div>
      )}

      {/* ── Manage ─────────────────────────────────────────────────────── */}
      <div className="mt-auto px-4 pb-4">
        <div className="grid grid-cols-2 gap-2">
          <Link
            href={`/dashboard/agency/creators/${creator.creator_id}`}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-pink-500 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-pink-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500/60"
          >
            <Settings className="h-4 w-4" />
            Manage
          </Link>
          <Link
            href={`/dashboard/agency/messages?creator=${creator.creator_user_id}`}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/1 bg-white/3 py-2.5 text-sm font-semibold text-zinc-200 transition-colors hover:border-pink-500/40 hover:bg-pink-500/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500/60"
          >
            <MessageSquare className="h-4 w-4" />
            Messages
          </Link>
        </div>
      </div>
    </div>
  );
}

function StatTile({
  label,
  value,
  highlight = false,
  tone = "default",
}: {
  label: string;
  value: string;
  highlight?: boolean;
  tone?: "default" | "emerald";
}) {
  return (
    <div
      className={`rounded-lg border p-3 ${
        highlight
          ? "border-pink-500/30 bg-pink-500/[0.07]"
          : "border-white/6 bg-white/2"
      }`}
    >
      <p
        className={`text-[10px] font-medium uppercase tracking-wide ${
          highlight ? "text-pink-400" : "text-zinc-500"
        }`}
      >
        {label}
      </p>
      <p
        className={`mt-1 text-lg font-semibold tabular-nums ${
          tone === "emerald" ? "text-emerald-400" : highlight ? "text-pink-400" : "text-white"
        }`}
      >
        {value}
      </p>
    </div>
  );
}