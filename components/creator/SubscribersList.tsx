// components/creator/SubscribersList.tsx
"use client";

import { useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  ChevronLeft, ChevronRight, Crown, ExternalLink,
  MessageSquare, Search, UserCheck, Users,
} from "lucide-react";
import type { SubscriberWithDetails } from "@/lib/types";

interface SubscribersListProps {
  subscribers: SubscriberWithDetails[];
  total: number;
  currentPage: number;
  currentFilter: "all" | "standard" | "vip";
}

const FILTERS: { value: "all" | "standard" | "vip"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "standard", label: "Standard" },
  { value: "vip", label: "VIP" },
];

function formatDate(date: Date | string, opts?: Intl.DateTimeFormatOptions) {
  return new Date(date).toLocaleDateString(
    "en-US",
    opts ?? { month: "short", day: "numeric", year: "numeric" }
  );
}

// Windowed page numbers: 1 … 4 5 6 … 12 instead of rendering every page
function getPageItems(current: number, total: number): (number | "gap")[] {
  const pages = new Set<number>([1, total]);
  for (let i = current - 1; i <= current + 1; i++) {
    if (i >= 1 && i <= total) pages.add(i);
  }
  const sorted = [...pages].sort((a, b) => a - b);
  const items: (number | "gap")[] = [];
  let prev = 0;
  for (const p of sorted) {
    if (p - prev > 1) items.push("gap");
    items.push(p);
    prev = p;
  }
  return items;
}

export function SubscribersList({
  subscribers,
  total,
  currentPage,
  currentFilter,
}: SubscribersListProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [searchQuery, setSearchQuery] = useState("");

  const totalPages = Math.ceil(total / 20);

  const filteredSubscribers = subscribers.filter((sub) => {
    const q = searchQuery.trim().toLowerCase();
    return (
      sub.username?.toLowerCase().includes(q) ||
      sub.name?.toLowerCase().includes(q) ||
      sub.email?.toLowerCase().includes(q)
    );
  });

  function handleFilterChange(filter: "all" | "standard" | "vip") {
    const params = new URLSearchParams(searchParams);
    params.set("tier", filter);
    params.set("page", "1");
    startTransition(() => {
      router.push(`?${params.toString()}`);
    });
  }

  function handlePageChange(page: number) {
    const params = new URLSearchParams(searchParams);
    params.set("page", page.toString());
    startTransition(() => {
      router.push(`?${params.toString()}`);
    });
  }

  return (
    <div className="flex h-full flex-col">
      {/* ── Toolbar: segmented filter + search ─────────────────────────── */}
      <div className="flex flex-col gap-3 border-b border-white/[0.06] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex w-fit items-center gap-1 rounded-lg bg-white/[0.03] p-1">
          {FILTERS.map(({ value, label }) => (
            <button
              key={value}
              onClick={() => handleFilterChange(value)}
              disabled={isPending}
              aria-pressed={currentFilter === value}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-60 ${
                currentFilter === value
                  ? "bg-white/[0.08] text-white"
                  : "text-zinc-400 hover:text-zinc-100"
              }`}
            >
              {label}
              {value === "all" && (
                <span className="ml-1.5 text-xs tabular-nums text-zinc-500">{total}</span>
              )}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            placeholder="Search subscribers…"
            aria-label="Search subscribers"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-lg border border-white/[0.06] bg-zinc-950/60 py-2 pl-9 pr-3 text-sm text-white outline-none transition-colors placeholder:text-zinc-500 focus:border-pink-500/50"
          />
        </div>
      </div>

      {/* ── List ────────────────────────────────────────────────────────── */}
      <div
        className={`flex-1 overflow-y-auto transition-opacity ${isPending ? "opacity-50" : ""}`}
      >
        {filteredSubscribers.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <span className="grid h-12 w-12 place-items-center rounded-xl bg-white/[0.04] text-zinc-500">
              <Users className="h-6 w-6" />
            </span>
            <h3 className="mt-4 text-sm font-semibold text-white">
              {searchQuery ? "No subscribers found" : "No subscribers yet"}
            </h3>
            <p className="mt-1 text-sm text-zinc-500">
              {searchQuery
                ? "Try a different search term."
                : "Start promoting your page to get subscribers."}
            </p>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden lg:block">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-white/[0.06] text-left text-[11px] uppercase tracking-wide text-zinc-500">
                    <th className="px-4 py-3 font-medium">Subscriber</th>
                    <th className="px-4 py-3 font-medium">Tier</th>
                    <th className="px-4 py-3 text-right font-medium">Total spent</th>
                    <th className="px-4 py-3 font-medium">Joined</th>
                    <th className="px-4 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.04]">
                  {filteredSubscribers.map((subscriber) => (
                    <SubscriberRow key={subscriber.subscriptionId} subscriber={subscriber} />
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="divide-y divide-white/[0.04] lg:hidden">
              {filteredSubscribers.map((subscriber) => (
                <SubscriberCard key={subscriber.subscriptionId} subscriber={subscriber} />
              ))}
            </div>
          </>
        )}
      </div>

      {/* ── Pagination ──────────────────────────────────────────────────── */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-white/[0.06] px-4 py-3">
          <p className="text-xs tabular-nums text-zinc-500">
            Page {currentPage} of {totalPages}
          </p>
          <div className="flex items-center gap-1">
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1 || isPending}
              aria-label="Previous page"
              className="grid h-8 w-8 place-items-center rounded-lg text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            {getPageItems(currentPage, totalPages).map((item, i) =>
              item === "gap" ? (
                <span key={`gap-${i}`} className="px-1 text-zinc-600">…</span>
              ) : (
                <button
                  key={item}
                  onClick={() => handlePageChange(item)}
                  disabled={isPending}
                  className={`h-8 min-w-[2rem] rounded-lg px-2 text-sm font-medium tabular-nums transition-colors ${
                    item === currentPage
                      ? "bg-pink-500 text-white"
                      : "text-zinc-400 hover:bg-white/[0.06] hover:text-white"
                  }`}
                >
                  {item}
                </button>
              )
            )}

            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages || isPending}
              aria-label="Next page"
              className="grid h-8 w-8 place-items-center rounded-lg text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Shared bits ───────────────────────────────────────────────────────────────

function TierBadge({ tier }: { tier: string }) {
  const isVip = tier === "vip";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
        isVip ? "bg-amber-400/10 text-amber-300" : "bg-sky-400/10 text-sky-300"
      }`}
    >
      {isVip ? <Crown className="h-3 w-3" /> : <UserCheck className="h-3 w-3" />}
      {isVip ? "VIP" : "Standard"}
    </span>
  );
}

function Avatar({ subscriber, size = "h-10 w-10" }: { subscriber: SubscriberWithDetails; size?: string }) {
  return (
    <div className={`relative ${size} shrink-0 overflow-hidden rounded-full bg-white/[0.06]`}>
      {subscriber.avatarUrl ? (
        <Image
          src={subscriber.avatarUrl}
          alt={subscriber.name}
          fill
          sizes="48px"
          className="object-cover"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-sm font-semibold text-zinc-300">
          {subscriber.name.charAt(0)}
        </div>
      )}
    </div>
  );
}

function RowActions({ subscriber }: { subscriber: SubscriberWithDetails }) {
  return (
    <div className="flex items-center justify-end gap-1">
      <Link
        href={`/dashboard/creator/messages/${subscriber.userId}`}
        title="Send message"
        className="grid h-8 w-8 place-items-center rounded-lg text-zinc-400 transition-colors hover:bg-pink-500/10 hover:text-pink-400"
      >
        <MessageSquare className="h-4 w-4" />
      </Link>
      <Link
        href={`/profile/${subscriber.username}`}
        title="View profile"
        className="grid h-8 w-8 place-items-center rounded-lg text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white"
      >
        <ExternalLink className="h-4 w-4" />
      </Link>
    </div>
  );
}

// ── Desktop row ───────────────────────────────────────────────────────────────

function SubscriberRow({ subscriber }: { subscriber: SubscriberWithDetails }) {
  return (
    <tr className="transition-colors hover:bg-white/[0.03]">
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <Avatar subscriber={subscriber} />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-white">{subscriber.name}</p>
            <p className="truncate text-xs text-zinc-500">@{subscriber.username}</p>
          </div>
        </div>
      </td>
      <td className="px-4 py-3">
        <TierBadge tier={subscriber.tier} />
      </td>
      <td className="px-4 py-3 text-right">
        <p className="text-sm font-semibold tabular-nums text-white">
          ${subscriber.totalSpent.toFixed(2)}
        </p>
        <p className="text-xs tabular-nums text-zinc-500">{subscriber.tipCount} tips</p>
      </td>
      <td className="px-4 py-3 text-sm text-zinc-300">{formatDate(subscriber.subscribedAt)}</td>
      <td className="px-4 py-3">
        <RowActions subscriber={subscriber} />
      </td>
    </tr>
  );
}

// ── Mobile card ───────────────────────────────────────────────────────────────

function SubscriberCard({ subscriber }: { subscriber: SubscriberWithDetails }) {
  return (
    <div className="p-4">
      <div className="flex items-start gap-3">
        <Avatar subscriber={subscriber} size="h-11 w-11" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate text-sm font-medium text-white">{subscriber.name}</p>
            <TierBadge tier={subscriber.tier} />
          </div>
          <p className="mt-0.5 truncate text-xs text-zinc-500">@{subscriber.username}</p>

          <div className="mt-2 flex items-center gap-4 text-xs text-zinc-500">
            <span>
              <span className="font-semibold tabular-nums text-white">
                ${subscriber.totalSpent.toFixed(2)}
              </span>{" "}
              spent
            </span>
            <span>
              <span className="font-semibold tabular-nums text-white">{subscriber.tipCount}</span>{" "}
              tips
            </span>
            <span>Joined {formatDate(subscriber.subscribedAt, { month: "short", year: "numeric" })}</span>
          </div>

          <div className="mt-3 flex gap-2">
            <Link
              href={`/dashboard/creator/messages/${subscriber.userId}`}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-pink-500/10 px-3 py-2 text-xs font-semibold text-pink-400 transition-colors hover:bg-pink-500/20"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              Message
            </Link>
            <Link
              href={`/profile/${subscriber.username}`}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-white/[0.04] px-3 py-2 text-xs font-semibold text-zinc-300 transition-colors hover:bg-white/[0.08]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Profile
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}