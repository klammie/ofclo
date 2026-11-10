"use client";
import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { SubscriptionWithCreator } from "@/lib/types";

// ─── Theme ───────────────────────────────────────────────────────────────────
const V    = "#7c3aed";
const P    = "#ef3976";
const GRAD = `linear-gradient(135deg, ${V}, ${P})`;
const CARD = "#121222";
const SURF = "#0c0c18";
const BORDER = "rgba(124,58,237,0.10)";
const BORDER_STRONG = "rgba(124,58,237,0.20)";
const TEXT = "#e8e4f0";
const MUTED = "rgba(232,228,240,0.50)";
const MUTED_STRONG = "rgba(232,228,240,0.72)";

// ─── Global styles ────────────────────────────────────────────────────────────
const SUB_STYLES = `
  @keyframes subFadeUp {
    from { opacity: 0; transform: translateY(14px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes subPopIn {
    from { opacity: 0; transform: scale(0.95) translateY(8px); }
    to   { opacity: 1; transform: scale(1) translateY(0); }
  }
  @keyframes subShimmer {
    0%   { background-position: -200% 0; }
    100% { background-position: 200% 0; }
  }
  @keyframes subPulse {
    0%, 100% { opacity: 1; }
    50%      { opacity: 0.4; }
  }

  .sub-card {
    transition: all 0.35s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .sub-card:hover {
    transform: translateY(-4px);
    border-color: rgba(124,58,237,0.28) !important;
    box-shadow: 0 20px 48px rgba(0,0,0,0.32);
  }

  .stat-card {
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .stat-card:hover {
    transform: translateY(-3px);
    border-color: rgba(124,58,237,0.25) !important;
    box-shadow: 0 14px 36px rgba(0,0,0,0.28);
  }

  .sub-btn {
    transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .sub-btn:hover { transform: translateY(-1px); }
  .sub-btn:active { transform: translateY(0) scale(0.97); }

  .sub-btn-primary:hover {
    filter: brightness(1.07);
    box-shadow: 0 12px 28px rgba(124,58,237,0.32) !important;
  }

  .sub-ghost:hover {
    border-color: rgba(124,58,237,0.35) !important;
    background: rgba(124,58,237,0.08) !important;
    color: #e8e4f0 !important;
  }

  .sub-pill {
    transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .sub-pill:hover { transform: translateY(-1px); }
  .sub-pill:active { transform: scale(0.96); }

  .sub-input {
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .sub-input:focus {
    border-color: rgba(124,58,237,0.45) !important;
    box-shadow: 0 0 0 3px rgba(124,58,237,0.08);
    background: rgba(255,255,255,0.05) !important;
  }
  .sub-input::placeholder { color: rgba(232,228,240,0.28); }

  .sub-skeleton {
    background: linear-gradient(90deg, rgba(124,58,237,0.05) 25%, rgba(124,58,237,0.10) 50%, rgba(124,58,237,0.05) 75%);
    background-size: 200% 100%;
    animation: subShimmer 1.6s ease-in-out infinite;
  }
`;

// ─── Helpers ──────────────────────────────────────────────────────────────────
const PLACEHOLDER_GRADS = [
  "linear-gradient(135deg,#7c3aed,#ef3976)",
  "linear-gradient(135deg,#0ea5e9,#7c3aed)",
  "linear-gradient(135deg,#f59e0b,#ef3976)",
  "linear-gradient(135deg,#4ade80,#06b6d4)",
];
function placeholderGrad(id?: string | null) {
  if (!id) return PLACEHOLDER_GRADS[0];
  return PLACEHOLDER_GRADS[
    id.split("").reduce((a, c) => a + c.charCodeAt(0), 0) % PLACEHOLDER_GRADS.length
  ];
}
function formatDate(d: string | Date | null | undefined): string {
  if (!d) return "N/A";
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
function daysUntil(d: string | Date | null | undefined): number {
  if (!d) return 0;
  return Math.ceil((new Date(d).getTime() - Date.now()) / 86400000);
}

// ─── Chips ────────────────────────────────────────────────────────────────────
function StatusChip({ status }: { status: string }) {
  const isActive = status === "active";
  const color = isActive ? "#4ade80" : status === "pending" ? "#fbbf24" : P;
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.12em]"
      style={{ background: "rgba(8,8,15,0.55)", borderColor: `${color}40`, color, backdropFilter: "blur(8px)" }}
    >
      {isActive && (
        <span className="size-1.5 rounded-full" style={{ background: color, animation: "subPulse 2s ease-in-out infinite" }} />
      )}
      {isActive ? "Active" : status}
    </span>
  );
}

function TierChip({ tier, solid = false }: { tier: "standard" | "vip"; solid?: boolean }) {
  const isVip = tier === "vip";
  const color = isVip ? "#fbbf24" : "#a78bfa";
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.12em]"
      style={{
        background: solid ? `${color}14` : "rgba(8,8,15,0.55)",
        borderColor: `${color}35`,
        color,
        backdropFilter: solid ? "none" : "blur(8px)",
      }}
    >
      {isVip ? "💎 VIP" : "⭐ Standard"}
    </span>
  );
}

// ─── Expiry countdown banner (inside manage modal) ────────────────────────────
function ExpiryCountdown({ daysLeft, onRenew, working }: {
  daysLeft: number;
  onRenew: () => void;
  working: boolean;
}) {
  const isUrgent = daysLeft <= 1;
  const color = isUrgent ? P : "#fbbf24";
  const icon = isUrgent ? "🚨" : daysLeft === 2 ? "⚠️" : "🔔";
  const label = daysLeft <= 0 ? "Expires today" : daysLeft === 1 ? "Expires tomorrow" : `Expires in ${daysLeft} days`;

  return (
    <div
      className="flex items-center gap-3.5 rounded-xl border px-4 py-3.5"
      style={{ background: `${color}0a`, borderColor: `${color}30` }}
    >
      <span
        className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl border text-[15px]"
        style={{ background: `${color}10`, borderColor: `${color}22` }}
      >
        {icon}
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-[12px] font-bold" style={{ color }}>{label}</p>
        <p className="text-[10px] mt-0.5" style={{ color: MUTED }}>Renew now to keep uninterrupted access</p>
      </div>
      <button
        onClick={onRenew}
        disabled={working}
        className="sub-btn flex-shrink-0 rounded-xl px-3.5 py-2 text-[11px] font-bold text-white"
        style={{
          background: isUrgent ? P : "linear-gradient(135deg,#f59e0b,#d97706)",
          boxShadow: `0 4px 14px ${color}35`,
          opacity: working ? 0.6 : 1,
          cursor: working ? "not-allowed" : "pointer",
          border: "none",
        }}
      >
        {working ? "…" : "Renew"}
      </button>
    </div>
  );
}

// ─── Manage modal ─────────────────────────────────────────────────────────────
interface ManageModalDetail {
  subscriptionId:   string;
  status:           string;
  tier:             "standard" | "vip";
  nextBillingDate:  string | null;
  cancelledAt:      string | null;
  createdAt:        string | null;
  creatorName:      string;
  creatorUsername:  string;
  creatorAvatarUrl: string | null;
  creatorUserId:    string;
  price:            number;
  unreadCount:      number;
}

function ManageModal({ subscriptionId, onClose, onUpdated }: {
  subscriptionId: string;
  onClose: () => void;
  onUpdated: () => void;
}) {
  const router = useRouter();
  const [detail,        setDetail]        = useState<ManageModalDetail | null>(null);
  const [loading,       setLoading]       = useState(true);
  const [working,       setWorking]       = useState(false);
  const [error,         setError]         = useState("");
  const [success,       setSuccess]       = useState("");
  const [confirmCancel, setConfirmCancel] = useState(false);

  useEffect(() => {
    fetch(`/api/subscriptions/manage?subscriptionId=${subscriptionId}`)
      .then((r) => r.json())
      .then((d) => { setDetail(d); setLoading(false); })
      .catch(() => { setError("Failed to load subscription details"); setLoading(false); });
  }, [subscriptionId]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handler);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", handler); document.body.style.overflow = ""; };
  }, [onClose]);

  const refresh = useCallback(async () => {
    const d = await fetch(`/api/subscriptions/manage?subscriptionId=${subscriptionId}`).then((r) => r.json());
    setDetail(d);
    onUpdated();
  }, [subscriptionId, onUpdated]);

  const handleCancel = useCallback(async () => {
    if (!confirmCancel) { setConfirmCancel(true); return; }
    setWorking(true); setError("");
    try {
      const res = await fetch("/api/subscriptions/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscriptionId }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Failed to cancel"); setWorking(false); return; }
      setSuccess(data.message ?? "Subscription cancelled.");
      setConfirmCancel(false);
      await refresh();
    } catch { setError("Something went wrong"); }
    finally { setWorking(false); }
  }, [subscriptionId, confirmCancel, refresh]);

  const handleRenew = useCallback(async () => {
    setWorking(true); setError("");
    try {
      const res = await fetch("/api/subscriptions/renew", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscriptionId }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Failed to renew"); setWorking(false); return; }
      setSuccess(data.message ?? "Renewed successfully!");
      await refresh();
    } catch { setError("Something went wrong"); }
    finally { setWorking(false); }
  }, [subscriptionId, refresh]);

  const isActive = detail?.status === "active";
  const days = daysUntil(detail?.nextBillingDate);
  const showCountdown = isActive && days >= 0 && days <= 3;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.82)", backdropFilter: "blur(10px)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="w-full max-w-md flex flex-col rounded-2xl border overflow-hidden"
        style={{
          background: CARD,
          borderColor: BORDER_STRONG,
          boxShadow: "0 28px 80px rgba(0,0,0,0.55)",
          maxHeight: "min(88vh, 660px)",
          animation: "subPopIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) both",
        }}
      >
        {/* Gradient accent bar */}
        <div className="h-[3px] flex-shrink-0" style={{ background: GRAD }} />

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b flex-shrink-0" style={{ borderColor: BORDER }}>
          <p className="text-[15px] font-bold tracking-tight" style={{ color: TEXT }}>Manage Subscription</p>
          <button
            onClick={onClose}
            className="sub-btn size-8 rounded-xl flex items-center justify-center text-[12px]"
            style={{ background: "rgba(255,255,255,0.04)", color: MUTED, border: `1px solid ${BORDER}`, cursor: "pointer" }}
          >
            ✕
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto min-h-0 px-6 py-5 flex flex-col gap-4">
          {loading ? (
            <div className="flex flex-col gap-3">
              <div className="sub-skeleton h-[64px] rounded-xl" />
              <div className="sub-skeleton h-[88px] rounded-xl" />
              <div className="sub-skeleton h-[52px] rounded-xl" />
            </div>
          ) : detail ? (
            <>
              {/* Creator row */}
              <div
                className="flex items-center gap-3.5 rounded-xl border px-4 py-3.5"
                style={{ background: "rgba(255,255,255,0.02)", borderColor: BORDER }}
              >
                <div
                  className="size-11 rounded-full overflow-hidden flex-shrink-0 flex items-center justify-center font-bold text-white text-[15px]"
                  style={{
                    background: detail.creatorAvatarUrl ? "transparent" : placeholderGrad(subscriptionId),
                    border: `2px solid ${V}45`,
                  }}
                >
                  {detail.creatorAvatarUrl ? (
                    <img src={detail.creatorAvatarUrl} className="size-full object-cover" alt="" />
                  ) : (
                    detail.creatorName.charAt(0).toUpperCase()
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-bold truncate" style={{ color: TEXT }}>{detail.creatorName}</p>
                  <p className="text-[11px] mt-0.5" style={{ color: MUTED }}>@{detail.creatorUsername}</p>
                </div>
                <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                  <TierChip tier={detail.tier} solid />
                  <StatusChip status={detail.status} />
                </div>
              </div>

              {/* Stats grid */}
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { label: isActive ? "Renews on" : "Expired on", value: formatDate(detail.nextBillingDate), highlight: isActive && days <= 3 && days >= 0 },
                  { label: "Monthly price", value: isNaN(Number(detail.price)) ? "N/A" : `${Math.round(Number(detail.price))} coins`, highlight: false },
                  { label: "Subscribed since", value: formatDate(detail.createdAt), highlight: false },
                  { label: "Unread messages", value: String(detail.unreadCount ?? 0), highlight: (detail.unreadCount ?? 0) > 0 },
                ].map(({ label, value, highlight }) => (
                  <div
                    key={label}
                    className="rounded-xl border px-3.5 py-3"
                    style={{ background: "rgba(255,255,255,0.02)", borderColor: BORDER }}
                  >
                    <p className="text-[9px] font-bold uppercase tracking-[0.14em] mb-1.5" style={{ color: "rgba(232,228,240,0.32)" }}>
                      {label}
                    </p>
                    <p className="text-[13px] font-bold" style={{ color: highlight ? "#fbbf24" : TEXT }}>
                      {value}
                    </p>
                  </div>
                ))}
              </div>

              {/* Countdown */}
              {showCountdown && <ExpiryCountdown daysLeft={days} onRenew={handleRenew} working={working} />}

              {/* Cancellation note */}
              {!isActive && detail.cancelledAt && (
                <div
                  className="flex items-start gap-2.5 rounded-xl border px-3.5 py-3"
                  style={{ background: "rgba(239,57,118,0.06)", borderColor: "rgba(239,57,118,0.22)" }}
                >
                  <span className="text-[13px] flex-shrink-0 mt-0.5">ℹ️</span>
                  <p className="text-[11px] leading-relaxed" style={{ color: MUTED }}>
                    Cancelled on {formatDate(detail.cancelledAt)}.
                    {detail.nextBillingDate && new Date(detail.nextBillingDate) > new Date()
                      ? ` You have access until ${formatDate(detail.nextBillingDate)}.`
                      : " Your access has ended."}
                  </p>
                </div>
              )}

              {/* Feedback */}
              {error && (
                <p
                  className="text-[12px] font-bold text-center rounded-xl border px-3 py-2.5"
                  style={{ color: P, background: "rgba(239,57,118,0.07)", borderColor: "rgba(239,57,118,0.28)" }}
                >
                  {error}
                </p>
              )}
              {success && (
                <p
                  className="text-[12px] font-bold text-center rounded-xl border px-3 py-2.5"
                  style={{ color: "#4ade80", background: "rgba(34,197,94,0.07)", borderColor: "rgba(34,197,94,0.25)" }}
                >
                  ✓ {success}
                </p>
              )}

              {/* Confirm cancel warning */}
              {confirmCancel && (
                <div
                  className="rounded-xl border p-3.5"
                  style={{ background: "rgba(239,57,118,0.07)", borderColor: "rgba(239,57,118,0.28)" }}
                >
                  <p className="text-[12px] font-bold mb-1" style={{ color: P }}>Cancel your subscription?</p>
                  <p className="text-[11px] leading-relaxed" style={{ color: MUTED }}>
                    You&apos;ll keep access until {formatDate(detail.nextBillingDate)}. After that it ends.
                  </p>
                </div>
              )}
            </>
          ) : (
            <p className="text-center text-[13px] py-8" style={{ color: MUTED }}>Subscription not found.</p>
          )}
        </div>

        {/* Fixed footer */}
        {detail && (
          <div className="flex-shrink-0 flex flex-col gap-2.5 px-6 py-4 border-t" style={{ borderColor: BORDER, background: SURF }}>
            <button
              onClick={() => { onClose(); router.push(`/dashboard/user/message/${detail.creatorUserId}`); }}
              className="sub-btn sub-btn-primary w-full py-3 rounded-xl text-[13px] font-bold text-white flex items-center justify-center gap-2"
              style={{ background: GRAD, boxShadow: "0 6px 18px rgba(124,58,237,0.28)", border: "none", cursor: "pointer" }}
            >
              💬 Message {detail.creatorName}
              {(detail.unreadCount ?? 0) > 0 && (
                <span className="rounded-full px-2 py-0.5 text-[9px] font-bold" style={{ background: "rgba(255,255,255,0.22)" }}>
                  {detail.unreadCount} new
                </span>
              )}
            </button>

            {!isActive && (
              <button
                onClick={handleRenew}
                disabled={working}
                className="sub-btn w-full py-2.5 rounded-xl text-[12px] font-bold text-white flex items-center justify-center gap-2"
                style={{
                  background: "linear-gradient(135deg,#22c55e,#16a34a)",
                  boxShadow: "0 4px 14px rgba(34,197,94,0.25)",
                  opacity: working ? 0.6 : 1,
                  cursor: working ? "not-allowed" : "pointer",
                  border: "none",
                }}
              >
                {working ? "Renewing…" : "🔄 Renew Subscription"}
              </button>
            )}

            {isActive && (
              <>
                <button
                  onClick={handleCancel}
                  disabled={working}
                  className="sub-btn w-full py-2.5 rounded-xl text-[12px] font-bold border"
                  style={{
                    background: confirmCancel ? "rgba(239,57,118,0.12)" : "transparent",
                    borderColor: confirmCancel ? "rgba(239,57,118,0.5)" : "rgba(239,57,118,0.28)",
                    color: P,
                    opacity: working ? 0.6 : 1,
                    cursor: working ? "not-allowed" : "pointer",
                  }}
                >
                  {working ? "Cancelling…" : confirmCancel ? "⚠️ Yes, cancel my subscription" : "Cancel Subscription"}
                </button>
                {confirmCancel && (
                  <button
                    onClick={() => setConfirmCancel(false)}
                    className="w-full text-[11px] font-bold py-1 transition-opacity hover:opacity-75"
                    style={{ color: MUTED, background: "none", border: "none", cursor: "pointer" }}
                  >
                    Keep my subscription
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Subscription card ────────────────────────────────────────────────────────
function SubscriptionCard({ subscription, onManage, index }: {
  subscription: SubscriptionWithCreator;
  onManage: (id: string) => void;
  index: number;
}) {
  const router = useRouter();
  const isActive = subscription.status === "active";
  const days = daysUntil(subscription.nextBillingDate);
  const priceNum = Number(subscription.price);
  const showCountdown = isActive && days >= 0 && days <= 3;

  return (
    <div
      className="sub-card flex flex-col overflow-hidden rounded-2xl border"
      style={{
        background: CARD,
        borderColor: showCountdown ? "rgba(251,191,36,0.35)" : BORDER,
        animation: `subFadeUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) ${Math.min(index, 8) * 0.06}s both`,
      }}
    >
      {/* Cover */}
      <div className="relative h-24 flex-shrink-0 overflow-hidden">
        {subscription.creatorCoverUrl ? (
          <img src={subscription.creatorCoverUrl} alt="" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full" style={{ background: placeholderGrad(subscription.subscriptionId) }} />
        )}
        <div
          className="absolute inset-0"
          style={{ background: "linear-gradient(to top, rgba(18,18,34,0.95) 0%, rgba(18,18,34,0.3) 55%, transparent 100%)" }}
        />
        <div className="absolute right-3 top-3">
          <StatusChip status={subscription.status} />
        </div>
        <div className="absolute left-3 top-3">
          <TierChip tier={subscription.tier} />
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col px-5 pb-5">
        {/* Avatar + name */}
        <div className="-mt-6 flex items-end gap-3">
          <div
            className="size-12 rounded-full overflow-hidden flex-shrink-0 relative z-10 flex items-center justify-center font-bold text-white text-[15px]"
            style={{
              background: subscription.creatorAvatarUrl ? "transparent" : placeholderGrad(subscription.subscriptionId),
              border: `2.5px solid ${CARD}`,
              boxShadow: `0 0 0 1.5px ${V}45, 0 6px 16px rgba(0,0,0,0.35)`,
            }}
          >
            {subscription.creatorAvatarUrl ? (
              <img src={subscription.creatorAvatarUrl} className="size-full object-cover" alt="" />
            ) : (
              subscription.creatorName?.charAt(0).toUpperCase() ?? "?"
            )}
          </div>
          <div className="flex-1 min-w-0 pb-0.5">
            <p className="text-[14px] font-bold truncate tracking-tight" style={{ color: TEXT }}>
              {subscription.creatorName ?? "Unknown Creator"}
            </p>
            <p className="text-[11px] mt-0.5" style={{ color: MUTED }}>
              @{subscription.creatorUsername ?? "unknown"}
            </p>
          </div>
        </div>

        {/* Stats */}
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <div className="rounded-xl border px-3.5 py-2.5" style={{ background: "rgba(255,255,255,0.02)", borderColor: BORDER }}>
            <p className="text-[9px] font-bold uppercase tracking-[0.14em] mb-1" style={{ color: "rgba(232,228,240,0.32)" }}>
              {isActive ? "Renews" : "Expired"}
            </p>
            <p className="text-[12px] font-bold" style={{ color: showCountdown ? "#fbbf24" : TEXT }}>
              {subscription.nextBillingDate
                ? new Date(subscription.nextBillingDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })
                : "N/A"}
            </p>
          </div>
          <div className="rounded-xl border px-3.5 py-2.5" style={{ background: "rgba(255,255,255,0.02)", borderColor: BORDER }}>
            <p className="text-[9px] font-bold uppercase tracking-[0.14em] mb-1" style={{ color: "rgba(232,228,240,0.32)" }}>
              Price
            </p>
            <p className="text-[12px] font-bold" style={{ color: TEXT }}>
              {isNaN(priceNum) ? "N/A" : `${Math.round(priceNum)} coins/mo`}
            </p>
          </div>
        </div>

        {/* Countdown strip */}
        {showCountdown && (
          <div
            className="mt-3 rounded-xl border px-3.5 py-2.5 flex items-center gap-2.5"
            style={{ background: "rgba(251,191,36,0.07)", borderColor: "rgba(251,191,36,0.28)" }}
          >
            <span className="text-[13px]">{days <= 1 ? "🚨" : "⚠️"}</span>
            <p className="text-[11px] font-bold flex-1" style={{ color: "#fbbf24" }}>
              {days <= 0 ? "Expires today" : days === 1 ? "Expires tomorrow" : `Expires in ${days} days`}
            </p>
          </div>
        )}

        {/* Unread messages */}
        {(subscription.unreadMessageCount ?? 0) > 0 && (
          <div
            className="mt-3 rounded-xl border px-3.5 py-2.5 flex items-center justify-between"
            style={{ background: "rgba(239,57,118,0.06)", borderColor: "rgba(239,57,118,0.22)" }}
          >
            <p className="text-[11px] font-bold" style={{ color: P }}>
              💬 {subscription.unreadMessageCount} unread message{subscription.unreadMessageCount === 1 ? "" : "s"}
            </p>
            <button
              onClick={() => router.push(`/dashboard/user/message/${subscription.creatorUserId}`)}
              className="text-[10px] font-bold transition-opacity hover:opacity-75"
              style={{ color: P, background: "none", border: "none", cursor: "pointer" }}
            >
              View →
            </button>
          </div>
        )}

        {/* Actions */}
        <div className="mt-auto pt-4 flex flex-col gap-2">
          <div className="flex gap-2">
            <a
              href={`/${subscription.creatorUsername}`}
              className="sub-btn sub-ghost flex-1 py-2.5 rounded-xl text-[11px] font-bold text-center"
              style={{ background: "rgba(255,255,255,0.02)", border: `1px solid ${BORDER}`, color: MUTED_STRONG, textDecoration: "none" }}
            >
              👤 Profile
            </a>
            <button
              onClick={() => router.push(`/dashboard/user/message/${subscription.creatorUserId}`)}
              className="sub-btn sub-ghost flex-1 py-2.5 rounded-xl text-[11px] font-bold text-center"
              style={{ background: "rgba(255,255,255,0.02)", border: `1px solid ${BORDER}`, color: MUTED_STRONG, cursor: "pointer" }}
            >
              💬 Message
            </button>
          </div>
          <button
            onClick={() => onManage(subscription.subscriptionId)}
            className="sub-btn sub-btn-primary w-full py-3 rounded-xl text-[12px] font-bold text-white"
            style={{ background: GRAD, boxShadow: "0 6px 18px rgba(124,58,237,0.25)", border: "none", cursor: "pointer" }}
          >
            Manage Subscription
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
interface SubscriptionsListProps {
  subscriptions: SubscriptionWithCreator[];
}

export function SubscriptionsList({ subscriptions: initialSubs }: SubscriptionsListProps) {
  const [subs,         setSubs]         = useState(initialSubs);
  const [searchQuery,  setSearchQuery]  = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "expired">("all");
  const [managingId,   setManagingId]   = useState<string | null>(null);

  const filtered = subs.filter((sub) => {
    const q = searchQuery.toLowerCase();
    const matchSearch = sub.creatorName?.toLowerCase().includes(q) || sub.creatorUsername?.toLowerCase().includes(q);
    const matchStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && sub.status === "active") ||
      (statusFilter === "expired" && sub.status !== "active");
    return matchSearch && matchStatus;
  });

  const activeCount  = subs.filter((s) => s.status === "active").length;
  const expiredCount = subs.filter((s) => s.status !== "active").length;
  const expiringCount = subs.filter((s) => {
    const d = daysUntil(s.nextBillingDate);
    return s.status === "active" && d >= 0 && d <= 3;
  }).length;

  const handleUpdated = useCallback(async () => {
    try {
      const res = await fetch("/api/subscriptions");
      const data = await res.json();
      if (data.subscriptions) setSubs(data.subscriptions);
    } catch {}
  }, []);

  return (
    <div className="flex flex-col gap-6" style={{ fontFamily: "'Inter', 'Be Vietnam Pro', sans-serif" }}>
      <style>{SUB_STYLES}</style>

      {/* Expiring soon banner */}
      {expiringCount > 0 && (
        <div
          className="flex items-center gap-3.5 rounded-2xl border px-5 py-4"
          style={{ background: "rgba(251,191,36,0.06)", borderColor: "rgba(251,191,36,0.28)", animation: "subFadeUp 0.5s ease both" }}
        >
          <span
            className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl border text-[16px]"
            style={{ background: "rgba(251,191,36,0.08)", borderColor: "rgba(251,191,36,0.2)" }}
          >
            ⚠️
          </span>
          <p className="text-[13px] font-bold flex-1" style={{ color: "#fbbf24" }}>
            {expiringCount} subscription{expiringCount > 1 ? "s expire" : " expires"} within 3 days
          </p>
          <button
            onClick={() => setStatusFilter("active")}
            className="sub-btn text-[11px] font-bold rounded-lg px-3 py-1.5 border"
            style={{ color: "#fbbf24", borderColor: "rgba(251,191,36,0.3)", background: "rgba(251,191,36,0.06)", cursor: "pointer" }}
          >
            View →
          </button>
        </div>
      )}

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3.5 flex-wrap">
        {/* Filter pills */}
        <div className="flex gap-2 flex-shrink-0">
          {([
            { id: "all",     label: `All (${subs.length})` },
            { id: "active",  label: `Active (${activeCount})` },
            { id: "expired", label: `Expired (${expiredCount})` },
          ] as const).map(({ id, label }) => (
            <button
              key={id}
              onClick={() => setStatusFilter(id)}
              className="sub-pill rounded-full border px-4 py-2 text-[11px] font-bold whitespace-nowrap"
              style={statusFilter === id
                ? { background: GRAD, color: "#fff", border: "1px solid transparent", boxShadow: "0 4px 14px rgba(124,58,237,0.28)", cursor: "pointer" }
                : { background: "rgba(255,255,255,0.02)", borderColor: BORDER_STRONG, color: MUTED, cursor: "pointer" }}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative ml-auto w-full sm:w-56">
          <svg
            className="absolute left-3.5 top-1/2 -translate-y-1/2"
            width="13" height="13" viewBox="0 0 24 24" fill="none"
            stroke="rgba(232,228,240,0.3)" strokeWidth="2" strokeLinecap="round"
          >
            <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" />
          </svg>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search creators…"
            className="sub-input w-full rounded-xl border pl-9 pr-4 py-2.5 text-[12px] outline-none"
            style={{ background: "rgba(255,255,255,0.03)", borderColor: BORDER_STRONG, color: TEXT, fontFamily: "inherit" }}
          />
        </div>
      </div>

      {/* Grid / empty state */}
      {filtered.length === 0 ? (
        <div
          className="flex flex-col items-center gap-5 py-24 text-center rounded-2xl border"
          style={{ background: CARD, borderColor: BORDER, animation: "subFadeUp 0.5s ease both" }}
        >
          <div
            className="size-16 rounded-2xl flex items-center justify-center text-[28px]"
            style={{ background: "rgba(124,58,237,0.06)", border: `1px solid ${BORDER}` }}
          >
            ⭐
          </div>
          <div>
            <p className="text-[16px] font-bold tracking-tight" style={{ color: TEXT }}>
              {searchQuery ? "No creators found" : statusFilter === "active" ? "No active subscriptions" : "No subscriptions yet"}
            </p>
            <p className="text-[13px] mt-1.5" style={{ color: MUTED }}>
              {searchQuery ? "Try a different search" : "Discover creators to subscribe to"}
            </p>
          </div>
          {!searchQuery && (
            <Link
              href="/dashboard/user/discover"
              className="sub-btn sub-btn-primary px-6 py-3 rounded-xl text-[13px] font-bold text-white"
              style={{ background: GRAD, boxShadow: "0 6px 20px rgba(124,58,237,0.28)", textDecoration: "none" }}
            >
              Discover Creators →
            </Link>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((sub, i) => (
            <SubscriptionCard key={sub.subscriptionId} subscription={sub} onManage={setManagingId} index={i} />
          ))}
        </div>
      )}

      {/* Manage modal */}
      {managingId && (
        <ManageModal
          subscriptionId={managingId}
          onClose={() => setManagingId(null)}
          onUpdated={handleUpdated}
        />
      )}
    </div>
  );
}