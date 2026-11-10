"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";

const V = "#7c3aed";
const P = "#ef3976";
const GRAD = `linear-gradient(135deg, ${V}, ${P})`;
const CARD = "#1a1635";
const BORDER = "rgba(124,58,237,0.15)";
const TEXT = "#f0eaff";
const MUTED = "rgba(240,234,255,0.45)";

type Rarity = "common" | "rare" | "epic" | "legendary";
const RARITY_CONFIG: Record<Rarity, { color: string; bg: string; border: string }> = {
  common: { color: "#94a3b8", bg: "rgba(148,163,184,0.1)", border: "rgba(148,163,184,0.25)" },
  rare: { color: "#38bdf8", bg: "rgba(56,189,248,0.1)", border: "rgba(56,189,248,0.3)" },
  epic: { color: "#a78bfa", bg: "rgba(124,58,237,0.12)", border: "rgba(124,58,237,0.35)" },
  legendary: { color: "#fb923c", bg: "rgba(251,146,60,0.1)", border: "rgba(251,146,60,0.35)" },
};

interface InventoryGift {
  inventoryId: number;
  quantity: number;
  name: string;
  icon: string;
  rarity: Rarity;
  type: string;
}

interface SentGift {
  name: string;
  icon: string;
  rarity: string;
}

export function PpvMessageActions({
  messageId,
  recipientName,
  isLiked,
  gift,
  onGiftSent,
}: {
  messageId: string;
  recipientName: string;
  isLiked: boolean;
  gift: SentGift | null;
  onGiftSent: (gift: SentGift) => void;
}) {
  const router = useRouter();
  const [liked, setLiked] = useState(isLiked);
  const [liking, setLiking] = useState(false);
  const [likeError, setLikeError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"inventory" | "shop">("inventory");
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<InventoryGift[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [sendingId, setSendingId] = useState<number | null>(null);

  useEffect(() => setLiked(isLiked), [isLiked]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  async function toggleLike() {
    if (liking) return;
    setLiking(true);
    setLikeError(null);
    try {
      const response = await fetch("/api/messages/like-ppv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messageId, liked: !liked }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to like this PPV");
      setLiked(data.liked);
    } catch (err) {
      setLikeError(err instanceof Error ? err.message : "Unable to like this PPV");
    } finally {
      setLiking(false);
    }
  }

  async function fetchGifts() {
    setError(null);
    setLoading(true);
    try {
      const response = await fetch("/api/shop/inventory");
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load inventory");
      setItems((data.items ?? [])
        .filter((item: InventoryGift) => item.type === "gift" && item.quantity > 0)
        .map((item: InventoryGift) => ({
          ...item,
          rarity: RARITY_CONFIG[item.rarity] ? item.rarity : "common",
        })));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load inventory");
    } finally {
      setLoading(false);
    }
  }

  function openGiftModal() {
    setTab("inventory");
    setOpen(true);
    void fetchGifts();
  }

  async function sendGift(inventoryId: number) {
    setSendingId(inventoryId);
    setError(null);
    try {
      const response = await fetch("/api/messages/gift-ppv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messageId, inventoryId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to send gift");
      onGiftSent(data.gift);
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to send gift");
    } finally {
      setSendingId(null);
    }
  }

  return (
    <>
      <div className="mt-2 flex items-center gap-2">
        <button
          type="button"
          onClick={toggleLike}
          disabled={liking}
          aria-pressed={liked}
          aria-label={liked ? "Unlike PPV" : "Like PPV"}
          className="rounded-xl p-1.5 transition-transform hover:scale-110 active:scale-95 disabled:opacity-50"
          style={{ background: "none", border: "none", cursor: liking ? "wait" : "pointer" }}
        >
          <svg width="25" height="25" viewBox="0 0 24 24" fill={liked ? P : "none"} stroke={liked ? P : TEXT} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </svg>
        </button>
        <button
          type="button"
          onClick={openGiftModal}
          disabled={Boolean(gift)}
          aria-label={gift ? `Gift sent: ${gift.name}` : "Send a gift"}
          className="rounded-xl p-1.5 transition-all hover:scale-110 active:scale-95 disabled:cursor-default disabled:opacity-60"
        >
          <svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke={gift ? P : TEXT} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="20 12 20 22 4 22 4 12" />
            <rect x="2" y="7" width="20" height="5" />
            <line x1="12" y1="22" x2="12" y2="7" />
            <path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z" />
            <path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" />
          </svg>
        </button>
        {gift && <span className="text-sm" title={`${gift.icon} ${gift.name}`}>{gift.icon}</span>}
      </div>
      {likeError && <p role="alert" className="mt-1 text-xs text-rose-300">{likeError}</p>}

      {open && createPortal(
        <div
          className="fixed inset-0 z-[100] flex items-end justify-center bg-black/80 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="ppv-gift-title"
            className="flex w-full flex-col overflow-hidden sm:max-w-sm"
            style={{
              background: CARD,
              border: `1px solid ${BORDER}`,
              borderRadius: "28px 28px 0 0",
              boxShadow: "0 -8px 40px rgba(0,0,0,0.5)",
              maxHeight: "85vh",
              animation: "slideUp .3s cubic-bezier(.32,.72,0,1)",
            }}
          >
            <div className="flex justify-center pt-3 pb-0">
              <div className="h-1 w-10 rounded-full" style={{ background: "rgba(255,255,255,0.15)" }} />
            </div>
            <header className="flex shrink-0 items-center justify-between border-b px-5 pt-3 pb-3" style={{ borderColor: BORDER }}>
              <div>
                <h2 id="ppv-gift-title" className="text-[15px] font-black" style={{ color: TEXT }}>Send a Gift 🎁</h2>
                <p className="mt-0.5 text-[11px]" style={{ color: MUTED }}>to {recipientName}</p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close gift modal"
                className="flex size-8 items-center justify-center rounded-xl"
                style={{ background: "rgba(255,255,255,0.05)", color: MUTED }}
              >
                ✕
              </button>
            </header>
            <div className="flex shrink-0 border-b" style={{ borderColor: BORDER }}>
              {(["inventory", "shop"] as const).map((currentTab) => (
                <button
                  key={currentTab}
                  type="button"
                  onClick={() => setTab(currentTab)}
                  className="flex-1 border-b-2 py-3 text-[12px] font-black transition-all"
                  style={tab === currentTab
                    ? { color: TEXT, borderColor: V, background: "rgba(124,58,237,0.05)" }
                    : { color: MUTED, borderColor: "transparent" }}
                >
                  {currentTab === "inventory" ? "🎒 My Gifts" : "🛍️ Buy More"}
                </button>
              ))}
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              {tab === "inventory" ? (
                loading ? (
                  <div className="grid grid-cols-3 gap-3">
                    {[...Array(6)].map((_, index) => (
                      <div key={index} className="h-24 animate-pulse rounded-3xl" style={{ background: "rgba(124,58,237,0.08)" }} />
                    ))}
                  </div>
                ) : error ? (
                  <div className="flex flex-col items-center gap-3 py-10 text-center">
                    <span className="text-4xl">⚠️</span>
                    <p className="text-[14px] font-black" style={{ color: TEXT }}>Couldn&apos;t load your inventory</p>
                    <p className="text-[12px]" style={{ color: MUTED }}>{error}</p>
                    <button type="button" onClick={() => void fetchGifts()} className="rounded-xl px-4 py-2 text-[12px] font-black text-white" style={{ background: GRAD }}>Retry</button>
                  </div>
                ) : items.length === 0 ? (
                  <div className="flex flex-col items-center gap-3 py-10 text-center">
                    <span className="text-4xl">🎁</span>
                    <p className="text-[14px] font-black" style={{ color: TEXT }}>No gifts yet</p>
                    <p className="text-[12px]" style={{ color: MUTED }}>Buy gifts from the shop to send to creators</p>
                    <button type="button" onClick={() => setTab("shop")} className="mt-1 rounded-xl px-5 py-2.5 text-[12px] font-black text-white" style={{ background: GRAD }}>Browse Shop</button>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-3">
                    {items.map((item) => {
                      const rarity = RARITY_CONFIG[item.rarity] ?? RARITY_CONFIG.common;
                      const isBusy = sendingId === item.inventoryId;
                      return (
                        <button
                          key={item.inventoryId}
                          type="button"
                          onClick={() => void sendGift(item.inventoryId)}
                          disabled={sendingId !== null}
                          className="flex flex-col items-center gap-2 rounded-3xl border p-3 transition-all active:scale-95 disabled:cursor-not-allowed"
                          style={{
                            background: rarity.bg,
                            borderColor: rarity.border,
                            opacity: sendingId !== null && !isBusy ? 0.5 : 1,
                          }}
                        >
                          <span className="text-[28px]">{isBusy ? "⏳" : item.icon}</span>
                          <div className="text-center">
                            <p className="text-[10px] font-black" style={{ color: TEXT }}>{item.name}</p>
                            <p className="mt-0.5 text-[9px] font-bold" style={{ color: rarity.color }}>×{item.quantity}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )
              ) : (
                <div className="flex flex-col items-center gap-4 py-8 text-center">
                  <span className="text-5xl">🛍️</span>
                  <p className="text-[14px] font-black" style={{ color: TEXT }}>Get gifts from the Shop</p>
                  <p className="text-[12px]" style={{ color: MUTED }}>Browse gifts, mystery boxes, and more in the Fan Shop</p>
                  <button
                    type="button"
                    onClick={() => { setOpen(false); router.push("/dashboard/user/shop"); }}
                    className="rounded-xl px-6 py-3 text-[13px] font-black text-white"
                    style={{ background: GRAD, boxShadow: "0 6px 20px rgba(124,58,237,0.4)" }}
                  >
                    Open Fan Shop →
                  </button>
                </div>
              )}
            </div>
          </section>
        </div>,
        document.body,
      )}
      {open && <style>{`@keyframes slideUp{from{transform:translateY(100%);opacity:0}to{transform:translateY(0);opacity:1}}`}</style>}
    </>
  );
}
